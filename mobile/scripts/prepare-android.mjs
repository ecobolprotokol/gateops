// Prepares the generated Capacitor Android project for the native GateOps code.
//
// Single source of truth shared by local builds and CI
// (.github/workflows/android-build.yml calls this same script):
//   1. Copy native/MainActivity.java and native/GpsForegroundService.java into
//      the generated android/app/src/main/java tree.
//   2. Ensure AndroidX deps (core-ktx / appcompat) exist in app/build.gradle for
//      the native code (androidx.core.app / androidx.core.content).
//   3. Inject required permissions, a non-required camera feature, and the
//      GpsForegroundService (foregroundServiceType=location) into the manifest.
//
// Usage (after `npx cap add android` and `npx cap sync android`):
//   node scripts/prepare-android.mjs
//   npm run android:prepare

import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const androidDir = join(root, "android");
const javaDir = join(androidDir, "app/src/main/java/com/gateops/mobile");
const manifestPath = join(androidDir, "app/src/main/AndroidManifest.xml");
const buildGradlePath = join(androidDir, "app/build.gradle");

function ensureParent(file) {
  const d = dirname(file);
  if (!existsSync(d)) throw new Error(`Missing directory (run "npx cap add android" first): ${d}`);
}

// --- 1. Copy native sources -------------------------------------------------
for (const src of ["MainActivity.java", "GpsForegroundService.java"]) {
  const srcPath = join(root, "native", src);
  if (!existsSync(srcPath)) throw new Error(`Missing native source: ${srcPath}`);
  ensureParent(join(javaDir, src));
  copyFileSync(srcPath, join(javaDir, src));
  console.log(`[prepare] copied ${src}`);
}

// --- 2. Ensure AndroidX dependencies -----------------------------------------
if (existsSync(buildGradlePath)) {
  let gradle = readFileSync(buildGradlePath, "utf8");
  if (!gradle.includes("androidx.core")) {
    gradle = gradle.replace(
      "dependencies {",
      'dependencies {\n            implementation "androidx.core:core-ktx:1.13.1"\n            implementation "androidx.appcompat:appcompat:1.7.0"',
      1,
    );
    writeFileSync(buildGradlePath, gradle);
    console.log("[prepare] added androidx.core dependencies to build.gradle");
  } else {
    console.log("[prepare] androidx.core already present in build.gradle");
  }
} else {
  console.log("[prepare] build.gradle not found; skipping dependency step");
}

// --- 3. Inject manifest ------------------------------------------------------
if (!existsSync(manifestPath)) throw new Error(`Missing manifest: ${manifestPath}`);
let xml = readFileSync(manifestPath, "utf8");

// Match a self-closing tag whose android:name equals `name`, regardless of
// attribute order. Returns the index of the first match start, or -1.
function findTag(xml, tag, name) {
  const open = new RegExp(`<${tag}\\b[^>]*>`, "g");
  let m;
  while ((m = open.exec(xml)) !== null) {
    const tagText = m[0];
    const nameMatch = tagText.match(new RegExp(`android:name="([^"]*)"`));
    if (nameMatch && nameMatch[1] === name) return m.index;
  }
  return -1;
}

const permissions = [
  "CAMERA",
  "ACCESS_FINE_LOCATION",
  "ACCESS_COARSE_LOCATION",
  "ACCESS_BACKGROUND_LOCATION",
  "ACCESS_NETWORK_STATE",
  "FOREGROUND_SERVICE",
  "FOREGROUND_SERVICE_LOCATION",
  "WAKE_LOCK",
];

for (const name of permissions) {
  const full = `android.permission.${name}`;
  if (findTag(xml, "uses-permission", full) === -1) {
    xml = xml.replace(/<application\b/, `<uses-permission android:name="${full}" />\n    <application`);
    console.log(`[prepare] added permission ${full}`);
  }
}

// Optional (non-required) camera feature: ensure exactly one, non-required.
const cameraTag = '<uses-feature android:name="android.hardware.camera" android:required="false" />';
{
  // Find any existing camera uses-feature element (self-closing) and its index.
  const re = /<uses-feature\b[^>]*\/>/g;
  let m;
  let cameraIdx = -1;
  let cameraText = "";
  while ((m = re.exec(xml)) !== null) {
    if (m[0].includes("android.hardware.camera")) { cameraIdx = m.index; cameraText = m[0]; break; }
  }
  const alreadyCorrect = cameraText.includes("android:required=\"false\"");
  if (cameraIdx !== -1 && alreadyCorrect) {
    console.log("[prepare] optional camera feature already present");
  } else {
    if (cameraIdx !== -1) xml = xml.slice(0, cameraIdx) + xml.slice(cameraIdx + cameraText.length);
    xml = xml.replace(/<application\b/, `${cameraTag}\n    <application`);
    console.log("[prepare] added/normalized optional camera feature");
  }
}

// GPS foreground service: ensure exactly one, with foregroundServiceType=location.
const serviceTag = '<service android:name=".GpsForegroundService" android:exported="false" android:foregroundServiceType="location" />';
{
  const re = /<service\b[^>]*\/>/g;
  let m;
  let svcIdx = -1;
  let svcText = "";
  while ((m = re.exec(xml)) !== null) {
    if (m[0].includes("GpsForegroundService")) { svcIdx = m.index; svcText = m[0]; break; }
  }
  const alreadyCorrect = svcText.includes("foregroundServiceType=\"location\"");
  if (svcIdx !== -1 && alreadyCorrect) {
    console.log("[prepare] GpsForegroundService already declared (location)");
  } else {
    if (svcIdx !== -1) xml = xml.slice(0, svcIdx) + xml.slice(svcIdx + svcText.length);
    xml = xml.replace(/<\/application>/, `${serviceTag}\n    </application>`);
    console.log("[prepare] added/normalized GpsForegroundService (location)");
  }
}

writeFileSync(manifestPath, xml);
console.log("[prepare] manifest updated");