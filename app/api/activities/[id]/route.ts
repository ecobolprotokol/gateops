import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getActivityById } from "@/server/domain/activity";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json(
        { error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } },
        { status: 401 }
      );
    }

    requirePermission(session.account, "activity:read:own");

    const { id } = await params;
    const activity = await getActivityById(id, session.account.id);

    if (!activity) {
      return Response.json(
        { error: { code: ERROR_CODES.NOT_FOUND, message: getErrorMessage(ERROR_CODES.NOT_FOUND) } },
        { status: 404 }
      );
    }

    return Response.json({
      activity: {
        id: activity.id,
        type: activity.status === "AKTIF" ? "KELUAR" : "KEMBALI",
        gateName: activity.exitGate.name,
        returnGateName: activity.returnGate?.name,
        occurredAt: activity.exitAt,
        returnAt: activity.returnAt,
        tujuan: activity.tujuan,
        keperluan: activity.keperluan,
        durationSeconds: activity.durationSeconds,
        status: activity.status,
        personnel: activity.personnel
          ? {
              nama: activity.personnel.nama,
              nrp: activity.personnel.nrp,
              pangkat: activity.personnel.pangkat,
              jabatan: activity.personnel.jabatan,
            }
          : null,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "UNAUTHENTICATED") {
        return Response.json(
          { error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } },
          { status: 401 }
        );
      }
      if (error.message === "FORBIDDEN") {
        return Response.json(
          { error: { code: ERROR_CODES.FORBIDDEN, message: getErrorMessage(ERROR_CODES.FORBIDDEN) } },
          { status: 403 }
        );
      }
      if (error.message === "MUST_CHANGE_PASSWORD") {
        return Response.json(
          { error: { code: ERROR_CODES.MUST_CHANGE_PASSWORD, message: getErrorMessage(ERROR_CODES.MUST_CHANGE_PASSWORD) } },
          { status: 403 }
        );
      }
    }
    return Response.json(
      { error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } },
      { status: 500 }
    );
  }
}