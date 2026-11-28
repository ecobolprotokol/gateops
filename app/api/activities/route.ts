import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getActivityList, getActivityById } from "@/server/domain/activity";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json(
        { error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } },
        { status: 401 }
      );
    }

    requirePermission(session.account, "activity:read:own");

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "25");
    const dateFrom = searchParams.get("dateFrom") ? new Date(searchParams.get("dateFrom")!) : undefined;
    const dateTo = searchParams.get("dateTo") ? new Date(searchParams.get("dateTo")!) : undefined;
    const status = searchParams.get("status") as "ALL" | "AKTIF" | "SELESAI" | undefined;

    const result = await getActivityList({
      personnelId: session.account.id,
      dateFrom,
      dateTo,
      status,
      page,
      pageSize,
    });

    const data = result.data.map(activity => ({
      id: activity.id,
      type: activity.status === "AKTIF" ? "KELUAR" : "KEMBALI",
      gateName: activity.exitGate.name,
      returnGateName: activity.returnGate?.name,
      occurredAt: activity.exitAt,
      tujuan: activity.tujuan,
      keperluan: activity.keperluan,
      durationSeconds: activity.durationSeconds,
      status: activity.status,
      personnel: {
        nama: activity.personnel.nama,
        nrp: activity.personnel.nrp,
        pangkat: activity.personnel.pangkat,
        jabatan: activity.personnel.jabatan,
      },
    }));

    return Response.json({ data, total: result.total });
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