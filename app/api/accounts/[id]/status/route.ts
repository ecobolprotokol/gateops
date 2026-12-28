import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { changeAccountStatus } from "@/server/domain/account";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { z } from "zod";

const schema = z.object({ status: z.enum(["AKTIF", "NONAKTIF"]) }).strict();

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    requirePermission(session.account, "account:update");
    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    const account = await changeAccountStatus(session.account, id, parsed.data.status);
    return Response.json({ success: true, account: { id: account.id, status: account.status } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHENTICATED") return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    if (message === "MUST_CHANGE_PASSWORD") return Response.json({ error: { code: ERROR_CODES.MUST_CHANGE_PASSWORD, message: getErrorMessage(ERROR_CODES.MUST_CHANGE_PASSWORD) } }, { status: 403 });
    if (message === "FORBIDDEN" || message.startsWith("FORBIDDEN:")) return Response.json({ error: { code: ERROR_CODES.FORBIDDEN, message: message.split(":").slice(1).join(":") || getErrorMessage(ERROR_CODES.FORBIDDEN) } }, { status: 403 });
    if (message.startsWith("NOT_FOUND:")) return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: message.slice(10) } }, { status: 404 });
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}
