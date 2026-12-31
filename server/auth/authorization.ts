// import "server-only"; // Temporarily disabled for test compatibility

import { type Account } from "../db/schema";

export type Role = "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT";

export { type Account } from "../db/schema";

export const rolePermissions: Record<Role, string[]> = {
  SUPER_ADMIN: ["*"],
  KOMANDAN: [
    "dashboard:read",
    "personnel:read",
    "gate:read",
    "gps:read",
    "activity:read",
    "report:read",
    "persit:verify",
    "news:read",
    "news:create",
    "news:update",
    "news:delete",
    "settings:password",
  ],
  PERSONEL: [
    "scan:create",
    "gps:report",
    "activity:read:own",
    "news:read",
    "settings:password",
  ],
  PERSIT: [
    "dashboard:read:family",
    "persit:register",
    "scan:create",
    "gps:report",
    "activity:read:own",
    "news:read",
    "settings:password",
  ],
};

export function hasPermission(account: Account, permission: string): boolean {
  const permissions = rolePermissions[account.role as Role] || [];
  if (permissions.includes("*")) return true;
  return permissions.includes(permission);
}

export function requirePermission(account: Account | null, permission: string): asserts account is Account {
  if (!account) {
    throw new Error("UNAUTHENTICATED");
  }
  if (!hasPermission(account, permission)) {
    throw new Error("FORBIDDEN");
  }
  if (account.mustChangePassword && !["settings:password", "scan:create", "gps:report", "activity:read:own", "dashboard:read:family", "news:read"].includes(permission)) {
    throw new Error("MUST_CHANGE_PASSWORD");
  }
}

export function requireRole(account: Account | null, ...roles: Role[]): asserts account is Account {
  if (!account) {
    throw new Error("UNAUTHENTICATED");
  }
  if (!roles.includes(account.role as Role)) {
    throw new Error("FORBIDDEN");
  }
}