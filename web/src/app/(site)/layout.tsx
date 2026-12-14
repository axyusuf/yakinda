import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { currentUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [d, user] = await Promise.all([getDict(), currentUser()]);
  return (
    <>
      <SiteHeader d={d} loggedIn={Boolean(user)} />
      <main className="flex-1">{children}</main>
      <SiteFooter d={d} />
    </>
  );
}
