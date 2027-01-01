import { NextResponse } from "next/server";
import { getAndroidAppCertFingerprints } from "@/server/auth/passkey-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const fingerprints = getAndroidAppCertFingerprints();
  const statements = fingerprints.length
    ? [{
        relation: [
          "delegate_permission/common.handle_all_urls",
          "delegate_permission/common.get_login_creds",
        ],
        target: {
          namespace: "android_app",
          package_name: "com.gateops.mobile",
          sha256_cert_fingerprints: fingerprints,
        },
      }]
    : [];

  return NextResponse.json(statements, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}
