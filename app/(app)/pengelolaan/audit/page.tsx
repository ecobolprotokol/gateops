import { getAuditLogsAction } from "@/app/actions/audit";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { QueryParamInput, QueryParamSelect } from "@/components/ui/query-filter";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { formatDateTime } from "@/lib/format";
import Link from "next/link";
import { cn } from "@/lib/utils";

const auditActionLabels: Record<string, string> = {
  PERSIT_REGISTERED: "KELUARGA TERDAFTAR",
  PERSIT_APPROVED: "PENGAITAN KELUARGA DISETUJUI",
  PERSIT_REJECTED: "PENGAITAN KELUARGA DITOLAK",
  PERSIT_ACCOUNT_DELETED: "AKUN KELUARGA DIHAPUS",
};

const formatAuditAction = (action: string) => auditActionLabels[action] ?? action.replace(/_/g, " ");

const auditActions = [
  "ACCOUNT_CREATED",
  "ACCOUNT_UPDATED",
  "ACCOUNT_STATUS_CHANGED",
  "PASSWORD_CHANGED",
  "PASSWORD_RESET",
  "PASSKEY_REVOKED",
  "PASSKEY_POLICY_CHANGED",
  "PERSONNEL_REGISTERED",
  "PERSONNEL_APPROVED",
  "PERSONNEL_REJECTED",
  "PERSONNEL_CREATED",
  "PERSONNEL_IMPORTED",
  "PERSONNEL_UPDATED",
  "PERSONNEL_DELETED",
  "REGISTRATION_LINK_UPDATED",
  "GATE_CREATED",
  "GATE_UPDATED",
  "GATE_QR_REGENERATED",
  "PERSIT_REGISTERED",
  "PERSIT_APPROVED",
  "PERSIT_REJECTED",
  "PERSIT_ACCOUNT_DELETED",
  "ATTENDANCE_EXIT",
  "ATTENDANCE_RETURN",
] as const;

interface AuditPageProps {
  searchParams: Promise<{
    dateFrom?: string;
    dateTo?: string;
    actorUsername?: string;
    action?: string;
    page?: string;
  }>;
}

export default async function AuditPage({ searchParams }: AuditPageProps) {
  const params = await searchParams;
  const dateFrom = params.dateFrom || "";
  const dateTo = params.dateTo || "";
  const actorUsername = params.actorUsername || "";
  const action = params.action || "";
  const page = parseInt(params.page || "1", 10);

  const result = await getAuditLogsAction({
    dateFrom,
    dateTo,
    actorUsername,
    action: action as any,
    page,
    pageSize: 25,
  });

  const logs = "logs" in result ? result.logs : [];
  const total = "total" in result ? result.total : 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title font-semibold tracking-tight">Audit Log</h1>
          <p className="text-text-secondary mt-1">Riwayat perubahan data dan aksi sensitif</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Filter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Tanggal Mulai</label>
              <QueryParamInput type="date" name="dateFrom" value={dateFrom} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Tanggal Akhir</label>
              <QueryParamInput type="date" name="dateTo" value={dateTo} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Username Pelaku</label>
              <QueryParamInput name="actorUsername" placeholder="Username" value={actorUsername} />
            </div>
            <div className="space-y-1.5">
              <label className="text-label-sm font-medium text-text-secondary">Aksi</label>
              <QueryParamSelect name="action" value={action} options={[{ value: "", label: "Semua Aksi" }, ...auditActions.map(a => ({ value: a, label: formatAuditAction(a) }))]} />
            </div>
            <div className="space-y-1.5 lg:col-span-4">
              <label className="text-label-sm font-medium text-text-secondary">&nbsp;</label>
              <Link href="/pengelolaan/audit"><Button variant="outline">Reset Filter</Button></Link>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Hasil ({total})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Pelaku</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Aksi</TableHead>
                  <TableHead>Objek</TableHead>
                  <TableHead>ID Objek</TableHead>
                  <TableHead>Metadata</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-text-secondary">
                      Belum ada data audit.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell className="text-label-sm whitespace-nowrap">{formatDateTime(log.occurredAt)}</TableCell>
                      <TableCell>{log.actorUsername || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={log.actorRole === "SUPER_ADMIN" ? "accent" : log.actorRole === "KOMANDAN" ? "warning" : "neutral"}>
                          {log.actorRole === "PERSIT" ? "KELUARGA" : log.actorRole}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral">{formatAuditAction(log.action)}</Badge>
                      </TableCell>
                      <TableCell>{log.objectType}</TableCell>
                      <TableCell className="font-mono text-sm">{log.objectId || "-"}</TableCell>
                      <TableCell>
                        <pre className="text-xs text-text-secondary max-w-xs overflow-auto">{JSON.stringify(log.metadata, null, 2)}</pre>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              baseUrl="/pengelolaan/audit"
              searchParams={{ dateFrom, dateTo, actorUsername, action }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}