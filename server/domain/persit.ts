// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and, desc, asc, count, inArray } from "drizzle-orm";
import { getDb, withTransaction } from "../db";
import { accounts, persitLinks, activities, type Account, type PersitLink } from "../db/schema";
import { hashPassword } from "../auth/crypto";
import { createAuditLog, createAuditLogInTransaction } from "../audit";
import { z } from "zod";

export const persitRegistrationSchema = z.object({
  nrp: z.string().regex(/^[0-9]{6,12}$/, "NRP harus 6-12 digit angka"),
  nama: z.string().min(3, "Nama minimal 3 karakter").max(100, "Nama maksimal 100 karakter"),
  username: z.string().regex(/^[a-z][a-z0-9._]{2,31}$/, "Username tidak valid"),
  password: z.string().min(1, "Password wajib diisi").max(256, "Password maksimal 256 karakter"),
});

export type PersitRegistrationInput = z.infer<typeof persitRegistrationSchema>;

export async function registerPersit(data: PersitRegistrationInput): Promise<{ account: Account }> {
  return withTransaction(async (tx) => {
    const personnel = await tx.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.nrp, data.nrp), eq(accounts.role, "PERSONEL"), eq(accounts.approvalStatus, "DISETUJUI"))).limit(1);
    if (personnel.length === 0) throw new Error("NOT_FOUND:NRP tidak terdaftar pada data personel.");

    const existingUsername = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.username, data.username.toLowerCase())).limit(1);
    if (existingUsername.length > 0) throw new Error("CONFLICT:Username sudah digunakan.");

    const passwordHash = await hashPassword(data.password);
    const now = new Date();

    const accountResult = await tx
      .insert(accounts)
      .values({
        role: "PERSIT",
        username: data.username.toLowerCase(),
        passwordHash,
        nama: data.nama,
        nrp: null,
        pangkat: null,
        jabatan: null,
        approvalStatus: "DISETUJUI",
        status: "AKTIF",
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const account = accountResult[0];

    await tx.insert(persitLinks).values({
      persitAccountId: account.id,
      requestedNrp: data.nrp,
      status: "MENUNGGU",
      createdAt: now,
    });

    await createAuditLogInTransaction(tx, account, "PERSIT_REGISTERED", "persit_link", account.id, {
      requestedNrp: data.nrp,
    });

    return { account };
  });
}

export async function getPersitLinkList(
  filters: {
    status?: "MENUNGGU" | "DISETUJUI" | "DITOLAK" | "ALL";
    page?: number;
    pageSize?: number;
  } = {}
): Promise<{ data: (PersitLink & { persit: Pick<Account, "id" | "nama" | "username">; personnel?: Pick<Account, "id" | "nama" | "nrp" | "pangkat" | "jabatan"> })[]; total: number }> {
  const { status = "MENUNGGU", page = 1, pageSize = 25 } = filters;
  const db = getDb();

  const conditions = [];
  if (status !== "ALL") conditions.push(eq(persitLinks.status, status));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const totalResult = await db.select({ count: count() }).from(persitLinks).where(whereClause);
  const total = totalResult[0]?.count ?? 0;

  const links = await db
    .select({
      link: persitLinks,
      persit: { id: accounts.id, nama: accounts.nama, username: accounts.username },
    })
    .from(persitLinks)
    .innerJoin(accounts, eq(persitLinks.persitAccountId, accounts.id))
    .where(whereClause)
    .orderBy(asc(persitLinks.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  // For pending requests, personnelAccountId is intentionally NULL until approval.
  // Resolve the requested NRP to an eligible, approved personnel record so the
  // Super Admin can see whether the request is approvable before clicking Setujui.
  const requestedNrps = [...new Set(links.map(l => l.link.requestedNrp).filter(Boolean))];
  const personnel = requestedNrps.length > 0
    ? await db.select({
        id: accounts.id,
        nama: accounts.nama,
        nrp: accounts.nrp,
        pangkat: accounts.pangkat,
        jabatan: accounts.jabatan,
      }).from(accounts).where(and(
        inArray(accounts.nrp, requestedNrps),
        eq(accounts.role, "PERSONEL"),
        eq(accounts.approvalStatus, "DISETUJUI"),
      ))
    : [];
  const personnelById = new Map(personnel.map(p => [p.id, p]));
  const personnelByNrp = new Map(personnel.map(p => [p.nrp, p]));

  const data = links.map(l => ({
    ...l.link,
    persit: l.persit,
    personnel: l.link.personnelAccountId
      ? personnelById.get(l.link.personnelAccountId)
      : personnelByNrp.get(l.link.requestedNrp),
  }));

  return { data, total };
}

export async function approvePersitLink(actor: Account, persitAccountId: string): Promise<void> {
  await withTransaction(async (tx) => {
    const link = await tx.select().from(persitLinks).where(and(eq(persitLinks.persitAccountId, persitAccountId), eq(persitLinks.status, "MENUNGGU"))).limit(1);
    if (link.length === 0) throw new Error("NOT_FOUND:Pengajuan tidak ditemukan atau sudah diproses.");

    const personnel = await tx.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.nrp, link[0].requestedNrp), eq(accounts.role, "PERSONEL"), eq(accounts.approvalStatus, "DISETUJUI"))).limit(1);
    if (personnel.length === 0) throw new Error("NOT_FOUND:NRP personel tidak ditemukan. Tolak atau hapus pengajuan ini.");

    await tx.update(persitLinks).set({ personnelAccountId: personnel[0].id, status: "DISETUJUI", reviewedBy: actor.id, reviewedAt: new Date() }).where(eq(persitLinks.persitAccountId, persitAccountId));
    await createAuditLogInTransaction(tx, actor, "PERSIT_APPROVED", "persit_link", persitAccountId, {});
  });
}

export async function rejectPersitLink(actor: Account, persitAccountId: string): Promise<void> {
  await withTransaction(async (tx) => {
    const link = await tx.select().from(persitLinks).where(and(eq(persitLinks.persitAccountId, persitAccountId), eq(persitLinks.status, "MENUNGGU"))).limit(1);
    if (link.length === 0) throw new Error("NOT_FOUND:Pengajuan tidak ditemukan atau sudah diproses.");

    await tx.update(persitLinks).set({ status: "DITOLAK", reviewedBy: actor.id, reviewedAt: new Date() }).where(eq(persitLinks.persitAccountId, persitAccountId));
    await createAuditLogInTransaction(tx, actor, "PERSIT_REJECTED", "persit_link", persitAccountId, {});
  });
}

export async function deletePersitAccount(actor: Account, persitAccountId: string): Promise<void> {
  await withTransaction(async (tx) => {
    const link = await tx.select().from(persitLinks).where(eq(persitLinks.persitAccountId, persitAccountId)).limit(1);
    if (link.length === 0) throw new Error("NOT_FOUND:Akun Persit tidak ditemukan.");

    const statusBefore = link[0].status;

    await tx.delete(persitLinks).where(eq(persitLinks.persitAccountId, persitAccountId));
    await tx.delete(accounts).where(eq(accounts.id, persitAccountId));

    await createAuditLogInTransaction(tx, actor, "PERSIT_ACCOUNT_DELETED", "account", persitAccountId, { statusBefore });
  });
}

export async function getPersitDashboard(persitAccountId: string): Promise<{ link: PersitLink; personnel?: Pick<Account, "id" | "nama" | "nrp" | "pangkat" | "jabatan">; presence: "DI DALAM" | "DI LUAR" } | null> {
  const db = getDb();

  const link = await db.select().from(persitLinks).where(eq(persitLinks.persitAccountId, persitAccountId)).limit(1);
  if (link.length === 0) return null;

  const linkData = link[0];

  if (linkData.status !== "DISETUJUI" || !linkData.personnelAccountId) {
    return { link: linkData, presence: "DI DALAM" };
  }

  const personnel = await db.select({ id: accounts.id, nama: accounts.nama, nrp: accounts.nrp, pangkat: accounts.pangkat, jabatan: accounts.jabatan }).from(accounts).where(eq(accounts.id, linkData.personnelAccountId)).limit(1);
  if (personnel.length === 0) return { link: linkData, presence: "DI DALAM" };

  const activeActivity = await db.select({ id: activities.id }).from(activities).where(and(eq(activities.personnelAccountId, linkData.personnelAccountId!), eq(activities.status, "AKTIF"))).limit(1);

  return {
    link: linkData,
    personnel: personnel[0],
    presence: activeActivity.length > 0 ? "DI LUAR" : "DI DALAM",
  };
}