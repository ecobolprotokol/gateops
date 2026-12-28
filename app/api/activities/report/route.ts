import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getActivityList, getDashboardStats } from "@/server/domain/activity";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { z } from "zod";

const querySchema = z.object({
  dateFrom: z.string().min(1),
  dateTo: z.string().min(1),
  name: z.string().max(100).optional(),
  nrp: z.string().max(12).optional(),
  gateId: z.string().uuid().optional(),
  tujuan: z.string().max(150).optional(),
  status: z.enum(["ALL", "AKTIF", "SELESAI"]).default("ALL"),
});

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "report:read");

    const params = new URL(request.url).searchParams;
    const parsed = querySchema.safeParse({
      dateFrom: params.get("dateFrom") ?? undefined,
      dateTo: params.get("dateTo") ?? undefined,
      name: params.get("name") ?? undefined,
      nrp: params.get("nrp") ?? undefined,
      gateId: params.get("gateId") ?? undefined,
      tujuan: params.get("tujuan") ?? undefined,
      status: params.get("status") ?? "ALL",
    });

    if (!parsed.success) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    }

    const { dateFrom, dateTo, ...filters } = parsed.data;
    const fromDate = new Date(dateFrom);
    const toDate = new Date(dateTo);
    const fromTime = fromDate.getTime();
    const toTime = toDate.getTime();

    if (!Number.isFinite(fromTime) || !Number.isFinite(toTime) || fromTime > toTime) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "Rentang tanggal tidak valid." } }, { status: 400 });
    }

    const diffDays = Math.ceil((toTime - fromTime) / (1000 * 60 * 60 * 24));
    if (diffDays > 31) {
      return Response.json({ error: { code: ERROR_CODES.REPORT_TOO_LARGE, message: "Periode maksimal 31 hari" } }, { status: 400 });
    }

    const result = await getActivityList({
      dateFrom: fromDate,
      dateTo: toDate,
      name: filters.name || undefined,
      nrp: filters.nrp || undefined,
      gateId: filters.gateId || undefined,
      tujuan: filters.tujuan || undefined,
      status: filters.status,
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
  } catch {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}
