import { and, count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, withTransaction } from "../db";
import { accounts } from "../db/schema";
import { hashPassword } from "../auth/crypto";
import { createSession } from "../auth/session";

const setupSchema = z.object({
  code: z.string().min(1),
  nama: z.string().trim().min(3).max(100),
  username: z.string().trim().regex(/^[a-z][a-z0-9._]{2,31}$/),
  password: z.string().min(1).max(256),
});

export async function hasActiveSuperAdmin(): Promise<boolean> {
  const db = getDb();
  const [result] = await db.select({ total: count() }).from(accounts)
    .where(and(eq(accounts.role, "SUPER_ADMIN"), eq(accounts.status, "AKTIF")));
  return (result?.total ?? 0) > 0;
}

export async function createInitialSuperAdmin(
  input: unknown,
  establishSession: (accountId: string) => Promise<unknown> = createSession,
): Promise<
  { ok: true } | { ok: false; status: number; code: string; message: string }
> {
  const parsed = setupSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 400, code: "VALIDATION_FAILED", message: "Data setup tidak valid." };
  }

  const initialCode = process.env.INITIAL_ADMIN_CODE;
  if (!initialCode || parsed.data.code !== initialCode) {
    return { ok: false, status: 400, code: "INVALID_CODE", message: "Kode setup tidak valid." };
  }

  const normalizedUsername = parsed.data.username.toLowerCase();
  const passwordHash = await hashPassword(parsed.data.password);

  try {
    const accountId = await withTransaction(async (tx) => {
      // Serialize all first-admin attempts, including requests from separate app instances.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(71420261228)`);

      const [existing] = await tx.select({ total: count() }).from(accounts)
        .where(and(eq(accounts.role, "SUPER_ADMIN"), eq(accounts.status, "AKTIF")));
      if ((existing?.total ?? 0) > 0) {
        throw new Error("SETUP_ALREADY_COMPLETED");
      }

      const [account] = await tx.insert(accounts).values({
        role: "SUPER_ADMIN",
        username: normalizedUsername,
        passwordHash,
        nama: parsed.data.nama,
        nrp: null,
        pangkat: null,
        jabatan: null,
        approvalStatus: "DISETUJUI",
        status: "AKTIF",
        createdAt: new Date(),
        updatedAt: new Date(),
      }).returning({ id: accounts.id });

      return account.id;
    });

    // Create the session only after the account transaction commits.
    await establishSession(accountId);
    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message === "SETUP_ALREADY_COMPLETED") {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Super Admin sudah ada." };
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return { ok: false, status: 409, code: "CONFLICT", message: "Username sudah digunakan." };
    }
    throw error;
  }
}
