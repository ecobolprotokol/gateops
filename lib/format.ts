export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "Waktu tidak tersedia";
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("id-ID", { month: "long" });
  const year = d.getFullYear();
  const hour = String(d.getHours()).padStart(2, "0");
  const minute = String(d.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year} pukul ${hour}:${minute}`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const hour = String(d.getHours()).padStart(2, "0");
  const minute = String(d.getMinutes()).padStart(2, "0");
  return `${hour}:${minute}`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} detik`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours} jam ${minutes} menit`;
  return `${minutes} menit`;
}

export function formatNumber(num: number): string {
  return num.toLocaleString("id-ID");
}

export function getGpsStatus(
  gps: { latitude: number | null; longitude: number | null; permissionState: "GRANTED" | "DENIED"; gpsUpdatedAt: Date } | null
): "AKTIF" | "OFFLINE" | "TIDAK AKTIF" {
  if (!gps) return "TIDAK AKTIF";
  if (gps.latitude === null || gps.longitude === null) return "TIDAK AKTIF";
  if (gps.permissionState === "DENIED") return "OFFLINE";
  const now = new Date();
  const diffMs = now.getTime() - gps.gpsUpdatedAt.getTime();
  return diffMs <= 3 * 60 * 1000 ? "AKTIF" : "OFFLINE";
}

export function getGpsStatusLabel(status: "AKTIF" | "OFFLINE" | "TIDAK AKTIF"): string {
  switch (status) {
    case "AKTIF":
      return "AKTIF";
    case "OFFLINE":
      return "OFFLINE";
    case "TIDAK AKTIF":
      return "TIDAK AKTIF";
  }
}

export function getPresenceLabel(active: boolean): "DI DALAM" | "DI LUAR" {
  return active ? "DI LUAR" : "DI DALAM";
}