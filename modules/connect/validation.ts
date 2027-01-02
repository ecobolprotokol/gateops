import { z } from "zod";

export const newsSchema = z.object({
  title: z.string().trim().min(3, "Judul minimal 3 karakter").max(200, "Judul maksimal 200 karakter"),
  excerpt: z.string().trim().max(300, "Ringkasan maksimal 300 karakter").optional().nullable(),
  content: z.string().trim().min(1, "Konten wajib diisi").max(5000, "Konten maksimal 5000 karakter"),
  audience: z.enum(["SEMUA", "PRAJURIT", "ADMIN"]).default("SEMUA"),
  expiresAt: z.string().refine(v => v === "" || Number.isFinite(Date.parse(v)), "Tanggal kedaluwarsa tidak valid").optional().nullable(),
  isPublished: z.boolean().optional(),
  category: z.enum(["BERITA", "PENGUMUMAN"]).optional(),
  isPinned: z.boolean().optional(),
});

export type NewsInput = z.infer<typeof newsSchema>;

