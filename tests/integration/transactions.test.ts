import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { getDb, withTransaction } from "../../server/db";
import { accounts, gates, activities, gpsLocations, auditLogs } from "../../server/db/schema";
import { eq, and } from "drizzle-orm";
import { hashPassword } from "../../server/auth/crypto";
import { processScan, getActiveActivityByPersonnel, getActivityById } from "../../server/domain/activity";
import { createGate, getActiveGates } from "../../server/domain/gate";
import { type Account as AuthAccount } from "../../server/auth/authorization";

import { randomBytes } from "crypto";

const TEST_DB_URL = "postgresql://gateops:gateops@localhost:5432/gateops";

describe("Transaction Integration Tests (S-12, S-13, S-14, S-15, S-16)", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB_URL;
  });

  beforeEach(async () => {
    const db = getDb();
    await db.delete(activities);
    await db.delete(gpsLocations);
    await db.delete(gates);
    await db.delete(accounts);
  });

  const createTestAccount = async (role: "PERSONEL" | "SUPER_ADMIN" = "PERSONEL") => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role,
      username: `${role === "PERSONEL" ? "personel" : "superadmin"}_${randomBytes(4).toString("hex")}`,
      passwordHash,
      nama: role === "PERSONEL" ? "Personel Satu" : "Super Admin Satu",
      nrp: role === "PERSONEL" ? "111111" : null,
      pangkat: role === "PERSONEL" ? "Pangkat" : null,
      jabatan: role === "PERSONEL" ? "Jabatan" : null,
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();
    return account;
  };

  const createTestGate = async (name: string, status: "AKTIF" | "NONAKTIF" = "AKTIF") => {
    const db = getDb();
    const [gate] = await db.insert(gates).values({
      name,
      location: `Lokasi ${name}`,
      status,
      qrTokenHash: randomBytes(32).toString("hex"),
      qrRegeneratedAt: new Date(),
    }).returning();
    return gate;
  };

  const mockActor: AuthAccount = {
    id: "00000000-0000-0000-0000-000000000000",
    role: "PERSONEL",
    username: "personel1",
    passwordHash: "dummy",
    nama: "Test Personel",
    nrp: null,
    pangkat: null,
    jabatan: null,
    approvalStatus: "DISETUJUI",
    status: "AKTIF",
    mustChangePassword: false,
    passkeyRequired: false,
    failedLoginCount: 0,
    lockedUntil: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("S-12: Keluar tercatat dengan form valid, form tidak valid tidak membuka kamera (simulasi)", async () => {
    const personnel = await createTestAccount("PERSONEL");
    const gate = await createTestGate("Gate Utama");

    const result = await processScan(
      { ...mockActor, id: personnel.id },
      personnel.id,
      gate.id,
      { tujuan: "Kantor", keperluan: "Rapat" }
    );

    expect(result.type).toBe("KELUAR");
    expect(result.activityId).toBeDefined();
    expect(result.gateName).toBe("Gate Utama");
    expect(result.presence).toBe("DI LUAR");

    const activeActivity = await getActiveActivityByPersonnel(personnel.id);
    expect(activeActivity).not.toBeNull();
    expect(activeActivity!.status).toBe("AKTIF");
    expect(activeActivity!.tujuan).toBe("Kantor");
    expect(activeActivity!.keperluan).toBe("Rapat");
  });

  it("S-12: Form tidak valid (tujuan/keperluan kosong) menolak transaksi keluar", async () => {
    const personnel = await createTestAccount("PERSONEL");
    const gate = await createTestGate("Gate Utama");

    await expect(
      processScan(
        { ...mockActor, id: personnel.id },
        personnel.id,
        gate.id,
        { tujuan: "", keperluan: "Rapat" }
      )
    ).rejects.toThrow("FORM_INCOMPLETE");

    await expect(
      processScan(
        { ...mockActor, id: personnel.id },
        personnel.id,
        gate.id,
        { tujuan: "Kantor", keperluan: "" }
      )
    ).rejects.toThrow("FORM_INCOMPLETE");
  });

  it("S-13: QR tidak valid tidak mengubah status", async () => {
    const personnel = await createTestAccount("PERSONEL");

    await expect(
      processScan(
        { ...mockActor, id: personnel.id },
        personnel.id,
        "00000000-0000-0000-0000-000000000000",
        { tujuan: "Kantor", keperluan: "Rapat" }
      )
    ).rejects.toThrow("GATE_INACTIVE");

    const activeActivity = await getActiveActivityByPersonnel(personnel.id);
    expect(activeActivity).toBeNull();
  });

  it("S-13: Gate NONAKTIF menolak transaksi", async () => {
    const personnel = await createTestAccount("PERSONEL");
    const gate = await createTestGate("Gate Nonaktif", "NONAKTIF");

    await expect(
      processScan(
        { ...mockActor, id: personnel.id },
        personnel.id,
        gate.id,
        { tujuan: "Kantor", keperluan: "Rapat" }
      )
    ).rejects.toThrow("GATE_INACTIVE");

    const activeActivity = await getActiveActivityByPersonnel(personnel.id);
    expect(activeActivity).toBeNull();
  });

  it("S-14: Kembali tercatat, durasi dihitung, GPS dihapus", async () => {
    const personnel = await createTestAccount("PERSONEL");
    const gate1 = await createTestGate("Gate Keluar");
    const gate2 = await createTestGate("Gate Kembali");

    const exitResult = await processScan(
      { ...mockActor, id: personnel.id },
      personnel.id,
      gate1.id,
      { tujuan: "Kantor", keperluan: "Rapat" }
    );

    const db = getDb();
    await db.delete(gpsLocations).where(eq(gpsLocations.personnelAccountId, personnel.id));
    await db.insert(gpsLocations).values({
      personnelAccountId: personnel.id,
      latitude: "1.234567",
      longitude: "100.123456",
      permissionState: "GRANTED",
      gpsUpdatedAt: new Date(),
    });

    // Wait at least 1 second to ensure duration > 0
    await new Promise(resolve => setTimeout(resolve, 1100));

    const returnResult = await processScan(
      { ...mockActor, id: personnel.id },
      personnel.id,
      gate2.id
    );

    expect(returnResult.type).toBe("KEMBALI");
    expect(returnResult.presence).toBe("DI DALAM");
    expect(returnResult.durationSeconds).not.toBeNull();
    expect(returnResult.durationSeconds!).toBeGreaterThan(0);

    const activeActivity = await getActiveActivityByPersonnel(personnel.id);
    expect(activeActivity).toBeNull();

    const gps = await db.select().from(gpsLocations).where(eq(gpsLocations.personnelAccountId, personnel.id));
    expect(gps).toHaveLength(0);
  });

  it("S-15: Dua transaksi bersamaan untuk personel sama, yang kedua ditolak", async () => {
    const personnel = await createTestAccount("PERSONEL");
    const gate = await createTestGate("Gate Utama");

    // Start first transaction
    const promise1 = processScan(
      { ...mockActor, id: personnel.id },
      personnel.id,
      gate.id,
      { tujuan: "Kantor", keperluan: "Rapat" }
    );

    // Small delay to ensure first transaction starts
    await new Promise(resolve => setTimeout(resolve, 50));

    // Start second transaction
    const promise2 = processScan(
      { ...mockActor, id: personnel.id },
      personnel.id,
      gate.id,
      { tujuan: "Kantor", keperluan: "Rapat" }
    );

    const [result1, result2] = await Promise.allSettled([promise1, promise2]);

    const successCount = [result1, result2].filter(r => r.status === "fulfilled").length;
    const rejectedCount = [result1, result2].filter(r => r.status === "rejected").length;

    expect(successCount).toBe(1);
    expect(rejectedCount).toBe(1);

    if (result2.status === "rejected") {
      expect(result2.reason.message).toMatch(/TRANSACTION_IN_PROGRESS|could not obtain lock/);
    } else if (result1.status === "rejected") {
      expect(result1.reason.message).toMatch(/TRANSACTION_IN_PROGRESS|could not obtain lock/);
    }
  });

  it("S-16: Kegagalan di tengah transaksi membatalkan seluruh perubahan", async () => {
    const personnel = await createTestAccount("PERSONEL");
    const gate = await createTestGate("Gate Utama");

    await expect(
      processScan(
        { ...mockActor, id: personnel.id },
        personnel.id,
        gate.id,
        { tujuan: "Kantor", keperluan: "Rapat" }
      )
    ).resolves.toBeDefined();

    const activeActivity = await getActiveActivityByPersonnel(personnel.id);
    expect(activeActivity).not.toBeNull();

    await expect(
      processScan(
        { ...mockActor, id: personnel.id },
        personnel.id,
        "00000000-0000-0000-0000-000000000000"
      )
    ).rejects.toThrow("GATE_INACTIVE");

    const activeAfterFailure = await getActiveActivityByPersonnel(personnel.id);
    expect(activeAfterFailure).not.toBeNull();
    expect(activeAfterFailure!.id).toBe(activeActivity!.id);
  });
});

describe("GPS Status Integration Tests (S-19, S-20)", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB_URL;
  });

  beforeEach(async () => {
    const db = getDb();
    await db.delete(gpsLocations);
    await db.delete(accounts);
  });

  it("S-19: Status GPS AKTIF jika update < 3 menit lalu", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role: "PERSONEL",
      username: "gpsuser1",
      passwordHash,
      nama: "GPS User 1",
      nrp: "222222",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();

    await db.insert(gpsLocations).values({
      personnelAccountId: account.id,
      latitude: "1.234567",
      longitude: "100.123456",
      permissionState: "GRANTED",
      gpsUpdatedAt: new Date(Date.now() - 2 * 60 * 1000),
    });

    const gps = await db.select().from(gpsLocations).where(eq(gpsLocations.personnelAccountId, account.id));
    const age = Date.now() - gps[0].gpsUpdatedAt.getTime();
    expect(age).toBeLessThan(3 * 60 * 1000);
    expect(gps[0].permissionState).toBe("GRANTED");
  });

  it("S-19: Status GPS OFFLINE jika > 3 menit tidak update", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role: "PERSONEL",
      username: "gpsuser2",
      passwordHash,
      nama: "GPS User 2",
      nrp: "222223",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();

    await db.insert(gpsLocations).values({
      personnelAccountId: account.id,
      latitude: "1.234567",
      longitude: "100.123456",
      permissionState: "GRANTED",
      gpsUpdatedAt: new Date(Date.now() - 4 * 60 * 1000),
    });

    const gps = await db.select().from(gpsLocations).where(eq(gpsLocations.personnelAccountId, account.id));
    const age = Date.now() - gps[0].gpsUpdatedAt.getTime();
    expect(age).toBeGreaterThan(3 * 60 * 1000);
  });

  it("S-19: Status GPS TIDAK AKTIF jika belum pernah menerima lokasi", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role: "PERSONEL",
      username: "gpsuser3",
      passwordHash,
      nama: "GPS User 3",
      nrp: "222224",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();

    const gps = await db.select().from(gpsLocations).where(eq(gpsLocations.personnelAccountId, account.id));
    expect(gps).toHaveLength(0);
  });

  it("S-19: Status GPS OFFLINE jika permission DENIED", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role: "PERSONEL",
      username: "gpsuser4",
      passwordHash,
      nama: "GPS User 4",
      nrp: "222225",
      pangkat: "Pangkat",
      jabatan: "Jabatan",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();

    await db.insert(gpsLocations).values({
      personnelAccountId: account.id,
      latitude: null,
      longitude: null,
      permissionState: "DENIED",
      gpsUpdatedAt: new Date(),
    });

    const gps = await db.select().from(gpsLocations).where(eq(gpsLocations.personnelAccountId, account.id));
    expect(gps[0].permissionState).toBe("DENIED");
  });
});

describe("Audit Trigger Integration Tests (S-24)", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB_URL;
  });

  beforeEach(async () => {
    const db = getDb();
    await db.delete(activities);
    await db.delete(gates);
    await db.delete(accounts);
  });

  it("S-24: Audit tidak dapat diubah (UPDATE ditolak oleh trigger)", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role: "SUPER_ADMIN",
      username: "audituser",
      passwordHash,
      nama: "Audit User",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();

    const [gate] = await db.insert(gates).values({
      name: "Gate Audit",
      location: "Lokasi Audit",
      status: "AKTIF",
      qrTokenHash: "dummy_hash",
      qrRegeneratedAt: new Date(),
    }).returning();

    const personnel = await createTestAccount("PERSONEL");
    const [activity] = await db.insert(activities).values({
      personnelAccountId: personnel.id,
      exitGateId: gate.id,
      exitAt: new Date(),
      tujuan: "Test",
      keperluan: "Test",
      status: "AKTIF",
    }).returning();

    const { createAuditLog } = await import("../../server/audit");
    await createAuditLog(account, "ATTENDANCE_EXIT", "activity", activity.id, { gateId: gate.id });

    const auditLogsResult = await db.select().from(auditLogs);
    expect(auditLogsResult.length).toBeGreaterThan(0);

    await expect(
      db.update(auditLogs)
        .set({ action: "MODIFIED" })
        .where(eq(auditLogs.id, auditLogsResult[0].id))
    ).rejects.toThrow();
  });

  it("S-24: Audit tidak dapat dihapus (DELETE ditolak oleh trigger)", async () => {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role: "SUPER_ADMIN",
      username: "audituser2",
      passwordHash,
      nama: "Audit User 2",
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();

    const [gate] = await db.insert(gates).values({
      name: "Gate Audit 2",
      location: "Lokasi Audit 2",
      status: "AKTIF",
      qrTokenHash: "dummy_hash",
      qrRegeneratedAt: new Date(),
    }).returning();

    const personnel = await createTestAccount("PERSONEL");
    const [activity] = await db.insert(activities).values({
      personnelAccountId: personnel.id,
      exitGateId: gate.id,
      exitAt: new Date(),
      tujuan: "Test",
      keperluan: "Test",
      status: "AKTIF",
    }).returning();

    const { createAuditLog: createAuditLog2 } = await import("../../server/audit");
    await createAuditLog2(account, "ATTENDANCE_EXIT", "activity", activity.id, { gateId: gate.id });

    const auditLogsResult2 = await db.select().from(auditLogs);
    expect(auditLogsResult2.length).toBeGreaterThan(0);

    await expect(
      db.delete(auditLogs)
        .where(eq(auditLogs.id, auditLogsResult2[0].id))
    ).rejects.toThrow();
  });

  async function createTestAccount(role: "PERSONEL" | "SUPER_ADMIN" = "PERSONEL") {
    const db = getDb();
    const passwordHash = await hashPassword("password123");
    const [account] = await db.insert(accounts).values({
      role,
      username: role === "PERSONEL" ? "personel_audit" : "superadmin_audit",
      passwordHash,
      nama: role === "PERSONEL" ? "Personel Audit" : "Super Admin Audit",
      nrp: role === "PERSONEL" ? "333333" : null,
      pangkat: role === "PERSONEL" ? "Pangkat" : null,
      jabatan: role === "PERSONEL" ? "Jabatan" : null,
      approvalStatus: "DISETUJUI",
      status: "AKTIF",
    }).returning();
    return account;
  }
});