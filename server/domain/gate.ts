// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and, or, ilike, desc, asc, count, inArray } from "drizzle-orm";
import { getDb, withTransaction } from "../db";
import { gates, activities, type Gate, type NewGate } from "../db/schema";
import { generateQrToken, hashToken } from "../auth/crypto";
import { createAuditLog, createAuditLogInTransaction } from "../audit";
import { type Account } from "../db/schema";
import { z } from "zod";

export const gateSchema = z.object({
  name: z.string().min(3, "Nama minimal 3 karakter").max(100, "Nama maksimal 100 karakter"),
  location: z.string().min(1, "Lokasi wajib diisi").max(200, "Lokasi maksimal 200 karakter"),
  status: z.enum(["AKTIF", "NONAKTIF"]).default("AKTIF"),
});

export type GateInput = z.infer<typeof gateSchema>;

export async function createGate(actor: Account, data: GateInput): Promise<{ gate: Gate; qrToken: string }> {
  data = gateSchema.parse(data);
  return withTransaction(async (tx) => {
    const qrToken = generateQrToken();
    const qrTokenHash = hashToken(qrToken);
    const now = new Date();

    const result = await tx
      .insert(gates)
      .values({
        name: data.name,
        location: data.location,
        status: data.status,
        qrTokenHash,
        qrRegeneratedAt: now,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const gate = result[0];
    await createAuditLogInTransaction(tx, actor, "GATE_CREATED", "gate", gate.id, {});

    return { gate, qrToken };
  });
}

export async function updateGate(actor: Account, gateId: string, data: Partial<GateInput>): Promise<Gate> {
  data = gateSchema.partial().parse(data);
  return withTransaction(async (tx) => {
    const existing = await tx.select().from(gates).where(eq(gates.id, gateId)).limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Gate tidak ditemukan.");

    const updates: Partial<NewGate> = { updatedAt: new Date() };
    const changedFields: string[] = [];

    if (data.name !== undefined && data.name !== existing[0].name) {
      updates.name = data.name;
      changedFields.push("name");
    }
    if (data.location !== undefined && data.location !== existing[0].location) {
      updates.location = data.location;
      changedFields.push("location");
    }
    if (data.status !== undefined && data.status !== existing[0].status) {
      updates.status = data.status;
      changedFields.push("status");
    }

    if (changedFields.length > 0) {
      await tx.update(gates).set(updates).where(eq(gates.id, gateId));
      await createAuditLogInTransaction(tx, actor, "GATE_UPDATED", "gate", gateId, {
        changedFields,
        statusBefore: existing[0].status,
        statusAfter: data.status,
      });
    }

    const updated = await tx.select().from(gates).where(eq(gates.id, gateId)).limit(1);
    return updated[0];
  });
}

export async function regenerateQr(actor: Account, gateId: string): Promise<{ gate: Gate; qrToken: string }> {
  return withTransaction(async (tx) => {
    const existing = await tx.select().from(gates).where(eq(gates.id, gateId)).limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Gate tidak ditemukan.");

    const qrToken = generateQrToken();
    const qrTokenHash = hashToken(qrToken);
    const now = new Date();

    await tx.update(gates).set({ qrTokenHash, qrRegeneratedAt: now, updatedAt: now }).where(eq(gates.id, gateId));
    await createAuditLogInTransaction(tx, actor, "GATE_QR_REGENERATED", "gate", gateId, {});

    const updated = await tx.select().from(gates).where(eq(gates.id, gateId)).limit(1);
    return { gate: updated[0], qrToken };
  });
}

export async function getGateList(
  filters: {
    search?: string;
    status?: "AKTIF" | "NONAKTIF" | "ALL";
    page?: number;
    pageSize?: number;
  } = {}
): Promise<{ data: Gate[]; total: number }> {
  const { search, status = "ALL", page = 1, pageSize = 25 } = filters;
  const db = getDb();

  const conditions = [];
  if (search) {
    conditions.push(or(ilike(gates.name, `%${search}%`), ilike(gates.location, `%${search}%`))!);
  }
  if (status !== "ALL") conditions.push(eq(gates.status, status));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const totalResult = await db.select({ count: count() }).from(gates).where(whereClause);
  const total = totalResult[0]?.count ?? 0;

  const data = await db
    .select()
    .from(gates)
    .where(whereClause)
    .orderBy(desc(gates.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { data, total };
}

export async function getGateById(id: string): Promise<Gate | null> {
  const db = getDb();
  const result = await db.select().from(gates).where(eq(gates.id, id)).limit(1);
  return result[0] ?? null;
}

export async function getGateByQrTokenHash(tokenHash: string): Promise<Gate | null> {
  const db = getDb();
  const result = await db.select().from(gates).where(eq(gates.qrTokenHash, tokenHash)).limit(1);
  return result[0] ?? null;
}

export async function getActiveGates(): Promise<Gate[]> {
  const db = getDb();
  return db.select().from(gates).where(eq(gates.status, "AKTIF")).orderBy(asc(gates.name));
}

export async function validateGateForTransaction(gateId: string): Promise<Gate> {
  const db = getDb();
  const result = await db.select().from(gates).where(and(eq(gates.id, gateId), eq(gates.status, "AKTIF"))).limit(1);
  if (result.length === 0) throw new Error("GATE_INACTIVE:Gate sedang NONAKTIF. Transaksi tidak dapat diproses.");
  return result[0];
}