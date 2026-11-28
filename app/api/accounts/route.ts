import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { createAccount } from "@/server/domain/account";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type AccountInput } from "@/server/domain/account";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "account:create");

    const body = await request.json();
    const data = body as AccountInput;

    await createAccount(session.account, data);

    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Error) {
      const message = error.message;
      if (message.startsWith("CONFLICT:")) {
        return Response.json({ error: { code: "CONFLICT", message: message.slice(8) } }, { status: 409 });
      }
      if (message.startsWith("FORBIDDEN:")) {
        return Response.json({ error: { code: "FORBIDDEN", message: message.slice(10) } }, { status: 403 });
      }
      if (message.startsWith("VALIDATION_FAILED:")) {
        return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: message.slice(18) } }, { status: 400 });
      }
    }
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}