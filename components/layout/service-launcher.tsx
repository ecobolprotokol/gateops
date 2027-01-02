import Link from "next/link";
import { availableServiceModules, type ModuleRole } from "@/core/modules/registry";
import { iconMap } from "./navigation-icons";

export function ServiceLauncher({ role }: { role: ModuleRole }) {
  const modules = availableServiceModules(role);
  if (!modules.length) return null;

  return (
    <section aria-labelledby="service-launcher-title" className="rounded-card border border-border bg-surface p-4">
      <h2 id="service-launcher-title" className="text-base font-semibold text-text-primary">Layanan Kesatrian</h2>
      <p className="mt-1 text-sm text-text-secondary">Akses layanan administratif yang tersedia.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {modules.map(module => (
          <Link key={module.href} href={module.href} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-border p-3 text-sm font-medium text-text-primary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-accent">{iconMap[module.icon]}</span>
            {module.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
