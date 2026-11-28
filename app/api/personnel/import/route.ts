import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { createPersonnelFromCsv } from "@/server/domain/personnel";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { type PersonnelInput } from "@/server/domain/personnel";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "personnel:create");

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "File tidak ditemukan" } }, { status: 400 });
    }

    const text = await file.text();
    const lines = text.trim().split("\n");

    if (lines.length < 2) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: "File CSV kosong atau hanya header" } }, { status: 400 });
    }

    if (lines.length > 501) {
      return Response.json({ error: { code: ERROR_CODES.IMPORT_TOO_LARGE, message: getErrorMessage(ERROR_CODES.IMPORT_TOO_LARGE) } }, { status: 400 });
    }

    const header = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/\s+/g, ""));
    const requiredColumns = ["nrp", "nama", "pangkat", "jabatan", "username", "password"];

    for (const col of requiredColumns) {
      if (!header.includes(col)) {
        return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: `Kolom wajib '${col}' tidak ditemukan` } }, { status: 400 });
      }
    }

    const rows: PersonnelInput[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",");
      if (values.length !== header.length) continue;

      const row: Record<string, string> = {};
      header.forEach((h, idx) => {
        row[h] = values[idx]?.trim() || "";
      });

      rows.push({
        nrp: row.nrp,
        nama: row.nama,
        pangkat: row.pangkat,
        jabatan: row.jabatan,
        username: row.username,
        password: row.password,
      });
    }

    const result = await createPersonnelFromCsv(session.account, rows);

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}