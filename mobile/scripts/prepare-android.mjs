// Prepares the generated Capacitor Android project for the native GateOps code.
//
// Single source of truth shared by local builds and CI
// (.github/workflows/android-build.yml calls this same script):
//   1. Copy native/MainActivity.java and native/GpsForegroundService.java into
//      the generated android/app/src/main/java tree.
//   2. Ensure AndroidX deps (core-ktx / appcompat) exist in app/build.gradle for
//      the native code (androidx.core.app / androidx.core.content).
//   3. Set archivesBaseName = "gateops" so the produced APK is named
//      gateops-debug.apk instead of app-debug.apk.
//   4. Inject required permissions, a non-required camera feature, and the
//      GpsForegroundService (foregroundServiceType=location) into the manifest.
//   5. Copy splash screen resources, network security config, and proguard rules.
//   6. Add proguard and network security config to build.gradle / manifest.
//
// Usage (after `npx cap add android` and `npx cap sync android`):
//   node scripts/prepare-android.mjs
//   npm run android:prepare

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const androidDir = join(root, "android");
const javaDir = join(androidDir, "app/src/main/java/com/gateops/mobile");
const manifestPath = join(androidDir, "app/src/main/AndroidManifest.xml");
const buildGradlePath = join(androidDir, "app/build.gradle");
const resDir = join(androidDir, "app/src/main/res");

function ensureParent(file) {
  const d = dirname(file);
  if (!existsSync(d)) throw new Error(`Missing directory (run "npx cap add android" first): ${d}`);
}

function ensureDir(file) {
  const d = dirname(file);
  mkdirSync(d, { recursive: true });
}

// --- 1. Copy native sources -------------------------------------------------
for (const src of ["MainActivity.java", "GpsForegroundService.java"]) {
  const srcPath = join(root, "native", src);
  if (!existsSync(srcPath)) throw new Error(`Missing native source: ${srcPath}`);
  ensureParent(join(javaDir, src));
  copyFileSync(srcPath, join(javaDir, src));
  console.log(`[prepare] copied ${src}`);
}

if (existsSync(buildGradlePath)) {
  let gradle = readFileSync(buildGradlePath, "utf8");

  // --- 2. Ensure AndroidX dependencies -----------------------------------
  if (!gradle.includes("androidx.core")) {
    gradle = gradle.replace(
      "dependencies {",
      'dependencies {\n            implementation "androidx.core:core-ktx:1.13.1"\n            implementation "androidx.appcompat:appcompat:1.7.0"',
      1,
    );
    console.log("[prepare] added androidx.core dependencies to build.gradle");
  } else {
    console.log("[prepare] androidx.core already present in build.gradle");
  }

  // --- 2b. Enable Android WebAuthn in WebView via Credential Manager -------
  const webAuthnDependencies = [
    'implementation "androidx.webkit:webkit:1.14.0"',
    'implementation "androidx.credentials:credentials:1.6.0"',
    'implementation "androidx.credentials:credentials-play-services-auth:1.6.0"',
  ];
  for (const dependency of webAuthnDependencies) {
    const coordinate = dependency.match(/"([^"]+)"/)[1];
    if (!gradle.includes(coordinate)) {
      gradle = gradle.replace("dependencies {", `dependencies {\n            ${dependency}`, 1);
      console.log(`[prepare] added ${coordinate}`);
    }
  }

  // --- 3. Rename output APK to "gateops" ----------------------------------
  if (!gradle.includes('archivesBaseName')) {
    gradle = gradle.replace(
      "compileSdk rootProject.ext.compileSdkVersion",
      'compileSdk rootProject.ext.compileSdkVersion\n    archivesBaseName = "gateops"',
      1,
    );
    console.log('[prepare] set archivesBaseName = "gateops"');
  } else {
    console.log("[prepare] archivesBaseName already configured");
  }

  // --- 4a. Add signing configs + overridable version ------------------
  if (!gradle.includes("signingConfigs")) {
    gradle = gradle.replace(
      /archivesBaseName\s*=\s*"gateops"/,
      `archivesBaseName = "gateops"

    signingConfigs {
        debug {
            storeFile file(System.getProperty("user.home") + "/.android/debug.keystore")
            storePassword "android"
            keyAlias "androiddebugkey"
            keyPassword "android"
        }
        release {
            storeFile file(project.hasProperty('RELEASE_STORE_FILE') ? project.property('RELEASE_STORE_FILE') : new File(rootDir, '../release-keystore.jks'))
            storePassword project.hasProperty('RELEASE_STORE_PASSWORD') ? project.property('RELEASE_STORE_PASSWORD') : ''
            keyAlias project.hasProperty('RELEASE_KEY_ALIAS') ? project.property('RELEASE_KEY_ALIAS') : 'gateops'
            keyPassword project.hasProperty('RELEASE_KEY_PASSWORD') ? project.property('RELEASE_KEY_PASSWORD') : ''
        }
    }`,
      1,
    );
    console.log("[prepare] added signingConfigs to build.gradle");
  } else if (!gradle.includes("signingConfigs.debug")) {
    gradle = gradle.replace(
      "signingConfigs {",
      "signingConfigs {\n        debug {\n            storeFile file(System.getProperty(\"user.home\") + \"/.android/debug.keystore\")\n            storePassword \"android\"\n            keyAlias \"androiddebugkey\"\n            keyPassword \"android\"\n        }",
      1,
    );
    console.log("[prepare] added debug signingConfig to build.gradle");
  } else {
    console.log("[prepare] signingConfigs already present in build.gradle");
  }

  // Wire debug signingConfig into the debug build type
  if (!gradle.includes("signingConfig signingConfigs.debug")) {
    gradle = gradle.replace(
      "buildTypes {",
      "buildTypes {\n        debug {\n            signingConfig signingConfigs.debug\n        }",
      1,
    );
    console.log("[prepare] wired debug signingConfig into debug build type");
  } else {
    console.log("[prepare] debug signingConfig already wired");
  }

  // Make versionCode / versionName overridable via gradle properties (e.g.
  // -PAPP_VERSION_CODE=2 -PAPP_VERSION_NAME="1.1") so each release APK carries a
  // higher versionCode than the previous one. Required for clean APK updates.
  if (!gradle.includes("APP_VERSION_CODE")) {
    gradle = gradle.replace(
      "versionCode 1",
      "versionCode project.hasProperty('APP_VERSION_CODE') ? project.property('APP_VERSION_CODE').toInteger() : 1",
      1,
    );
    gradle = gradle.replace(
      "versionName \"1.0\"",
      "versionName project.hasProperty('APP_VERSION_NAME') ? project.property('APP_VERSION_NAME') : '1.0'",
      1,
    );
    console.log("[prepare] made versionCode/versionName overridable");
  } else {
    console.log("[prepare] versionCode/versionName already overridable");
  }

  // Wire signingConfig into the release buildType so every release APK is signed
  // with the same certificate (required for silent APK updates without conflict).
  if (!gradle.includes("signingConfig signingConfigs.release")) {
    gradle = gradle.replace(
      "minifyEnabled false\n            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'",
      "minifyEnabled false\n            signingConfig signingConfigs.release\n            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'",
      1,
    );
    console.log("[prepare] wired signingConfig into release build type");
  } else {
    console.log("[prepare] release signingConfig already wired");
  }

  // --- 4b. Add proguard config for release builds --------------------------
  if (!gradle.includes('proguardFiles')) {
    // Add proguardFiles inside the release buildType block
    gradle = gradle.replace(
      /(release\s*\{[^}]*minifyEnabled\s+false[^}]*proguardFiles getDefaultPrographFile\('proguard-android\.txt'\),\s*'proguard-rules\.pro'[^}]*\})/s,
      '$1',
    );
    if (!gradle.includes("proguard-rules.pro")) {
      gradle = gradle.replace(
        "minifyEnabled false",
        "minifyEnabled false\n            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'",
        1,
      );
      console.log("[prepare] added proguardFiles to release build type");
    }
  } else {
    console.log("[prepare] proguardFiles already configured");
  }
  writeFileSync(buildGradlePath, gradle);
} else {
  console.log("[prepare] build.gradle not found; skipping gradle steps");
}

// --- 5. Copy splash screen resources ---------------------------------------
const splashSrc = join(root, "resources", "android", "drawable", "splash.xml");
if (existsSync(splashSrc)) {
  const splashDst = join(resDir, "drawable", "splash.xml");
  ensureDir(splashDst);
  copyFileSync(splashSrc, splashDst);
  console.log("[prepare] copied splash drawable");
} else {
  console.log("[prepare] splash drawable source not found; skipping");
}

const colorsSrc = join(root, "resources", "android", "values", "colors.xml");
if (existsSync(colorsSrc)) {
  const colorsDst = join(resDir, "values", "colors.xml");
  ensureDir(colorsDst);
  copyFileSync(colorsSrc, colorsDst);
  console.log("[prepare] copied colors.xml");
} else {
  console.log("[prepare] colors.xml source not found; skipping");
}

const netSecSrc = join(root, "resources", "android", "xml", "network_security_config.xml");
if (existsSync(netSecSrc)) {
  const netSecDst = join(resDir, "xml", "network_security_config.xml");
  ensureDir(netSecDst);
  copyFileSync(netSecSrc, netSecDst);
  console.log("[prepare] copied network_security_config.xml");
} else {
  console.log("[prepare] network_security_config.xml source not found; skipping");
}

const proguardSrc = join(root, "resources", "android", "proguard-rules.pro");
if (existsSync(proguardSrc)) {
  const proguardDst = join(androidDir, "app", "proguard-rules.pro");
  ensureDir(proguardDst);
  copyFileSync(proguardSrc, proguardDst);
  console.log("[prepare] copied proguard-rules.pro");
} else {
  console.log("[prepare] proguard-rules.pro source not found; skipping");
}

// --- 5b. Normalize Capacitor-generated splash screen ----------------------
const splashGenPath = join(resDir, "drawable", "splash.xml");
if (existsSync(splashGenPath)) {
  let splashXml = readFileSync(splashGenPath, "utf8");
  // Ensure the splash uses our app background color
  if (!splashXml.includes('@color/splash_background')) {
    splashXml = splashXml.replace(
      /<item[^>]*>/,
      '<item android:drawable="@color/splash_background"/>'
    );
    writeFileSync(splashGenPath, splashXml);
    console.log("[prepare] normalized Capacitor splash.xml background color");
  } else {
    console.log("[prepare] Capacitor splash.xml already uses app color");
  }
} else {
  console.log("[prepare] Capacitor splash.xml not found; skipping normalization");
}

// --- 6. Inject manifest -----------------------------------------------------
if (!existsSync(manifestPath)) throw new Error(`Missing manifest: ${manifestPath}`);
let xml = readFileSync(manifestPath, "utf8");

function findTag(text, tag, name) {
  const re = new RegExp(`<${tag}\\b[^>]*>`, "g");
  let m;
  while ((m = re.exec(text)) !== null) {
    const nm = m[0].match(new RegExp(`android:name="([^"]*)"`));
    if (nm && nm[1] === name) return m.index;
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

// Optional (non-required) camera feature.
{
  const re = /<uses-feature\b[^>]*\/>/g;
  let m;
  let idx = -1;
  let txt = "";
  while ((m = re.exec(xml)) !== null) {
    if (m[0].includes("android.hardware.camera")) { idx = m.index; txt = m[0]; break; }
  }
  const alreadyCorrect = txt.includes("android:required=\"false\"");
  if (idx !== -1 && alreadyCorrect) {
    console.log("[prepare] optional camera feature already present");
  } else {
    if (idx !== -1) xml = xml.slice(0, idx) + xml.slice(idx + txt.length);
    xml = xml.replace(/<application\b/, '<uses-feature android:name="android.hardware.camera" android:required="false" />\n    <application');
    console.log("[prepare] added/normalized optional camera feature");
  }
}

// GPS foreground service: ensure exactly one, with foregroundServiceType=location.
{
  const re = /<service\b[^>]*\/>/g;
  let m;
  let idx = -1;
  let txt = "";
  while ((m = re.exec(xml)) !== null) {
    if (m[0].includes("GpsForegroundService")) { idx = m.index; txt = m[0]; break; }
  }
  const alreadyCorrect = txt.includes('foregroundServiceType="location"');
  if (idx !== -1 && alreadyCorrect) {
    console.log("[prepare] GpsForegroundService already declared (location)");
  } else {
    if (idx !== -1) xml = xml.slice(0, idx) + xml.slice(idx + txt.length);
    const serviceTag = '<service android:name=".GpsForegroundService" android:exported="false" android:foregroundServiceType="location" />';
    xml = xml.replace(/<\/application>/, `${serviceTag}\n    </application>`);
    console.log("[prepare] added/normalized GpsForegroundService (location)");
  }
}

// Network security config reference on <application>.
if (!xml.includes('android:networkSecurityConfig')) {
  xml = xml.replace(/<application\b/, '<application android:networkSecurityConfig="@xml/network_security_config"');
  console.log("[prepare] added networkSecurityConfig to <application>");
} else {
  console.log("[prepare] networkSecurityConfig already present");
}

// Lock screen orientation to portrait (mobile app).
if (!xml.includes('android:screenOrientation="portrait"')) {
  xml = xml.replace(
    /android:name=".MainActivity"/,
    'android:name=".MainActivity" android:screenOrientation="portrait" android:windowSoftInputMode="adjustResize"'
  );
  console.log("[prepare] locked screen orientation to portrait");
} else {
  console.log("[prepare] screen orientation already locked");
}

// Enable hardware acceleration for smooth WebView rendering.
if (!xml.includes('android:hardwareAccelerated="true"')) {
  xml = xml.replace(/<application\b/, '<application android:hardwareAccelerated="true"');
  console.log("[prepare] enabled hardwareAccelerated");
} else {
  console.log("[prepare] hardwareAccelerated already present");
}

// Verified App Links for the GateOps production domain.
if (!xml.includes('android:host="yonzipur.vercel.app"')) {
  const activity = /<activity\b[^>]*android:name="(?:\.MainActivity|com\.gateops\.mobile\.MainActivity)"[^>]*>[\s\S]*?<\/activity>/;
  if (!activity.test(xml)) throw new Error("MainActivity not found in manifest");
  xml = xml.replace(activity, (block) => block.replace("</activity>", `    <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="http" />
                <data android:scheme="https" />
                <data android:host="yonzipur.vercel.app" />
            </intent-filter>
        </activity>`));
  console.log("[prepare] added GateOps verified App Links");
}

writeFileSync(manifestPath, xml);
console.log("[prepare] manifest updated");