import Link from "next/link";
import { Logo } from "./logo";
import { LangSwitch } from "./lang-switch";
import { buttonClass } from "./ui";
import type { Dict } from "@/lib/i18n";

export function SiteHeader({ d, loggedIn }: { d: Dict; loggedIn: boolean }) {
  return (
    <header className="no-print sticky top-0 z-[1000] border-b border-line/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
          <Link href="/#ozellikler" className="hover:text-ink">
            {d.common.features}
          </Link>
          <Link href="/#fiyatlar" className="hover:text-ink">
            {d.common.pricing}
          </Link>
          <Link href="/#sss" className="hover:text-ink">
            {d.common.faq}
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <LangSwitch />
          {loggedIn ? (
            <Link href="/panel" className={buttonClass("primary", "sm")}>
              {d.common.panel}
            </Link>
          ) : (
            <>
              <Link href="/giris" className={buttonClass("ghost", "sm")}>
                {d.common.login}
              </Link>
              <Link href="/tara" className={buttonClass("primary", "sm")}>
                {d.common.freeScan}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ d }: { d: Dict }) {
  return (
    <footer className="no-print mt-auto border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted md:flex-row md:items-center md:justify-between">
        <div>
          <Logo />
          <p className="mt-2">{d.common.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link href="/kvkk" className="hover:text-ink">
            {d.common.legal.kvkk}
          </Link>
          <Link href="/gizlilik" className="hover:text-ink">
            {d.common.legal.privacy}
          </Link>
          <Link href="/mesafeli-satis" className="hover:text-ink">
            {d.common.legal.sales}
          </Link>
        </div>
        <p>© {new Date().getFullYear()} Yakında</p>
      </div>
    </footer>
  );
}
