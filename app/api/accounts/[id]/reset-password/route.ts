import { NextResponse } from "next/server";

/** Legacy password reset endpoint retired; use Super Admin Passkey recovery. */
export async function POST() {
  return NextResponse.json(
    { error: { code: "GONE", message: "Reset password telah dinonaktifkan. Gunakan pemulihan Passkey oleh Super Admin." } },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
