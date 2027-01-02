import { describe, expect, it } from "vitest";
import { availableServiceModules, serviceModules, type ModuleRole } from "@/core/modules/registry";

describe("administrative module registry", () => {
  it("uses unique module identifiers", () => {
    expect(new Set(serviceModules.map(service => service.id)).size).toBe(serviceModules.length);
  });

  it("requires available modules to have an internal route and assigned roles", () => {
    for (const service of serviceModules.filter(service => service.status === "available")) {
      expect(service.href).toMatch(/^\/(?!\/)/);
      expect(service.roles.length).toBeGreaterThan(0);
    }
  });

  it("only exposes available modules assigned to the requested role", () => {
    const roles: ModuleRole[] = ["SUPER_ADMIN", "KOMANDAN", "PERSONEL", "PERSIT"];
    for (const role of roles) {
      const expected = serviceModules.filter(service => service.status === "available" && service.roles.includes(role));
      expect(availableServiceModules(role).map(service => service.href)).toEqual(expected.map(service => service.href));
    }
  });

  it("preserves the existing Connect administration route", () => {
    expect(availableServiceModules("SUPER_ADMIN")).toContainEqual({
      label: "Connect", href: "/pengelolaan/berita", icon: "Newspaper",
    });
  });
});
