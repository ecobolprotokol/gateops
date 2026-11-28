import { describe, it, expect } from "vitest";
import { formatDateTime, formatDate, formatTime, formatDuration, formatNumber } from "@/lib/format";

describe("format utilities", () => {
  describe("formatDateTime", () => {
    it("formats date in Indonesian locale", () => {
      const date = new Date("2026-11-25T10:40:00Z");
      const result = formatDateTime(date);
      expect(result).toContain("November");
      expect(result).toContain("2026");
      expect(result).toContain("10:40");
    });
  });

  describe("formatDate", () => {
    it("formats date only", () => {
      const date = new Date("2026-11-25T10:40:00Z");
      const result = formatDate(date);
      expect(result).toContain("November");
      expect(result).toContain("2026");
    });
  });

  describe("formatTime", () => {
    it("formats time only", () => {
      const date = new Date("2026-11-25T10:40:00Z");
      const result = formatTime(date);
      expect(result).toMatch(/^\d{2}:\d{2}$/);
    });
  });

  describe("formatDuration", () => {
    it("formats seconds", () => {
      expect(formatDuration(30)).toBe("30 detik");
    });

    it("formats minutes", () => {
      expect(formatDuration(90)).toBe("1 menit");
      expect(formatDuration(150)).toBe("2 menit");
    });

    it("formats hours and minutes", () => {
      expect(formatDuration(3660)).toBe("1 jam 1 menit");
      expect(formatDuration(7320)).toBe("2 jam 2 menit");
    });
  });

  describe("formatNumber", () => {
    it("formats with thousand separator", () => {
      expect(formatNumber(1250)).toBe("1.250");
      expect(formatNumber(1000000)).toBe("1.000.000");
    });
  });
});