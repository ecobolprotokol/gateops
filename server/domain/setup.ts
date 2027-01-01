import { and, count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, withTransaction } from "../db";
import { accounts, passkeyRecoveryTokens } from "../db/schema";
import { hashPassword, generateRegistrationToken, hashToken } from "../auth/crypto";

const setupSchema = z.object({
  code: z.string().min(1),
  nama: z.string().trim().min(3).max(100),
  username: z.string().trim().regex(/^[a-z][a-z0-9._]{2,31}$/),
});

export async function hasActiveSuperAdmin(): Promise<boolean> {
  const db = getDb();
  const [result] = await db.select({ total: count() }).from(accounts)
    .where(and(eq(accounts.role, "SUPER_ADMIN"), eq(accounts.status, "AKTIF")));
  return (result?.total ?? 0) > 0;
}

export async function createInitialSuperAdmin(
  input: unknown,
  _establishSession?: (accountId: string) => Promise<unknown>,
): Promise<
  { ok: true; token: string } | { ok: false; status: number; code: string; message: string }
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
  const passwordHash = await hashPassword(generateRegistrationToken());
  const recoveryToken = generateRegistrationToken();
  const recoveryExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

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

      await tx.insert(passkeyRecoveryTokens).values({
        accountId: account.id,
        tokenHash: hashToken(recoveryToken),
        createdBy: account.id,
        createdAt: new Date(),
        expiresAt: recoveryExpiresAt,
      });
      return account.id;
    });

    // Bootstrap Super Admin receives a one-time recovery grant to enroll the first Passkey.
    return { ok: true, token: recoveryToken };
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
