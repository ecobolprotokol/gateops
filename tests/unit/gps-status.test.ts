import { describe, it, expect } from "vitest";
import { getGpsStatus } from "@/lib/format";

describe("GPS status", () => {
  const now = new Date();

  it("returns TIDAK_AKTIF for null gps", () => {
    expect(getGpsStatus(null)).toBe("TIDAK AKTIF");
  });

  it("returns TIDAK_AKTIF for null coordinates", () => {
    expect(getGpsStatus({ latitude: null, longitude: null, permissionState: "GRANTED", gpsUpdatedAt: now })).toBe("TIDAK AKTIF");
  });

  it("returns TIDAK_AKTIF for one null coordinate", () => {
    expect(getGpsStatus({ latitude: -6.123, longitude: null, permissionState: "GRANTED", gpsUpdatedAt: now })).toBe("TIDAK AKTIF");
    expect(getGpsStatus({ latitude: null, longitude: 106.123, permissionState: "GRANTED", gpsUpdatedAt: now })).toBe("TIDAK AKTIF");
  });

  it("returns OFFLINE for DENIED permission", () => {
    expect(getGpsStatus({ latitude: -6.123, longitude: 106.123, permissionState: "DENIED", gpsUpdatedAt: now })).toBe("OFFLINE");
  });

  it("returns AKTIF for recent GRANTED", () => {
    const recent = new Date(now.getTime() - 60 * 1000); // 1 minute ago
    expect(getGpsStatus({ latitude: -6.123, longitude: 106.123, permissionState: "GRANTED", gpsUpdatedAt: recent })).toBe("AKTIF");
  });

  it("returns AKTIF for exactly 3 minutes", () => {
    const threeMinutes = new Date(now.getTime() - 2 * 60 * 1000 - 30 * 1000); // 2.5 minutes ago
    expect(getGpsStatus({ latitude: -6.123, longitude: 106.123, permissionState: "GRANTED", gpsUpdatedAt: threeMinutes })).toBe("AKTIF");
  });

  it("returns OFFLINE for more than 3 minutes", () => {
    const fourMinutes = new Date(now.getTime() - 4 * 60 * 1000);
    expect(getGpsStatus({ latitude: -6.123, longitude: 106.123, permissionState: "GRANTED", gpsUpdatedAt: fourMinutes })).toBe("OFFLINE");
  });
});