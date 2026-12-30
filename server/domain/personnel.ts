// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and, or, ilike, desc, asc, count, sql, isNull, ne, inArray } from "drizzle-orm";
import { getDb, withTransaction } from "../db";
import { accounts, activities, gates, persitLinks, type Account, type NewAccount, type Activity, type Gate } from "../db/schema";
import { hashPassword } from "../auth/crypto";
import { createAuditLog, createAuditLogInTransaction } from "../audit";
import { z } from "zod";

export const personnelSchema = z.object({
  nrp: z.string().regex(/^[0-9]{6,12}$/, "NRP harus 6-12 digit angka"),
  nama: z.string().min(3, "Nama minimal 3 karakter").max(100, "Nama maksimal 100 karakter"),
  pangkat: z.string().min(1, "Pangkat wajib diisi").max(100, "Pangkat maksimal 100 karakter"),
  jabatan: z.string().min(1, "Jabatan wajib diisi").max(100, "Jabatan maksimal 100 karakter"),
  username: z.string().regex(/^[a-z][a-z0-9._]{2,31}$/, "Username tidak valid"),
  password: z.string().min(1, "Password wajib diisi").max(256, "Password maksimal 256 karakter"),
});

export type PersonnelInput = z.infer<typeof personnelSchema>;

export type SafePersonnel = Omit<Account, "passwordHash" | "failedLoginCount" | "lockedUntil">;

function toSafePersonnel(account: Account): SafePersonnel {
  const { passwordHash: _passwordHash, failedLoginCount: _failedLoginCount, lockedUntil: _lockedUntil, ...safe } = account;
  return safe;
}

export async function createPersonnel(
  actor: Account,
  data: PersonnelInput
): Promise<{ account: Account }> {
  data = personnelSchema.parse(data);
  return withTransaction(async (tx) => {
    const existingNrp = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.nrp, data.nrp)).limit(1);
    if (existingNrp.length > 0) throw new Error("CONFLICT:NRP sudah terdaftar.");

    const existingUsername = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.username, data.username.toLowerCase())).limit(1);
    if (existingUsername.length > 0) throw new Error("CONFLICT:Username sudah digunakan.");

    const passwordHash = await hashPassword(data.password);
    const now = new Date();

    const result = await tx
      .insert(accounts)
      .values({
        role: "PERSONEL",
        username: data.username.toLowerCase(),
        passwordHash,
        nama: data.nama,
        nrp: data.nrp,
        pangkat: data.pangkat,
        jabatan: data.jabatan,
        approvalStatus: "DISETUJUI",
        status: "AKTIF",
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const account = result[0];
    await createAuditLogInTransaction(tx, actor, "PERSONNEL_CREATED", "personnel", account.id, {
      source: "MANUAL",
    });

    return { account };
  });
}

export async function createPersonnelFromCsv(
  actor: Account,
  rows: PersonnelInput[]
): Promise<{ success: number; skipped: Array<{ row: number; reason: string; data: Omit<PersonnelInput, "password"> }> }> {
  let success = 0;
  const skipped: Array<{ row: number; reason: string; data: Omit<PersonnelInput, "password"> }> = [];

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2;
    const parsed = personnelSchema.safeParse(rows[i]);
    if (!parsed.success) {
      skipped.push({ row: rowNum, reason: parsed.error.issues.map(issue => issue.message).join("; "), data: { nrp: String(rows[i]?.nrp ?? ""), nama: String(rows[i]?.nama ?? ""), pangkat: String(rows[i]?.pangkat ?? ""), jabatan: String(rows[i]?.jabatan ?? ""), username: String(rows[i]?.username ?? "") } });
      continue;
    }
    const row = parsed.data;

    try {
      await withTransaction(async (tx) => {
        const existingNrp = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.nrp, row.nrp)).limit(1);
        if (existingNrp.length > 0) throw new Error("NRP sudah terdaftar.");

        const existingUsername = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.username, row.username.toLowerCase())).limit(1);
        if (existingUsername.length > 0) throw new Error("Username sudah digunakan.");

        const passwordHash = await hashPassword(row.password);
        const now = new Date();

        await tx.insert(accounts).values({
          role: "PERSONEL",
          username: row.username.toLowerCase(),
          passwordHash,
          nama: row.nama,
          nrp: row.nrp,
          pangkat: row.pangkat,
          jabatan: row.jabatan,
          approvalStatus: "DISETUJUI",
          status: "AKTIF",
          createdAt: now,
          updatedAt: now,
        });

        await createAuditLogInTransaction(tx, actor, "PERSONNEL_CREATED", "personnel", row.nrp, {
          source: "CSV_IMPORT",
        });
      });
      success++;
    } catch (error) {
      skipped.push({ row: rowNum, reason: error instanceof Error ? error.message : "Kesalahan tidak diketahui", data: { nrp: row.nrp, nama: row.nama, pangkat: row.pangkat, jabatan: row.jabatan, username: row.username } });
    }
  }

  await createAuditLog(actor, "PERSONNEL_IMPORTED", "personnel", null, {
    successCount: success,
    skippedCount: skipped.length,
  });

  return { success, skipped };
}

export async function updatePersonnel(
  actor: Account,
  personnelId: string,
  data: Partial<Omit<PersonnelInput, "nrp" | "password">>
): Promise<Account> {
  return withTransaction(async (tx) => {
    const existing = await tx.select().from(accounts).where(eq(accounts.id, personnelId)).limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Personel tidak ditemukan.");
    if (existing[0].role !== "PERSONEL") throw new Error("FORBIDDEN:Bukan akun personel.");

    const updates: Partial<NewAccount> = { updatedAt: new Date() };
    const changedFields: string[] = [];

    if (data.nama !== undefined && data.nama !== existing[0].nama) {
      updates.nama = data.nama;
      changedFields.push("nama");
    }
    if (data.pangkat !== undefined && data.pangkat !== existing[0].pangkat) {
      updates.pangkat = data.pangkat;
      changedFields.push("pangkat");
    }
    if (data.jabatan !== undefined && data.jabatan !== existing[0].jabatan) {
      updates.jabatan = data.jabatan;
      changedFields.push("jabatan");
    }
    if (data.username !== undefined) {
      const normalized = data.username.toLowerCase();
      if (normalized !== existing[0].username) {
        const existingUsername = await tx.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.username, normalized), ne(accounts.id, personnelId))).limit(1);
        if (existingUsername.length > 0) throw new Error("CONFLICT:Username sudah digunakan.");
        updates.username = normalized;
        changedFields.push("username");
      }
    }

    if (changedFields.length > 0) {
      await tx.update(accounts).set(updates).where(eq(accounts.id, personnelId));
      await createAuditLogInTransaction(tx, actor, "PERSONNEL_UPDATED", "personnel", personnelId, {
        changedFields,
      });
    }

    const updated = await tx.select().from(accounts).where(eq(accounts.id, personnelId)).limit(1);
    return updated[0];
  });
}

export async function deletePersonnel(actor: Account, personnelId: string): Promise<void> {
  await withTransaction(async (tx) => {
    const personnel = await tx.select().from(accounts).where(eq(accounts.id, personnelId)).limit(1);
    if (personnel.length === 0) throw new Error("NOT_FOUND:Personel tidak ditemukan.");
    if (personnel[0].role !== "PERSONEL") throw new Error("FORBIDDEN:Bukan akun personel.");

    const activeActivity = await tx.select({ id: activities.id }).from(activities).where(and(eq(activities.personnelAccountId, personnelId), eq(activities.status, "AKTIF"))).limit(1);

    if (activeActivity.length > 0) {
      throw new Error("CONFLICT:Personel masih memiliki aktivitas keluar yang belum diselesaikan.");
    }

    const persitLinksToDelete = await tx.select({ persitAccountId: persitLinks.persitAccountId }).from(persitLinks).where(and(eq(persitLinks.personnelAccountId, personnelId), eq(persitLinks.status, "DISETUJUI")));

    for (const link of persitLinksToDelete) {
      await tx.delete(accounts).where(eq(accounts.id, link.persitAccountId));
      await createAuditLogInTransaction(tx, actor, "PERSIT_ACCOUNT_DELETED", "account", link.persitAccountId, {
        reason: "PERSONNEL_DELETED",
        statusBefore: "DISETUJUI",
      });
    }

    await tx.delete(activities).where(eq(activities.personnelAccountId, personnelId));
    await tx.delete(accounts).where(eq(accounts.id, personnelId));

    await createAuditLogInTransaction(tx, actor, "PERSONNEL_DELETED", "personnel", personnelId, {});
  });
}

export async function getPersonnelList(
  filters: {
    search?: string;
    status?: "AKTIF" | "NONAKTIF" | "MENUNGGU" | "ALL";
    page?: number;
    pageSize?: number;
  } = {}
): Promise<{ data: (SafePersonnel & { presence: "DI DALAM" | "DI LUAR"; exitGate?: Gate; exitAt?: Date; tujuan?: string; keperluan?: string })[]; total: number }> {
  const { search, status = "ALL", page = 1, pageSize = 25 } = filters;
  const db = getDb();

  const conditions = [eq(accounts.role, "PERSONEL")];
  if (search) {
    conditions.push(or(ilike(accounts.nama, `%${search}%`), ilike(accounts.nrp, `%${search}%`), ilike(accounts.username, `%${search}%`))!);
  }
  if (status === "AKTIF") conditions.push(eq(accounts.status, "AKTIF"));
  else if (status === "NONAKTIF") conditions.push(eq(accounts.status, "NONAKTIF"));
  else if (status === "MENUNGGU") conditions.push(eq(accounts.approvalStatus, "MENUNGGU"));

  const whereClause = and(...conditions);

  const totalResult = await db.select({ count: count() }).from(accounts).where(whereClause);
  const total = totalResult[0]?.count ?? 0;

  const personnel = await db
    .select()
    .from(accounts)
    .where(whereClause)
    .orderBy(asc(accounts.nama))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const personnelIds = personnel.map(p => p.id);
  const activeActivities = personnelIds.length > 0
    ? await db
        .select({
          personnelAccountId: activities.personnelAccountId,
          exitGateId: activities.exitGateId,
          exitAt: activities.exitAt,
          tujuan: activities.tujuan,
          keperluan: activities.keperluan,
          gateName: gates.name,
        })
        .from(activities)
        .innerJoin(gates, eq(activities.exitGateId, gates.id))
        .where(and(eq(activities.status, "AKTIF"), inArray(activities.personnelAccountId, personnelIds)))
    : [];

  const activityMap = new Map(activeActivities.map(a => [a.personnelAccountId, a]));

  const data = personnel.map(p => {
    const activity = activityMap.get(p.id);
    return {
      ...toSafePersonnel(p),
      presence: (activity ? "DI LUAR" : "DI DALAM") as "DI DALAM" | "DI LUAR",
      exitGate: activity ? { id: activity.exitGateId, name: activity.gateName, location: "", status: "AKTIF" as const, qrTokenHash: "", qrRegeneratedAt: new Date(), createdAt: new Date(), updatedAt: new Date() } : undefined,
      exitAt: activity?.exitAt,
      tujuan: activity?.tujuan,
      keperluan: activity?.keperluan,
    };
  });

  return { data, total };
}

export async function getPersonnelById(id: string): Promise<SafePersonnel | null> {
  const db = getDb();
  const result = await db.select().from(accounts).where(and(eq(accounts.id, id), eq(accounts.role, "PERSONEL"))).limit(1);
  return result[0] ? toSafePersonnel(result[0]) : null;
}

export async function getPendingRegistrations(): Promise<SafePersonnel[]> {
  const db = getDb();
  const result = await db.select().from(accounts).where(and(eq(accounts.role, "PERSONEL"), eq(accounts.approvalStatus, "MENUNGGU"))).orderBy(asc(accounts.createdAt));
  return result.map(toSafePersonnel);
}

export async function approveRegistration(actor: Account, personnelId: string): Promise<Account> {
  return withTransaction(async (tx) => {
    const personnel = await tx.select().from(accounts).where(and(eq(accounts.id, personnelId), eq(accounts.role, "PERSONEL"), eq(accounts.approvalStatus, "MENUNGGU"))).limit(1);
    if (personnel.length === 0) throw new Error("NOT_FOUND:Pendaftaran tidak ditemukan atau sudah diproses.");

    await tx.update(accounts).set({ approvalStatus: "DISETUJUI", updatedAt: new Date() }).where(eq(accounts.id, personnelId));
    await createAuditLogInTransaction(tx, actor, "PERSONNEL_APPROVED", "personnel", personnelId, {});

    const updated = await tx.select().from(accounts).where(eq(accounts.id, personnelId)).limit(1);
    return updated[0];
  });
}

export async function rejectRegistration(actor: Account, personnelId: string): Promise<void> {
  await withTransaction(async (tx) => {
    const personnel = await tx.select().from(accounts).where(and(eq(accounts.id, personnelId), eq(accounts.role, "PERSONEL"), eq(accounts.approvalStatus, "MENUNGGU"))).limit(1);
    if (personnel.length === 0) throw new Error("NOT_FOUND:Pendaftaran tidak ditemukan atau sudah diproses.");

    await tx.delete(accounts).where(eq(accounts.id, personnelId));
    await createAuditLogInTransaction(tx, actor, "PERSONNEL_REJECTED", "personnel", personnelId, {});
  });
}

export async function registerPersonnel(
  data: PersonnelInput
): Promise<{ account: Account }> {
  data = personnelSchema.parse(data);
  return withTransaction(async (tx) => {
    const existingNrp = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.nrp, data.nrp)).limit(1);
    if (existingNrp.length > 0) throw new Error("CONFLICT:NRP sudah terdaftar.");

    const existingUsername = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.username, data.username.toLowerCase())).limit(1);
    if (existingUsername.length > 0) throw new Error("CONFLICT:Username sudah digunakan.");

    const passwordHash = await hashPassword(data.password);
    const now = new Date();

    const result = await tx
      .insert(accounts)
      .values({
        role: "PERSONEL",
        username: data.username.toLowerCase(),
        passwordHash,
        nama: data.nama,
        nrp: data.nrp,
        pangkat: data.pangkat,
        jabatan: data.jabatan,
        approvalStatus: "MENUNGGU",
        status: "AKTIF",
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const account = result[0];
    await createAuditLogInTransaction(tx, null, "PERSONNEL_REGISTERED", "personnel", account.id, {
      source: "REGISTRATION_LINK",
    });

    return { account };
  });
}