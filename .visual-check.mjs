import { chromium } from "@playwright/test";
import fs from "fs";

const BASE = "http://localhost:3000";
const OUT = "/tmp/kilo/shots";
fs.mkdirSync(OUT, { recursive: true });

const viewports = [
  { width: 375, height: 812, name: "375" },
  { width: 768, height: 1024, name: "768" },
  { width: 1280, height: 800, name: "1280" },
];

const consoleIssues = [];

async function login(context, username) {
  const page = await context.newPage();
  await page.goto(`${BASE}/login`);
  await page.fill('input[id="username"]', username);
  await page.fill('input[id="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 20000 }).catch(() => {});
  await page.close();
}

async function capture(context, path, name) {
  for (const vp of viewports) {
    const page = await context.newPage();
    await page.setViewportSize({ width: vp.width, height: vp.height });
    page.on("console", (m) => {
      if (m.type() === "error") consoleIssues.push(`[${name}@${vp.name}] console.error: ${m.text()}`);
    });
    page.on("pageerror", (e) => consoleIssues.push(`[${name}@${vp.name}] pageerror: ${e.message}`));
    try {
      await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 30000 });
    } catch (e) {
      consoleIssues.push(`[${name}@${vp.name}] goto failed: ${e.message}`);
    }
    await page.waitForTimeout(600);
    const file = `${OUT}/${name}-${vp.name}.png`;
    await page.screenshot({ path: file, fullPage: true });
    await page.close();
  }
}

const browser = await chromium.launch();

const adminCtx = await browser.newContext();
await login(adminCtx, "superadmin");
const adminPages = [
  ["/komando", "komando"],
  ["/gps", "gps"],
  ["/personel", "personel"],
  ["/riwayat", "riwayat"],
  ["/pengelolaan/gate", "gate"],
  ["/pengelolaan/akun", "akun"],
  ["/pengelolaan/audit", "audit"],
  ["/pengelolaan/pendaftaran", "pendaftaran"],
  ["/pengelolaan/gate/baru", "gate-baru"],
  ["/personel/baru", "personel-baru"],
  ["/personel/impor", "personel-impor"],
  ["/laporan", "laporan"],
  ["/pengaturan", "pengaturan"],
  ["/keluarga/verifikasi", "verifikasi"],
];
for (const [p, n] of adminPages) await capture(adminCtx, p, n);
await adminCtx.close();

const personelCtx = await browser.newContext();
await login(personelCtx, "personel1");
for (const [p, n] of [["/beranda", "beranda"], ["/keluar-masuk/scan", "scan"], ["/keluar-masuk/riwayat", "riwayat-pribadi"]]) {
  await capture(personelCtx, p, n);
}
await personelCtx.close();

const persitCtx = await browser.newContext();
await login(persitCtx, "persit1");
await capture(persitCtx, "/keluarga", "keluarga");
await persitCtx.close();

const publicCtx = await browser.newContext();
for (const [p, n] of [["/login", "login"], ["/registrasi-persit", "registrasi-persit"], ["/setup", "setup"]]) {
  await capture(publicCtx, p, n);
}
await publicCtx.close();

await browser.close();

console.log("=== CONSOLE/PAGE ISSUES ===");
console.log(consoleIssues.length ? consoleIssues.join("\n") : "none");
console.log("=== SHOTS ===");
console.log(fs.readdirSync(OUT).sort().join("\n"));