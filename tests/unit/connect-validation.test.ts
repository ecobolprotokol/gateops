import { describe, expect, it } from "vitest";
import { newsSchema } from "../../modules/connect/validation";

describe("Connect news validation", () => {
  const valid = { title: "Pengumuman", content: "Informasi administrasi" };

  it("normalizes whitespace and preserves the default audience", () => {
    expect(newsSchema.parse({ title: "  Pengumuman  ", content: "  Informasi  " }))
      .toMatchObject({ title: "Pengumuman", content: "Informasi", audience: "SEMUA" });
  });

  it("rejects empty content and short titles", () => {
    expect(newsSchema.safeParse({ ...valid, content: " " }).success).toBe(false);
    expect(newsSchema.safeParse({ ...valid, title: "AB" }).success).toBe(false);
  });

  it("rejects invalid dates and categories", () => {
    expect(newsSchema.safeParse({ ...valid, expiresAt: "invalid" }).success).toBe(false);
    expect(newsSchema.safeParse({ ...valid, category: "invalid" }).success).toBe(false);
  });

  it("supports partial updates without requiring a title", () => {
    expect(newsSchema.partial().parse({ isPinned: true })).toEqual({ isPinned: true });
  });
});
