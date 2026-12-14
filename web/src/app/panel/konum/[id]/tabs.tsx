"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDict } from "@/lib/i18n/client";
import { cx } from "@/components/ui";

export function LocationTabs({ id }: { id: string }) {
  const d = useDict();
  const path = usePathname();
  const base = `/panel/konum/${id}`;
  const tabs = [
    { href: base, label: d.panel.tabs.ranking },
    { href: `${base}/rakipler`, label: d.panel.tabs.competitors },
    { href: `${base}/yorumlar`, label: d.panel.tabs.reviews },
    { href: `${base}/gonderiler`, label: d.panel.tabs.posts },
    { href: `${base}/iyilestirme`, label: d.panel.tabs.checklist },
    { href: `${base}/rapor`, label: d.panel.tabs.report },
    { href: `${base}/ayarlar`, label: d.panel.tabs.settings },
  ];
  return (
    <nav className="no-print -mx-4 overflow-x-auto px-4">
      <div className="flex min-w-max gap-1 border-b border-line">
        {tabs.map((t) => {
          const active = t.href === base ? path === base : path.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cx(
                "-mb-px border-b-2 px-3 py-2.5 text-sm font-medium",
                active ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
