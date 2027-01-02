export type ModuleRole = "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT";

interface ServiceModule {
  id: string;
  label: string;
  icon: string;
  status: "available" | "planned";
  href?: string;
  roles: readonly ModuleRole[];
}

// Navigation metadata only. Server-side authorization remains mandatory.
export const serviceModules: readonly ServiceModule[] = [
  { id: "connect", label: "Connect", icon: "Newspaper", status: "available", href: "/pengelolaan/berita", roles: ["SUPER_ADMIN"] },
  { id: "permit", label: "Permit", icon: "ClipboardCheck", status: "planned", roles: [] },
  { id: "office", label: "Office", icon: "Files", status: "planned", roles: [] },
  { id: "residence", label: "Residence", icon: "House", status: "planned", roles: [] },
  { id: "care", label: "Care", icon: "HeartHandshake", status: "planned", roles: [] },
  { id: "asset", label: "Asset", icon: "Package", status: "planned", roles: [] },
];

export function availableServiceModules(role: ModuleRole) {
  return serviceModules.flatMap(module =>
    module.status === "available" && module.href && module.roles.includes(role)
      ? [{ label: module.label, href: module.href, icon: module.icon }]
      : []
  );
}
