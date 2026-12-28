// import "server-only"; // Temporarily disabled for test compatibility

import { eq, and, desc, lt, gt, gte, inArray } from "drizzle-orm";
import { getDb, withTransaction } from "../db";
import { gpsLocations, accounts, activities, gates, type GpsLocation, type Account } from "../db/schema";

export interface GpsReportInput {
  permissionState: "GRANTED" | "DENIED";
  latitude?: number;
  longitude?: number;
}

export interface GpsStatus {
  personnelId: string;
  role: "PERSONEL" | "PERSIT";
  nama: string;
  nrp: string;
  pangkat: string;
  jabatan: string;
  status: "AKTIF" | "OFFLINE" | "TIDAK AKTIF";
  latitude: number | null;
  longitude: number | null;
  permissionState: "GRANTED" | "DENIED";
  gpsUpdatedAt: Date;
  exitGate: string;
  tujuan: string;
  keperluan: string;
  exitAt: Date;
}

export async function reportGps(personnelId: string, input: GpsReportInput): Promise<void> {
  const db = getDb();

  const activeActivity = await db.select({ id: activities.id }).from(activities).where(and(eq(activities.personnelAccountId, personnelId), eq(activities.status, "AKTIF"))).limit(1);
  if (activeActivity.length === 0) throw new Error("NOT_OUT:Personel tidak sedang DI LUAR.");

  const now = new Date();
  const updates: Partial<GpsLocation> = {
    permissionState: input.permissionState,
    gpsUpdatedAt: now,
  };

  if (input.permissionState === "GRANTED") {
    if (input.latitude === undefined || input.longitude === undefined) throw new Error("VALIDATION_FAILED:Latitude dan longitude wajib diisi saat GRANTED.");
    if (!Number.isFinite(input.latitude) || !Number.isFinite(input.longitude) ||
      input.latitude < -90 || input.latitude > 90 ||
      input.longitude < -180 || input.longitude > 180) {
      throw new Error("VALIDATION_FAILED:Koordinat tidak valid.");
    }
    updates.latitude = input.latitude.toFixed(6) as any;
    updates.longitude = input.longitude.toFixed(6) as any;
  } else {
    updates.latitude = null;
    updates.longitude = null;
  }

  await db.insert(gpsLocations).values({
    personnelAccountId: personnelId,
    permissionState: updates.permissionState!,
    gpsUpdatedAt: updates.gpsUpdatedAt!,
    latitude: updates.latitude ?? null,
    longitude: updates.longitude ?? null,
  }).onConflictDoUpdate({
    target: gpsLocations.personnelAccountId,
    set: {
      permissionState: updates.permissionState!,
      gpsUpdatedAt: updates.gpsUpdatedAt!,
      latitude: updates.latitude ?? null,
      longitude: updates.longitude ?? null,
    },
  });
}

export async function getGpsList(): Promise<GpsStatus[]> {
  const db = getDb();

  const activeActivities = await db
    .select({
      personnelAccountId: activities.personnelAccountId,
      exitGateId: activities.exitGateId,
      exitAt: activities.exitAt,
      tujuan: activities.tujuan,
      keperluan: activities.keperluan,
    })
    .from(activities)
    .where(eq(activities.status, "AKTIF"));

  if (activeActivities.length === 0) return [];

  const personnelIds = activeActivities.map(a => a.personnelAccountId);
  const personnel = await db.select({ id: accounts.id, nama: accounts.nama, nrp: accounts.nrp, pangkat: accounts.pangkat, jabatan: accounts.jabatan, role: accounts.role }).from(accounts).where(inArray(accounts.id, personnelIds));
  const personnelMap = new Map(personnel.map(p => [p.id, p]));

  const gpsData = await db.select().from(gpsLocations).where(inArray(gpsLocations.personnelAccountId, personnelIds));
  const gpsMap = new Map(gpsData.map(g => [g.personnelAccountId, g]));

  const gateNames = await db.select({ id: gates.id, name: gates.name }).from(gates).where(inArray(gates.id, activeActivities.map(a => a.exitGateId)));
  const gateMap = new Map(gateNames.map(g => [g.id, g.name]));

  const now = new Date();
  const THREE_MINUTES_MS = 3 * 60 * 1000;

  return activeActivities.map(activity => {
    const p = personnelMap.get(activity.personnelAccountId)!;
    const gps = gpsMap.get(activity.personnelAccountId);
    const gateName = gateMap.get(activity.exitGateId) ?? "";

    let status: "AKTIF" | "OFFLINE" | "TIDAK AKTIF" = "TIDAK AKTIF";
    let latitude: number | null = null;
    let longitude: number | null = null;
    let permissionState: "GRANTED" | "DENIED" = "DENIED";
    let gpsUpdatedAt = now;

    if (gps) {
      latitude = gps.latitude !== null ? Number(gps.latitude) : null;
      longitude = gps.longitude !== null ? Number(gps.longitude) : null;
      permissionState = gps.permissionState;
      gpsUpdatedAt = gps.gpsUpdatedAt;

      if (latitude === null || longitude === null) {
        status = "TIDAK AKTIF";
      } else if (permissionState === "DENIED") {
        status = "OFFLINE";
      } else {
        const diffMs = now.getTime() - gpsUpdatedAt.getTime();
        status = diffMs <= THREE_MINUTES_MS ? "AKTIF" : "OFFLINE";
      }
    }

    return {
      personnelId: activity.personnelAccountId,
      role: p.role as "PERSONEL" | "PERSIT",
      nama: p.nama,
      nrp: p.nrp ?? "",
      pangkat: p.pangkat ?? "",
      jabatan: p.jabatan ?? "",
      status,
      latitude,
      longitude,
      permissionState,
      gpsUpdatedAt,
      exitGate: gateName,
      tujuan: activity.tujuan,
      keperluan: activity.keperluan,
      exitAt: activity.exitAt,
    };
  });
}

export async function getGpsForPersonnel(personnelId: string): Promise<GpsStatus | null> {
  const db = getDb();

  const activeActivity = await db.select().from(activities).where(and(eq(activities.personnelAccountId, personnelId), eq(activities.status, "AKTIF"))).limit(1);
  if (activeActivity.length === 0) return null;

  const activity = activeActivity[0];
  const personnel = await db.select({ id: accounts.id, nama: accounts.nama, nrp: accounts.nrp, pangkat: accounts.pangkat, jabatan: accounts.jabatan, role: accounts.role }).from(accounts).where(eq(accounts.id, personnelId)).limit(1);
  if (personnel.length === 0) return null;

  const p = personnel[0];
  const gps = await db.select().from(gpsLocations).where(eq(gpsLocations.personnelAccountId, personnelId)).limit(1);
  const gate = await db.select({ name: gates.name }).from(gates).where(eq(gates.id, activity.exitGateId)).limit(1);

  const now = new Date();
  const THREE_MINUTES_MS = 3 * 60 * 1000;

  let status: "AKTIF" | "OFFLINE" | "TIDAK AKTIF" = "TIDAK AKTIF";
  let latitude: number | null = null;
  let longitude: number | null = null;
  let permissionState: "GRANTED" | "DENIED" = "DENIED";
  let gpsUpdatedAt = now;

  if (gps.length > 0) {
    const g = gps[0];
    latitude = g.latitude !== null ? Number(g.latitude) : null;
    longitude = g.longitude !== null ? Number(g.longitude) : null;
    permissionState = g.permissionState;
    gpsUpdatedAt = g.gpsUpdatedAt;

    if (latitude === null || longitude === null) {
      status = "TIDAK AKTIF";
    } else if (permissionState === "DENIED") {
      status = "OFFLINE";
    } else {
      const diffMs = now.getTime() - gpsUpdatedAt.getTime();
      status = diffMs <= THREE_MINUTES_MS ? "AKTIF" : "OFFLINE";
    }
  }

  return {
    personnelId,
    role: p.role as "PERSONEL" | "PERSIT",
    nama: p.nama,
    nrp: p.nrp ?? "",
    pangkat: p.pangkat ?? "",
    jabatan: p.jabatan ?? "",
    status,
    latitude,
    longitude,
    permissionState,
    gpsUpdatedAt,
    exitGate: gate[0]?.name ?? "",
    tujuan: activity.tujuan,
    keperluan: activity.keperluan,
    exitAt: activity.exitAt,
  };
}

export async function deleteGpsOnReturn(personnelId: string): Promise<void> {
  await getDb().delete(gpsLocations).where(eq(gpsLocations.personnelAccountId, personnelId));
}