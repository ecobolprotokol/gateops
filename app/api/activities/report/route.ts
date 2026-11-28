import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getActivityList } from "@/server/domain/activity";
import { getDashboardStats } from "@/server/domain/activity";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "report:read");

    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const name = searchParams.get("name");
    const nrp = searchParams.get("nrp");
    const gateId = searchParams.get("gateId");
    const tujuan = searchParams.get("tujuan");
    const status = searchParams.get("status") || "ALL";

    if (!dateFrom || !dateTo) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Tanggal mulai dan akhir wajib diisi" } }, { status: 400 });
    }

    const fromDate = new Date(dateFrom);
    const toDate = new Date(dateTo);
    const diffDays = Math.ceil((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays > 31) {
      return Response.json({ error: { code: ERROR_CODES.REPORT_TOO_LARGE, message: "Periode maksimal 31 hari" } }, { status: 400 });
    }

    const result = await getActivityList({
      dateFrom: fromDate,
      dateTo: toDate,
      name: name || undefined,
      nrp: nrp || undefined,
      gateId: gateId || undefined,
      tujuan: tujuan || undefined,
      status: status as "ALL" | "AKTIF" | "SELESAI",
      page: 1,
      pageSize: 5000,
    });

    if (result.data.length > 5000) {
      return Response.json({ error: { code: ERROR_CODES.REPORT_TOO_LARGE, message: getErrorMessage(ERROR_CODES.REPORT_TOO_LARGE) } }, { status: 400 });
    }

    const stats = await getDashboardStats();

    return Response.json({
      data: result.data,
      stats,
      period: { dateFrom, dateTo },
      generatedAt: new Date().toISOString(),
      generatedBy: { nama: session.account.nama, role: session.account.role },
    });
  } catch (error) {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}