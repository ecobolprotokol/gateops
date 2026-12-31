export type AppRole = "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT";

export interface SidebarMenuItem {
  label: string;
  href?: string;
  icon?: string;
  children?: SidebarMenuItem[];
}

export const monitoringItems: SidebarMenuItem[] = [
  { label: "Data Personel", href: "/personel", icon: "Users" },
  { label: "Data Keluarga", href: "/pengelolaan/keluarga", icon: "Users" },
  { label: "GPS Tracking", href: "/gps", icon: "MapPin" },
  { label: "Riwayat dan Laporan", href: "/riwayat", icon: "History" },
];

export const administrationItems: SidebarMenuItem[] = [
  { label: "Gate", href: "/pengelolaan/gate", icon: "DoorOpen" },
  { label: "Pendaftaran", href: "/pengelolaan/pendaftaran", icon: "UserPlus" },
  { label: "Akun", href: "/pengelolaan/akun", icon: "UserCog" },
  { label: "Berita", href: "/pengelolaan/berita", icon: "Newspaper" },
  { label: "Audit Log", href: "/pengelolaan/audit", icon: "FileText" },
];

export const menuItems: Record<AppRole, SidebarMenuItem[]> = {
  SUPER_ADMIN: [
    { label: "Dashboard Komando", href: "/komando", icon: "LayoutDashboard" },
    { label: "Pemantauan", icon: "Activity", children: monitoringItems },
    {
      label: "Verifikasi",
      icon: "ShieldCheck",
      children: [
        { label: "Verifikasi Keluarga", href: "/keluarga/verifikasi", icon: "UserCheck" },
      ],
    },
    { label: "Administrasi", icon: "SlidersHorizontal", children: administrationItems },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
  KOMANDAN: [
    { label: "Dashboard Komando", href: "/komando", icon: "LayoutDashboard" },
    { label: "Pemantauan", icon: "Activity", children: monitoringItems },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
  PERSONEL: [
    { label: "Beranda", href: "/beranda", icon: "Home" },
    { label: "Berita", href: "/berita", icon: "Newspaper" },
    { label: "Scan QR", href: "/keluar-masuk/scan", icon: "QrCode" },
    { label: "Riwayat", href: "/keluar-masuk/riwayat", icon: "History" },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
  PERSIT: [
    { label: "Keluarga", href: "/keluarga", icon: "Users" },
    { label: "Berita", href: "/berita", icon: "Newspaper" },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
};
