import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getAccountById, updateAccount } from "@/server/domain/account";
import { deletePersonnel } from "@/server/domain/personnel";
import { getDb } from "@/server/db";
import { activities } from "@/server/db/schema";
import { eq, and } from "drizzle-orm";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { z } from "zod";

const idSchema = z.string().uuid();
const updateSchema = z.object({
  nama: z.string().trim().min(3).max(100),
  username: z.string().trim().regex(/^[a-z][a-z0-9._]{2,31}$/),
  pangkat: z.string().trim().max(100).optional(),
  jabatan: z.string().trim().max(100).optional(),
}).strict();

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHENTICATED") return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
  if (message === "MUST_CHANGE_PASSWORD") return Response.json({ error: { code: ERROR_CODES.MUST_CHANGE_PASSWORD, message: getErrorMessage(ERROR_CODES.MUST_CHANGE_PASSWORD) } }, { status: 403 });
    if (message === "FORBIDDEN" || message.startsWith("FORBIDDEN:")) return Response.json({ error: { code: ERROR_CODES.FORBIDDEN, message: getErrorMessage(ERROR_CODES.FORBIDDEN) } }, { status: 403 });
  if (message.startsWith("NOT_FOUND:")) return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: message.slice(10) } }, { status: 404 });
  if (message.startsWith("CONFLICT:")) return Response.json({ error: { code: ERROR_CODES.CONFLICT, message: message.slice(8) } }, { status: 409 });
  if (message.startsWith("VALIDATION_FAILED:")) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: message.slice(18) } }, { status: 400 });
  return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "account:read");
    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const account = await getAccountById(id);
    if (!account) return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: getErrorMessage(ERROR_CODES.NOT_FOUND) } }, { status: 404 });
    const { passwordHash: _passwordHash, failedLoginCount: _failedLoginCount, lockedUntil: _lockedUntil, ...safeAccount } = account;
    let presence: "DI DALAM" | "DI LUAR" = "DI DALAM";
    if (account.role === "PERSONEL") {
      const db = getDb();
      const active = await db.select({ id: activities.id }).from(activities).where(and(eq(activities.personnelAccountId, id), eq(activities.status, "AKTIF"))).limit(1);
      if (active.length > 0) presence = "DI LUAR";
    }
    return Response.json({ account: safeAccount, presence });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "account:update");
    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: parsed.error.issues[0]?.message ?? getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const account = await updateAccount(session.account, id, parsed.data);
    const { passwordHash: _passwordHash, failedLoginCount: _failedLoginCount, lockedUntil: _lockedUntil, ...safeAccount } = account;
    return Response.json({ account: safeAccount });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    requirePermission(session.account, "personnel:delete");
    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    await deletePersonnel(session.account, id);
    return Response.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
