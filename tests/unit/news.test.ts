import { describe, it, expect } from "vitest";
import { newsSchema, isAdminRole } from "@/server/domain/news";

describe("newsSchema", () => {
  it("accepts valid news input", () => {
    const valid = {
      title: "Pengumuman Libur",
      excerpt: "Libur panjang mendekat",
      content: "Isi konten berita yang cukup panjang.",
      audience: "SEMUA",
      expiresAt: "",
    };
    expect(newsSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects short title", () => {
    const result = newsSchema.safeParse({ title: "ab", content: "isi konten" });
    expect(result.success).toBe(false);
  });

  it("rejects empty content", () => {
    const result = newsSchema.safeParse({ title: "Judul", content: "" });
    expect(result.success).toBe(false);
  });

  it("accepts all audience values", () => {
    for (const audience of ["SEMUA", "PRAJURIT", "ADMIN"]) {
      const result = newsSchema.safeParse({
        title: "Judul",
        content: "Isi konten berita.",
        audience,
      });
      expect(result.success).toBe(true);
    }
  });

  it("defaults audience to SEMUA", () => {
    const result = newsSchema.safeParse({ title: "Judul", content: "Isi konten berita." });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.audience).toBe("SEMUA");
  });

  it("rejects overly long content", () => {
    const result = newsSchema.safeParse({
      title: "Judul",
      content: "x".repeat(5001),
    });
    expect(result.success).toBe(false);
  });
});

describe("isAdminRole", () => {
  it("returns true for admin roles", () => {
    expect(isAdminRole("SUPER_ADMIN")).toBe(true);
    expect(isAdminRole("KOMANDAN")).toBe(true);
  });

  it("returns false for soldier/family roles", () => {
    expect(isAdminRole("PERSONEL")).toBe(false);
    expect(isAdminRole("PERSIT")).toBe(false);
  });

  it("returns false when role is missing", () => {
    expect(isAdminRole(undefined)).toBe(false);
  });
});
