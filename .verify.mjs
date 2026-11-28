import { chromium } from "@playwright/test";

const BASE = "http://localhost:3100";
const widths = [375, 768, 1280];
const results = [];
const problems = [];

async function login(context, username) {
  const page = await context.newPage();
  await page.goto(`${BASE}/login`);
  await page.fill('input[id="username"]', username);
  await page.fill('input[id="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 20000 }).catch(() => {});
  await page.close();
}

async function checkLayout(page, label) {
  const vw = await page.evaluate(() => window.innerWidth);
  const docOverflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }));
  const overflow = docOverflow.scrollW - docOverflow.clientW;
  if (overflow > 1) problems.push(`${label}@${vw}: horizontal document overflow ${overflow}px`);

  // find elements extending beyond viewport, ignoring those inside overflow-x scrollers
  const offenders = await page.evaluate(() => {
    const vw = window.innerWidth;
    const bad = [];
    for (const el of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(el);
      if (cs.position === "fixed") continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > vw + 1) {
        // ignore if an ancestor scrolls horizontally
        let p = el.parentElement, scrollable = false;
        while (p) {
          const pcs = getComputedStyle(p);
          if (/(auto|scroll)/.test(pcs.overflowX)) { scrollable = true; break; }
          p = p.parentElement;
        }
        if (!scrollable) bad.push(`${el.tagName}.${(el.className||"").toString().slice(0,40)} right=${Math.round(r.right)}`);
      }
    }
    return bad.slice(0, 5);
  });
  if (offenders.length) problems.push(`${label}@${vw}: elements beyond viewport: ${offenders.join(" | ")}`);
}

async function sidebarMetrics(page) {
  return await page.evaluate(() => {
    const aside = document.querySelector("aside");
    const header = document.querySelector("header");
    const vis = (el) => el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0;
    return {
      asideVisible: vis(aside),
      asideWidth: aside ? Math.round(aside.getBoundingClientRect().width) : 0,
      headerVisible: vis(header),
    };
  });
}

const browser = await chromium.launch();

// ---- Admin (superadmin) ----
const admin = await browser.newContext();
await login(admin, "superadmin");
const adminPages = [
  "/komando", "/gps", "/personel", "/riwayat", "/pengelolaan/gate",
  "/pengelolaan/akun", "/pengelolaan/audit", "/pengelolaan/gate/baru",
  "/personel/baru", "/personel/impor", "/laporan", "/pengaturan",
];
for (const path of adminPages) {
  for (const w of widths) {
    const page = await admin.newPage();
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(400);
    const label = `admin ${path}`;
    await checkLayout(page, label);
    const m = await sidebarMetrics(page);
    if (w === 375) {
      if (m.asideVisible) problems.push(`admin ${path}@375: sidebar should be hidden on mobile`);
      if (!m.headerVisible) problems.push(`admin ${path}@375: mobile topbar should be visible`);
    } else if (w === 768) {
      if (!m.asideVisible) problems.push(`admin ${path}@768: sidebar rail should be visible`);
      else if (m.asideWidth < 68 || m.asideWidth > 76) problems.push(`admin ${path}@768: rail width ${m.asideWidth} not ~72`);
    } else {
      if (!m.asideVisible) problems.push(`admin ${path}@1280: sidebar should be visible`);
      else if (m.asideWidth < 256 || m.asideWidth > 264) problems.push(`admin ${path}@1280: sidebar width ${m.asideWidth} not ~260`);
    }
    results.push(`${label}@${w}: aside=${m.asideVisible}/${m.asideWidth}px header=${m.headerVisible}`);
    await page.close();
  }
}
await admin.close();

// ---- Komando specific: stat number color + heading ----
{
  const ctx = await browser.newContext();
  await login(ctx, "superadmin");
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/komando`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const stat = await page.evaluate(() => {
    const labels = ["Total Personel", "DI DALAM", "DI LUAR", "Menunggu Persetujuan"];
    const out = [];
    for (const lb of labels) {
      const h = [...document.querySelectorAll("h1,h2,h3")].find((e) => e.textContent.trim() === lb);
      if (!h) { out.push(`${lb}: MISSING heading`); continue; }
      const num = h.parentElement.querySelector("p");
      out.push(`${lb}: headingTag=${h.tagName} numColor=${num ? getComputedStyle(num).color : "?"}`);
    }
    return out;
  });
  results.push("KOMANDO stats: " + stat.join(" ; "));
  const btn = await page.evaluate(() => {
    const b = document.querySelector("button, a[role=button]");
    return b ? getComputedStyle(b).transitionDuration : "none";
  });
  results.push(`KOMANDO button transitionDuration=${btn}`);
  await ctx.close();
}

// ---- Personel ----
const personel = await browser.newContext();
await login(personel, "personel1");
for (const path of ["/beranda", "/keluar-masuk/scan", "/keluar-masuk/riwayat"]) {
  for (const w of widths) {
    const page = await personel.newPage();
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(400);
    await checkLayout(page, `personel ${path}`);
    // bottom nav visible on mobile for personel
    if (w === 375) {
      const bottom = await page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Navigasi mobile"]');
        return nav ? getComputedStyle(nav).display !== "none" : false;
      });
      if (!bottom) problems.push(`personel ${path}@375: bottom nav should be visible`);
    }
    await page.close();
  }
}
await personel.close();

// ---- Persit ----
const persit = await browser.newContext();
await login(persit, "persit1");
for (const w of widths) {
  const page = await persit.newPage();
  await page.setViewportSize({ width: w, height: 900 });
  await page.goto(`${BASE}/keluarga`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(300);
  await checkLayout(page, "persit /keluarga");
  await page.close();
}
await persit.close();

// ---- Public ----
const pub = await browser.newContext();
for (const path of ["/login", "/registrasi-persit", "/setup"]) {
  for (const w of widths) {
    const page = await pub.newPage();
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(300);
    await checkLayout(page, `public ${path}`);
    await page.close();
  }
}
await pub.close();

await browser.close();

console.log("=== METRICS ===");
console.log(results.join("\n"));
console.log("\n=== PROBLEMS (" + problems.length + ") ===");
console.log(problems.length ? problems.join("\n") : "none");