"use client";

/**
 * Stops Android-native background GPS tracking (foreground service) when running
 * inside the GateOps Android WebView. No-op on other platforms.
 */
export function stopNativeGps(): void {
  if (typeof window === "undefined") return;
  const native = (window as any).GateOpsAndroid;
  if (native && typeof native.stopBackgroundGps === "function") {
    try {
      native.stopBackgroundGps();
    } catch {
      // Best-effort; ignore failures.
    }
  }
}
