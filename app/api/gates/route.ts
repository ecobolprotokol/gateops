import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { createGate } from "@/server/domain/gate";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type GateInput } from "@/server/domain/gate";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "gate:create");

    const body = await request.json();
    const data = body as GateInput;

    const result = await createGate(session.account, data);

    if ("error" in result) {
      return Response.json({ error: { code: "CONFLICT", message: result.error } }, { status: 409 });
    }

    return Response.json({ success: true, qrToken: result.qrToken });
  } catch (error) {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}