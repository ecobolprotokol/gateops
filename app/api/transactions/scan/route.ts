import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { processScan } from "@/server/domain/activity";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
import { hashToken } from "@/server/auth/crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const scanSchema = z.object({ token: z.string().min(32).max(256), tujuan: z.string().trim().min(1).max(150).optional(), keperluan: z.string().trim().min(1).max(255).optional() });

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
    }

    requirePermission(session.account, "scan:create");

    const parsed = scanSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: getErrorMessage(ERROR_CODES.VALIDATION_FAILED) } }, { status: 400 });
    }
    const { token, tujuan, keperluan } = parsed.data;

    if (!token) {
      return Response.json({ error: { code: ERROR_CODES.INVALID_QR, message: getErrorMessage(ERROR_CODES.INVALID_QR) } }, { status: 400 });
    }

    const tokenHash = hashToken(token);
    const { getGateByQrTokenHash } = await import("@/server/domain/gate");
    const gate = await getGateByQrTokenHash(tokenHash);

    if (!gate) {
      return Response.json({ error: { code: ERROR_CODES.INVALID_QR, message: getErrorMessage(ERROR_CODES.INVALID_QR) } }, { status: 404 });
    }

    const exitInput = tujuan && keperluan ? { gateId: gate.id, tujuan, keperluan } : undefined;

    const result = await processScan(session.account, session.account.id, gate.id, exitInput);

    revalidatePath("/beranda");
    revalidatePath("/komando");
    revalidatePath("/personel");
    revalidatePath("/keluarga");

    return Response.json({ data: result });
  } catch (error) {
    // PostgreSQL 55P03 is raised by SELECT ... FOR UPDATE NOWAIT.
    if (typeof error === "object" && error !== null && "code" in error && error.code === "55P03") {
      return Response.json({ error: { code: ERROR_CODES.TRANSACTION_IN_PROGRESS, message: "Transaksi personel sedang diproses. Silakan coba kembali." } }, { status: 409 });
    }
    if (error instanceof Error) {
      const message = error.message;
      if (message === "UNAUTHENTICATED") {
        return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
      }
      if (message === "FORBIDDEN" || message.startsWith("FORBIDDEN:")) {
        return Response.json({ error: { code: ERROR_CODES.FORBIDDEN, message: getErrorMessage(ERROR_CODES.FORBIDDEN) } }, { status: 403 });
      }
      if (message.startsWith("CONFLICT:")) {
        return Response.json({ error: { code: ERROR_CODES.CONFLICT, message: message.slice(8) } }, { status: 409 });
      }
      if (message.startsWith("NOT_FOUND:")) {
        return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: message.slice(10) } }, { status: 404 });
      }
      if (message.startsWith("PERSIT_LINK_REQUIRED:")) {
        return Response.json({ error: { code: ERROR_CODES.FORBIDDEN, message: message.slice(21) } }, { status: 403 });
      }
      if (message.startsWith("GATE_INACTIVE:")) {
        return Response.json({ error: { code: ERROR_CODES.GATE_INACTIVE, message: message.slice(14) } }, { status: 400 });
      }
      if (message.startsWith("FORM_INCOMPLETE:")) {
        return Response.json({ error: { code: ERROR_CODES.FORM_INCOMPLETE, message: message.slice(16) } }, { status: 400 });
      }
      if (message.startsWith("TRANSACTION_IN_PROGRESS:")) {
        return Response.json({ error: { code: ERROR_CODES.TRANSACTION_IN_PROGRESS, message: message.slice(24) } }, { status: 409 });
      }
      if (message.startsWith("VALIDATION_FAILED:")) {
        return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: message.slice(18) } }, { status: 400 });
      }
    }
    return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
  }
}