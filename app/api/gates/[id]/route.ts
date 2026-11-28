import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getGateById, updateGate, regenerateQr } from "@/server/domain/gate";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "gate:read");

    const { id } = await params;
    const gate = await getGateById(id);

    if (!gate) {
      return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: getErrorMessage(ERROR_CODES.NOT_FOUND) } }, { status: 404 });
    }

    return Response.json({ gate });
  } catch (error) {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "gate:update");

    const { id } = await params;
    const body = await request.json();

    await updateGate(session.account, id, body);

    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Error) {
      const message = error.message;
      if (message.startsWith("CONFLICT:")) {
        return Response.json({ error: { code: "CONFLICT", message: message.slice(8) } }, { status: 409 });
      }
      if (message.startsWith("NOT_FOUND:")) {
        return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: message.slice(10) } }, { status: 404 });
      }
      if (message.startsWith("FORBIDDEN:")) {
        return Response.json({ error: { code: "FORBIDDEN", message: message.slice(10) } }, { status: 403 });
      }
    }
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "gate:update");

    const { id } = await params;
    const result = await regenerateQr(session.account, id);

    if ("error" in result) {
      return Response.json({ error: { code: "CONFLICT", message: result.error } }, { status: 409 });
    }

    return Response.json({ success: true, qrToken: result.qrToken });
  } catch (error) {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}