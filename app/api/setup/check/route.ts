import { getDb } from "@/server/db/client";
import { accounts } from "@/server/db/schema";
import { eq, count } from "drizzle-orm";
import { hashPassword } from "@/server/auth/crypto";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { createSession } from "@/server/auth/session";

export async function GET() {
  try {
    const db = getDb();
    const result = await db.select({ count: count() }).from(accounts).where(and(eq(accounts.role, "SUPER_ADMIN"), eq(accounts.status, "AKTIF")));
    const hasSuperAdmin = (result[0]?.count ?? 0) > 0;

    return Response.json({ hasSuperAdmin });
  } catch {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getDb();
    const existing = await db.select({ count: count() }).from(accounts).where(and(eq(accounts.role, "SUPER_ADMIN"), eq(accounts.status, "AKTIF")));
    if ((existing[0]?.count ?? 0) > 0) {
      return Response.json({ error: { code: "FORBIDDEN", message: "Super Admin sudah ada" } }, { status: 403 });
    }

    const body = await request.json();
    const { code, nama, username, password } = body;

    const initialCode = process.env.INITIAL_ADMIN_CODE;
    if (!initialCode || code !== initialCode) {
      return Response.json({ error: { code: "INVALID_CODE", message: "Kode setup tidak valid" } }, { status: 400 });
    }

    const normalizedUsername = username.toLowerCase().trim();
    const existingUsername = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.username, normalizedUsername)).limit(1);
    if (existingUsername.length > 0) {
      return Response.json({ error: { code: "CONFLICT", message: "Username sudah digunakan" } }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const now = new Date();

    const result = await db.insert(accounts).values({
      role: "SUPER_ADMIN",
      username: normalizedUsername,
      passwordHash,
      nama,
      nrp: null,
      pangkat: null,
      jabatan: null,
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
      createdAt: now,
      updatedAt: now,
    }).returning();

    const account = result[0];
    await createSession(account.id);

    return Response.json({ success: true });
  } catch {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}

import { and } from "drizzle-orm";