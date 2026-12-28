import { getSession } from "@/server/auth/session";
import { hasPermission, requirePermission } from "@/server/auth/authorization";
import { getActivityById } from "@/server/domain/activity";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { z } from "zod";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });

    const canReadAll = hasPermission(session.account, "activity:read");
    const canReadOwn = hasPermission(session.account, "activity:read:own");
    if (!canReadAll && !canReadOwn) requirePermission(session.account, "activity:read");
    requirePermission(session.account, canReadAll ? "activity:read" : "activity:read:own");

    const activity = await getActivityById(id, canReadAll ? undefined : session.account.id);
    if (!activity) return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: getErrorMessage(ERROR_CODES.NOT_FOUND) } }, { status: 404 });

    const { passwordHash: _passwordHash, failedLoginCount: _failedLoginCount, lockedUntil: _lockedUntil, ...personnel } = activity.personnel;
    return Response.json({
      activity: {
        id: activity.id,
        type: activity.status === "AKTIF" ? "KELUAR" : "KEMBALI",
        status: activity.status,
        occurredAt: activity.returnAt ?? activity.exitAt,
        durationSeconds: activity.durationSeconds,
        tujuan: activity.tujuan,
        keperluan: activity.keperluan,
        gateName: activity.exitGate.name,
        returnGateName: activity.returnGate?.name ?? null,
        personnel: { nama: personnel.nama, nrp: personnel.nrp, pangkat: personnel.pangkat, jabatan: personnel.jabatan },
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHENTICATED") return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    if (message === "FORBIDDEN" || message.startsWith("FORBIDDEN:") || message === "MUST_CHANGE_PASSWORD") return Response.json({ error: { code: message === "MUST_CHANGE_PASSWORD" ? ERROR_CODES.MUST_CHANGE_PASSWORD : ERROR_CODES.FORBIDDEN, message: getErrorMessage(message === "MUST_CHANGE_PASSWORD" ? ERROR_CODES.MUST_CHANGE_PASSWORD : ERROR_CODES.FORBIDDEN) } }, { status: 403 });
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}
