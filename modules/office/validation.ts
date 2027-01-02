import { z } from "zod";

export const officeDocumentKinds = ["SURAT_MASUK", "SURAT_KELUAR", "DOKUMEN_INTERNAL"] as const;

export const officeDocumentSchema = z.object({
  kind: z.enum(officeDocumentKinds),
  referenceNumber: z.string().trim().min(1).max(100),
  subject: z.string().trim().min(3).max(200),
  documentDate: z.string().refine(value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Tanggal dokumen tidak valid"),
  notes: z.string().trim().max(2000).optional(),
}).strict();

export type OfficeDocumentInput = z.infer<typeof officeDocumentSchema>;
