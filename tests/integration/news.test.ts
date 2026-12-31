import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { getDb } from "../../server/db";
import { accounts, news, newsReads } from "../../server/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "../../server/auth/crypto";
import {
  createNews,
  updateNews,
  getNewsList,
  getNewsById,
  markNewsRead,
  getUnreadNewsCount,
  setNewsPublished,
  deleteNews,
} from "../../server/domain/news";
import { randomBytes } from "crypto";

const TEST_DB_URL = "postgresql://gateops:gateops@localhost:5432/gateops";

let nrpCounter = 0;

const uniq = (p: string) => `${p}_${randomBytes(4).toString("hex")}`;

// createNews returns { news } (consistent with createPersonnel -> { account }).
const createNewsFor = async (actor: Awaited<ReturnType<typeof createAccount>>, data: Parameters<typeof createNews>[1]) =>
  (await createNews(actor, data)).news;

async function createAccount(role: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL") {
  const db = getDb();
  nrpCounter += 1;
  const [account] = await db.insert(accounts).values({
    role,
    username: uniq(role.toLowerCase()),
    passwordHash: await hashPassword("password123"),
    nama: `Test ${role}`,
    nrp: String(200000 + nrpCounter),
    pangkat: "Pangkat",
    jabatan: "Jabatan",
    approvalStatus: "DISETUJUI",
    status: "AKTIF",
  }).returning();
  return account;
}

describe("News module integration", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = TEST_DB_URL;
  });

  beforeEach(async () => {
    const db = getDb();
    await db.delete(newsReads);
    await db.delete(news);
    await db.delete(accounts);
  });

  it("creates a published news as admin", async () => {
    const admin = await createAccount("KOMANDAN");
    const { news: created } = await createNews(admin, {
      title: "Pengumuman",
      excerpt: "Ringkas",
      content: "Isi berita yang cukup.",
      audience: "SEMUA",
    });
    expect(created.isPublished).toBe(true);
    expect(created.authorAccountId).toBe(admin.id);
    expect(created.title).toBe("Pengumuman");
  });

  it("filters audience and drafts for PERSONEL", async () => {
    const admin = await createAccount("KOMANDAN");
    const personel = await createAccount("PERSONEL");

    await createNewsFor(admin, { title: "Publik SEMUA", content: "isi", audience: "SEMUA" });
    await createNewsFor(admin, { title: "Untuk ADMIN", content: "isi", audience: "ADMIN" });
    const draft = await createNewsFor(admin, { title: "Draft PRAJURIT", content: "isi", audience: "PRAJURIT" });
    await setNewsPublished(admin, draft.id, false);

    const list = await getNewsList({ published: "published", viewerAccountId: personel.id, viewerRole: "PERSONEL" });
    const titles = list.data.map(n => n.title);
    expect(titles).toContain("Publik SEMUA");
    expect(titles).not.toContain("Untuk ADMIN");
    expect(titles).not.toContain("Draft PRAJURIT");

    const adminList = await getNewsList({ published: "published", viewerAccountId: admin.id, viewerRole: "SUPER_ADMIN" });
    expect(adminList.data.map(n => n.title)).toContain("Untuk ADMIN");
  });

  it("blocks draft and ADMIN news from PERSONEL via getNewsById", async () => {
    const admin = await createAccount("KOMANDAN");
    const personel = await createAccount("PERSONEL");

    const draft = await createNewsFor(admin, { title: "Draft", content: "isi", audience: "SEMUA" });
    await setNewsPublished(admin, draft.id, false);
    const adminOnly = await createNewsFor(admin, { title: "Admin only", content: "isi", audience: "ADMIN" });
    const publicNews = await createNewsFor(admin, { title: "Publik", content: "isi publik", audience: "SEMUA" });

    expect(await getNewsById(draft.id, personel.id, "PERSONEL")).toBeNull();
    expect(await getNewsById(adminOnly.id, personel.id, "PERSONEL")).toBeNull();

    const pub = await getNewsById(publicNews.id, personel.id, "PERSONEL");
    expect(pub).not.toBeNull();
    expect(pub?.content).toBe("isi publik");

    expect(await getNewsById(draft.id, admin.id, "KOMANDAN")).not.toBeNull();
  });

  it("tracks reads and unread count per audience", async () => {
    const admin = await createAccount("KOMANDAN");
    const personel = await createAccount("PERSONEL");

    const pub = await createNewsFor(admin, { title: "Publik", content: "isi", audience: "SEMUA" });
    await createNewsFor(admin, { title: "Admin only", content: "isi", audience: "ADMIN" });

    expect(await getUnreadNewsCount(personel.id, "ALL", "PERSONEL")).toBe(1);

    await markNewsRead(personel.id, pub.id);
    expect(await getUnreadNewsCount(personel.id, "ALL", "PERSONEL")).toBe(0);

    const list = await getNewsList({ published: "published", viewerAccountId: personel.id, viewerRole: "PERSONEL" });
    expect(list.data.find(n => n.id === pub.id)?.isRead).toBe(true);
  });

  it("deletes news and its read records", async () => {
    const admin = await createAccount("KOMANDAN");
    const personel = await createAccount("PERSONEL");

    const pub = await createNewsFor(admin, { title: "Hapus", content: "isi", audience: "SEMUA" });
    await markNewsRead(personel.id, pub.id);

    await deleteNews(admin, pub.id);

    expect(await getNewsById(pub.id, personel.id, "PERSONEL")).toBeNull();
    const remaining = await getDb().select().from(newsReads).where(eq(newsReads.newsId, pub.id));
    expect(remaining).toHaveLength(0);
  });

  it("derives excerpt from content when empty (avoids DB constraint violation)", async () => {
    const admin = await createAccount("KOMANDAN");

    const created = await createNewsFor(admin, {
      title: "Tanpa ringkas",
      content: "Ini adalah isi berita yang cukup panjang agar bisa dibuat ringkasan otomatis.",
      excerpt: "",
      audience: "SEMUA",
    });
    expect(created.excerpt).toBeTruthy();
    expect(created.excerpt!.length).toBeLessThanOrEqual(300);
    expect(created.excerpt).toContain("isi berita");

    const updated = await updateNews(admin, created.id, {
      excerpt: "",
      content: "Konten baru yang lebih panjang lagi untuk ringkasan otomatis.",
    });
    expect(updated.excerpt).toBeTruthy();
    expect(updated.excerpt).toContain("Konten baru");
  });
});
