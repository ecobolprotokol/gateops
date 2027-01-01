// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and, or, ilike, desc, asc, count, ne, isNotNull, isNull } from "drizzle-orm";
import { getDb, withTransaction } from "../db";
import { accounts, activities, sessions, passkeys, authChallenges, passkeyRecoveryTokens, type Account, type NewAccount } from "../db/schema";
import { hashPassword, verifyPassword, generateTempPassword, generateRegistrationToken, hashToken } from "../auth/crypto";
import { createAuditLog, createAuditLogInTransaction } from "../audit";
import { z } from "zod";

export const accountSchema = z.object({
  nama: z.string().min(3, "Nama minimal 3 karakter").max(100, "Nama maksimal 100 karakter"),
  username: z.string().regex(/^[a-z][a-z0-9._]{2,31}$/, "Username tidak valid"),
  password: z.string().min(1, "Password wajib diisi").max(256, "Password maksimal 256 karakter"),
  role: z.enum(["SUPER_ADMIN", "KOMANDAN"]),
  nrp: z.string().regex(/^[0-9]{6,12}$/, "NRP harus 6-12 digit angka").optional(),
  pangkat: z.string().max(100, "Pangkat maksimal 100 karakter").optional(),
  jabatan: z.string().max(100, "Jabatan maksimal 100 karakter").optional(),
});

export type AccountInput = z.infer<typeof accountSchema>;

export async function createAccount(actor: Account, data: AccountInput): Promise<Account> {
  data = accountSchema.parse(data);
  return withTransaction(async (tx) => {
    const existingUsername = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.username, data.username.toLowerCase())).limit(1);
    if (existingUsername.length > 0) throw new Error("CONFLICT:Username sudah digunakan.");

    if (data.role === "KOMANDAN") {
      if (!data.nrp || !data.pangkat || !data.jabatan) throw new Error("VALIDATION_FAILED:NRP, pangkat, dan jabatan wajib diisi untuk Komandan.");
      const existingNrp = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.nrp, data.nrp)).limit(1);
      if (existingNrp.length > 0) throw new Error("CONFLICT:NRP sudah terdaftar.");
    }

    const passwordHash = await hashPassword(data.password);
    const now = new Date();

    const result = await tx
      .insert(accounts)
      .values({
        role: data.role,
        username: data.username.toLowerCase(),
        passwordHash,
        nama: data.nama,
        nrp: data.role === "KOMANDAN" ? data.nrp! : null,
        pangkat: data.role === "KOMANDAN" ? data.pangkat! : null,
        jabatan: data.role === "KOMANDAN" ? data.jabatan! : null,
        approvalStatus: "DISETUJUI",
        status: "AKTIF",
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const account = result[0];
    await createAuditLogInTransaction(tx, actor, "ACCOUNT_CREATED", "account", account.id, { source: "MANUAL" });

    return account;
  });
}

export async function updateAccount(actor: Account, accountId: string, data: Partial<Omit<AccountInput, "role" | "password" | "nrp">>): Promise<Account> {
  data = accountSchema.partial().omit({ role: true, password: true, nrp: true }).parse(data);
  return withTransaction(async (tx) => {
    const existing = await tx.select().from(accounts).where(eq(accounts.id, accountId)).limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Akun tidak ditemukan.");
    if (existing[0].role === "PERSONEL" || existing[0].role === "PERSIT") throw new Error("FORBIDDEN:Tidak dapat mengubah akun personel atau persit dari sini.");

    const updates: Partial<NewAccount> = { updatedAt: new Date() };
    const changedFields: string[] = [];

    if (data.nama !== undefined && data.nama !== existing[0].nama) {
      updates.nama = data.nama;
      changedFields.push("nama");
    }
    if (data.username !== undefined) {
      const normalized = data.username.toLowerCase();
      if (normalized !== existing[0].username) {
        const existingUsername = await tx.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.username, normalized), ne(accounts.id, accountId))).limit(1);
        if (existingUsername.length > 0) throw new Error("CONFLICT:Username sudah digunakan.");
        updates.username = normalized;
        changedFields.push("username");
      }
    }
    if (existing[0].role === "KOMANDAN") {
      if (data.pangkat !== undefined && data.pangkat !== existing[0].pangkat) {
        updates.pangkat = data.pangkat;
        changedFields.push("pangkat");
      }
      if (data.jabatan !== undefined && data.jabatan !== existing[0].jabatan) {
        updates.jabatan = data.jabatan;
        changedFields.push("jabatan");
      }
    }

    if (changedFields.length > 0) {
      await tx.update(accounts).set(updates).where(eq(accounts.id, accountId));
      await createAuditLogInTransaction(tx, actor, "ACCOUNT_UPDATED", "account", accountId, { changedFields });
    }

    const updated = await tx.select().from(accounts).where(eq(accounts.id, accountId)).limit(1);
    return updated[0];
  });
}

export async function changeAccountStatus(actor: Account, accountId: string, status: "AKTIF" | "NONAKTIF"): Promise<Account> {
  return withTransaction(async (tx) => {
    const existing = await tx.select().from(accounts).where(eq(accounts.id, accountId)).limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Akun tidak ditemukan.");

    const target = existing[0];

    if (target.id === actor.id) throw new Error("FORBIDDEN:Tidak dapat mengubah status akun sendiri.");
    if (target.role === "SUPER_ADMIN" && status === "NONAKTIF") {
      const activeSuperAdmins = await tx.select({ count: count() }).from(accounts).where(and(eq(accounts.role, "SUPER_ADMIN"), eq(accounts.status, "AKTIF")));
      if (activeSuperAdmins[0]?.count === 1) throw new Error("FORBIDDEN:Tidak dapat menonaktifkan Super Admin AKTIF terakhir.");
    }
    if (target.role === "PERSONEL") {
      const activeActivity = await tx.select({ id: activities.id }).from(activities).where(and(eq(activities.personnelAccountId, target.id), eq(activities.status, "AKTIF"))).limit(1);
      if (activeActivity.length > 0) throw new Error("FORBIDDEN:Personel sedang DI LUAR. Harus kembali terlebih dahulu.");
    }

    const statusBefore = target.status;
    await tx.update(accounts).set({ status, updatedAt: new Date() }).where(eq(accounts.id, accountId));
    await createAuditLogInTransaction(tx, actor, "ACCOUNT_STATUS_CHANGED", "account", accountId, { statusBefore, statusAfter: status });

    if (status === "NONAKTIF") {
      await tx.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.accountId, accountId));
    }

    const updated = await tx.select().from(accounts).where(eq(accounts.id, accountId)).limit(1);
    return updated[0];
  });
}

export async function resetAccountPassword(actor: Account, accountId: string): Promise<{ tempPassword: string }> {
  if (actor.role !== "SUPER_ADMIN" || actor.mustChangePassword || actor.id === accountId) throw new Error("FORBIDDEN");
  return withTransaction(async (tx) => {
    const existing = await tx.select().from(accounts).where(eq(accounts.id, accountId)).for("update").limit(1);
    if (existing.length === 0) throw new Error("NOT_FOUND:Akun tidak ditemukan.");
    // Account recovery is an assisted flow for non-admin accounts only. Protect
    // Super Admin credentials from being reset through the ordinary account UI.
    if (existing[0].role === "SUPER_ADMIN") throw new Error("FORBIDDEN:Pemulihan akun Super Admin harus melalui prosedur darurat terpisah.");

    const tempPassword = generateTempPassword();
    const passwordHash = await hashPassword(tempPassword);
    const now = new Date();

    await tx.update(accounts).set({
      passwordHash,
      mustChangePassword: true,
      passkeyRequired: false,
      failedLoginCount: 0,
      lockedUntil: null,
      updatedAt: now,
    }).where(eq(accounts.id, accountId));
    await tx.update(sessions).set({ revokedAt: now }).where(eq(sessions.accountId, accountId));
    const revokedPasskeys = await tx.delete(passkeys).where(eq(passkeys.accountId, accountId)).returning({ id: passkeys.id });
    await tx.delete(authChallenges).where(eq(authChallenges.accountId, accountId));
    await createAuditLogInTransaction(tx, actor, "PASSWORD_RESET", "account", accountId, { revokedPasskeyCount: revokedPasskeys.length });

    return { tempPassword };
  });
}

export async function startPasskeyRecovery(actor: Account, accountId: string): Promise<{ token: string; expiresAt: Date }> {
  if (actor.role !== "SUPER_ADMIN" || actor.mustChangePassword || actor.id === accountId) throw new Error("FORBIDDEN");
  return withTransaction(async (tx) => {
    const [target] = await tx.select().from(accounts).where(eq(accounts.id, accountId)).for("update").limit(1);
    if (!target) throw new Error("NOT_FOUND:Akun tidak ditemukan.");
    if (target.role === "SUPER_ADMIN") throw new Error("FORBIDDEN:Pemulihan Super Admin harus melalui prosedur darurat terpisah.");
    if (target.status !== "AKTIF" || target.approvalStatus !== "DISETUJUI") {
      throw new Error("VALIDATION_FAILED:Akun harus aktif dan telah disetujui.");
    }
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
    const token = generateRegistrationToken();
    await tx.update(passkeyRecoveryTokens).set({ usedAt: now })
      .where(and(eq(passkeyRecoveryTokens.accountId, accountId), isNull(passkeyRecoveryTokens.usedAt)));
    await tx.update(sessions).set({ revokedAt: now }).where(eq(sessions.accountId, accountId));
    const revokedPasskeys = await tx.delete(passkeys).where(eq(passkeys.accountId, accountId)).returning({ id: passkeys.id });
    await tx.delete(authChallenges).where(eq(authChallenges.accountId, accountId));
    await tx.insert(passkeyRecoveryTokens).values({
      accountId, tokenHash: hashToken(token), createdBy: actor.id, createdAt: now, expiresAt,
    });
    await createAuditLogInTransaction(tx, actor, "PASSKEY_RECOVERY_STARTED", "account", accountId, {
      revokedPasskeyCount: revokedPasskeys.length,
    });
    return { token, expiresAt };
  });
}

export async function setAccountPasskeyPolicy(actor: Account, accountId: string, required: boolean): Promise<{ passkeyRequired: boolean }> {
  if (actor.role !== "SUPER_ADMIN" || actor.mustChangePassword) throw new Error("FORBIDDEN");
  if (actor.id === accountId) throw new Error("FORBIDDEN:Kebijakan Passkey akun Super Admin tidak dapat diubah dari menu ini.");
  return withTransaction(async (tx) => {
    const [target] = await tx.select().from(accounts).where(eq(accounts.id, accountId)).for("update");
    if (!target) throw new Error("NOT_FOUND:Akun tidak ditemukan.");
    if (target.role === "SUPER_ADMIN") throw new Error("FORBIDDEN:Kebijakan akun Super Admin dikelola melalui jalur pemulihan darurat.");
    if (required) {
      if (target.status !== "AKTIF" || target.approvalStatus !== "DISETUJUI" || target.mustChangePassword) {
        throw new Error("VALIDATION_FAILED:Akun harus aktif dan tidak sedang diwajibkan mengganti password.");
      }
      const verified = await tx.select({ id: passkeys.id }).from(passkeys)
        .where(and(eq(passkeys.accountId, accountId), isNotNull(passkeys.lastUsedAt))).limit(1);
      if (!verified.length) throw new Error("VALIDATION_FAILED:Akun harus memiliki Passkey yang sudah berhasil digunakan sebelum kebijakan diwajibkan.");
    }
    if (target.passkeyRequired !== required) {
      await tx.update(accounts).set({ passkeyRequired: required, updatedAt: new Date() }).where(eq(accounts.id, accountId));
      await createAuditLogInTransaction(tx, actor, "PASSKEY_POLICY_CHANGED", "account", accountId, {
        required, previous: target.passkeyRequired,
      });
    }
    return { passkeyRequired: required };
  });
}

export async function getAccountList(
  filters: {
    search?: string;
    role?: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT" | "ALL";
    status?: "AKTIF" | "NONAKTIF" | "ALL";
    page?: number;
    pageSize?: number;
  } = {}
): Promise<{ data: Account[]; total: number }> {
  const { search, role = "ALL", status = "ALL", page = 1, pageSize = 25 } = filters;
  const db = getDb();

  const conditions = [];
  if (search) {
    conditions.push(or(ilike(accounts.nama, `%${search}%`), ilike(accounts.username, `%${search}%`), ilike(accounts.nrp, `%${search}%`))!);
  }
  if (role !== "ALL") conditions.push(eq(accounts.role, role));
  if (status !== "ALL") conditions.push(eq(accounts.status, status));

  const whereClause = and(...conditions);

  const totalResult = await db.select({ count: count() }).from(accounts).where(whereClause);
  const total = totalResult[0]?.count ?? 0;

  const data = await db
    .select()
    .from(accounts)
    .where(whereClause)
    .orderBy(asc(accounts.nama))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { data, total };
}

export async function getAccountById(id: string): Promise<Account | null> {
  const db = getDb();
  const result = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);
  return result[0] ?? null;
}