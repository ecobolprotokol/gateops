import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { reportGps } from "@/server/domain/gps";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "gps:report");

    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Invalid request body" } }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;
    const { permissionState, latitude, longitude } = payload;

    if (permissionState !== "GRANTED" && permissionState !== "DENIED") {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Invalid permissionState" } }, { status: 400 });
    }

    const isNumericCoordinate = (value: unknown) =>
      typeof value === "number" || (typeof value === "string" && value.trim().length > 0);
    const numericLatitude = isNumericCoordinate(latitude) ? Number(latitude) : undefined;
    const numericLongitude = isNumericCoordinate(longitude) ? Number(longitude) : undefined;
    if (permissionState === "GRANTED" && (
      numericLatitude === undefined || numericLongitude === undefined ||
      !Number.isFinite(numericLatitude) || !Number.isFinite(numericLongitude) ||
      numericLatitude < -90 || numericLatitude > 90 ||
      numericLongitude < -180 || numericLongitude > 180
    )) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Latitude atau longitude tidak valid." } }, { status: 400 });
    }

    const input = {
      permissionState: permissionState as "GRANTED" | "DENIED",
      latitude: permissionState === "GRANTED" ? numericLatitude : undefined,
      longitude: permissionState === "GRANTED" ? numericLongitude : undefined,
    };

    await reportGps(session.account.id, input);

    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Error) {
      const message = error.message;
      if (message === "FORBIDDEN" || message === "MUST_CHANGE_PASSWORD") {
        return Response.json({ error: { code: message, message: "Akun tidak memiliki izin untuk mengirim lokasi GPS." } }, { status: 403 });
      }
      if (message === "UNAUTHENTICATED") {
        return Response.json({ error: { code: message, message: "Sesi login berakhir. Silakan login kembali." } }, { status: 401 });
      }
      if (message.startsWith("NOT_OUT:")) {
        return Response.json({ error: { code: ERROR_CODES.NOT_OUT, message: message.slice(8) } }, { status: 400 });
      }
      if (message.startsWith("VALIDATION_FAILED:")) {
        return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: message.slice(18) } }, { status: 400 });
      }
    }
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}