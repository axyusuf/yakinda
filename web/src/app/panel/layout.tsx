import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { publicUser } from "@/lib/auth-core";
import { getDict } from "@/lib/i18n/server";
import { trialDaysLeft } from "@/lib/plans";
import { Logo } from "@/components/logo";
import { LangSwitch } from "@/components/lang-switch";
import { LogoutButton } from "@/components/logout-button";
import { Badge } from "@/components/ui";
import type { Metadata } from "next";

// Düz metin title kök şablonu ezer; alt sayfalar için şablon burada yeniden verilir.
export const metadata: Metadata = { title: { default: "Panel", template: "%s · Yakında" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const [u, d] = await Promise.all([requireUser(), getDict()]);
  const pu = publicUser(u);
  const daysLeft = trialDaysLeft(pu.trial_ends_at);
  return (
    <>
      <header className="no-print border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-6">
            <Logo href="/panel" />
            <nav className="hidden gap-4 text-sm font-medium text-muted sm:flex">
              <Link href="/panel" className="hover:text-ink">
                {d.panel.title}
              </Link>
              <Link href="/tara" className="hover:text-ink">
                {d.common.freeScan}
              </Link>
              {pu.is_admin && (
                <Link href="/panel/admin" className="hover:text-ink">
                  {d.common.admin}
                </Link>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted md:inline">{pu.name}</span>
            <Badge tone={pu.plan === "free" ? "red" : "green"}>{pu.plan.toUpperCase()}</Badge>
            <LangSwitch />
            <LogoutButton />
          </div>
        </div>
      </header>
      {pu.trial && (
        <div className="no-print bg-brand-soft py-2 text-center text-sm font-medium text-brand-dark">{d.panel.trial(daysLeft)}</div>
      )}
      {pu.plan === "free" && <div className="no-print bg-danger/10 py-2 text-center text-sm font-medium text-danger">{d.panel.trialOver}</div>}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}
