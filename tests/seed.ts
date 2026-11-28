import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { accounts, gates, persitLinks } from "../server/db/schema";
import { hashPassword } from "../server/auth/crypto";
import { eq } from "drizzle-orm";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://gateops:gateops@localhost:5432/gateops",
});
const db = drizzle(pool);

async function seed() {
  console.log("Seeding test database...");

  // Check if Super Admin already exists
  const existingSuperAdmin = await db.select().from(accounts).where(eq(accounts.role, "SUPER_ADMIN")).limit(1);
  
  if (existingSuperAdmin.length === 0) {
    const passwordHash = await hashPassword("password123");
    
    await db.insert(accounts).values({
      nrp: "100000",
      nama: "Super Admin",
      username: "superadmin",
      passwordHash,
      role: "SUPER_ADMIN",
      status: "AKTIF",
      approvalStatus: "DISETUJUI",
      mustChangePassword: false,
    });
    console.log("Created Super Admin: superadmin / password123");
  } else {
    console.log("Super Admin already exists");
  }

  // Create test Personel
  const personelData = [
    { nrp: "200001", nama: "Personel Satu", username: "personel1" },
    { nrp: "200002", nama: "Personel Dua", username: "personel2" },
    { nrp: "200003", nama: "Personel Tiga", username: "personel3" },
  ];

  const passwordHash = await hashPassword("password123");
  
  for (const p of personelData) {
    const existing = await db.select().from(accounts).where(eq(accounts.nrp, p.nrp)).limit(1);
    if (existing.length === 0) {
      await db.insert(accounts).values({
        nrp: p.nrp,
        nama: p.nama,
        username: p.username,
        passwordHash,
        role: "PERSONEL",
        status: "AKTIF",
        approvalStatus: "DISETUJUI",
        mustChangePassword: false,
      });
      console.log(`Created Personel: ${p.username} / password123`);
    }
  }

  // Create test Komandan
  const existingKomandan = await db.select().from(accounts).where(eq(accounts.nrp, "300001")).limit(1);
  if (existingKomandan.length === 0) {
    await db.insert(accounts).values({
      nrp: "300001",
      nama: "Komandan Utama",
      username: "komandan",
      passwordHash,
      role: "KOMANDAN",
      status: "AKTIF",
      approvalStatus: "DISETUJUI",
      mustChangePassword: false,
    });
    console.log("Created Komandan: komandan / password123");
  }

  // Create test Persit
  const existingPersit = await db.select().from(accounts).where(eq(accounts.nrp, "400001")).limit(1);
  if (existingPersit.length === 0) {
    await db.insert(accounts).values({
      nrp: "400001",
      nama: "Persit Satu",
      username: "persit1",
      passwordHash,
      role: "PERSIT",
      status: "AKTIF",
      approvalStatus: "DISETUJUI",
      mustChangePassword: false,
    });
    console.log("Created Persit: persit1 / password123");
  }

  // Create gates
  const gatesData = [
    { name: "Gerbang Utama", location: "Lokasi Utama -6.2088,106.8456" },
    { name: "Gerbang Selatan", location: "Lokasi Selatan -6.2100,106.8470" },
    { name: "Gerbang Utara", location: "Lokasi Utara -6.2075,106.8440" },
  ];

  for (const g of gatesData) {
    const existing = await db.select().from(gates).where(eq(gates.name, g.name)).limit(1);
    if (existing.length === 0) {
      await db.insert(gates).values({
        ...g,
        qrTokenHash: "dummy_hash_" + g.name.replace(/\s+/g, "_"),
      });
      console.log(`Created Gate: ${g.name}`);
    }
  }

  // Create Persit links
  const personel1 = await db.select().from(accounts).where(eq(accounts.nrp, "200001")).limit(1);
  const persit1 = await db.select().from(accounts).where(eq(accounts.nrp, "400001")).limit(1);
  
  if (personel1.length > 0 && persit1.length > 0) {
    const existingLink = await db.select().from(persitLinks)
      .where(eq(persitLinks.personnelAccountId, personel1[0].id))
      .limit(1);
    
    if (existingLink.length === 0) {
      await db.insert(persitLinks).values({
        persitAccountId: persit1[0].id,
        requestedNrp: personel1[0].nrp!,
        personnelAccountId: personel1[0].id,
        status: "DISETUJUI",
      });
      console.log("Created Persit link: Personel Satu <-> Persit Satu");
    }
  }

  console.log("Seeding complete!");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});