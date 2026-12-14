import Link from "next/link";
import { getDict } from "@/lib/i18n/server";
import { buttonClass, Card, cx } from "@/components/ui";
import { GridMatrix, Legend } from "@/components/grid-matrix";

// Açılış görseli: merkezde güçlü, kenarlara doğru zayıflayan tipik bir yerel işletme ızgarası.
const HERO_RANKS = [
  6, 4, 3, 3, 5, 9, 14, 4, 2, 2, 1, 3, 6, 12, 3, 1, 1, 1, 2, 4, 9, 3, 1, 1, 1, 1, 3, 8, 5, 2, 1, 1, 2, 4, 11, 9, 4, 2,
  3, 4, 7, null, 15, 8, 5, 6, 10, null, null,
];

export default async function Home() {
  const d = await getDict();
  const L = d.landing;
  return (
    <>
      <section className="relative overflow-hidden bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-24">
          <div>
            <p className="mb-4 inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">{L.kicker}</p>
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-ink md:text-6xl">{L.title}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{L.sub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/tara" className={buttonClass("primary", "lg")}>
                {L.cta} →
              </Link>
              <a href="#nasil" className={buttonClass("secondary", "lg")}>
                {L.secondary}
              </a>
            </div>
            <p className="mt-4 text-sm text-muted">{L.proof}</p>
          </div>
          <div className="flex justify-center">
            <Card className="relative p-6">
              <div className="mb-4 flex items-center justify-between gap-6">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted">&ldquo;kuaför&rdquo; · 7×7</div>
                  <div className="text-lg font-bold">Yıldız Kuaför</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted">{d.common.top3Pct}</div>
                  <div className="text-2xl font-bold text-brand-dark">{d.pct(47)}</div>
                </div>
              </div>
              <GridMatrix size={7} ranks={HERO_RANKS} cell={38} centerIdx={24} />
              <div className="mt-4">
                <Legend labels={d.report.legend} />
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section id="nasil" className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">{L.howTitle}</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {L.how.map((s, i) => (
            <Card key={s.t}>
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</div>
              <h3 className="text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.d}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="ozellikler" className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold tracking-tight">{L.featTitle}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {L.feats.map((f) => (
              <div key={f.t} className="rounded-2xl border border-line p-5">
                <h3 className="font-semibold">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="fiyatlar" className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">{L.pricingTitle}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted">{L.pricingSub}</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {L.plans.map((p) => {
            const featured = "featured" in p && p.featured;
            return (
              <Card key={p.id} className={cx("flex flex-col", featured && "border-brand ring-2 ring-brand/20")}>
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold">₺{p.price.toLocaleString("tr-TR")}</span>
                  <span className="text-muted">{d.common.perMonth}</span>
                </div>
                <ul className="mt-5 flex-1 space-y-2 text-sm">
                  {p.items.map((it) => (
                    <li key={it} className="flex gap-2">
                      <span className="text-brand">✓</span>
                      {it}
                    </li>
                  ))}
                </ul>
                <Link href="/kayit" className={cx(buttonClass(featured ? "primary" : "secondary"), "mt-6")}>
                  {L.choose}
                </Link>
              </Card>
            );
          })}
        </div>
      </section>

      <section id="sss" className="bg-white py-20">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="text-center text-3xl font-bold tracking-tight">{L.faqTitle}</h2>
          <div className="mt-8 divide-y divide-line rounded-2xl border border-line">
            {L.faqs.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer list-none font-semibold marker:hidden">
                  <span className="mr-2 text-brand group-open:hidden">+</span>
                  <span className="mr-2 hidden text-brand group-open:inline">−</span>
                  {f.q}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <h2 className="text-3xl font-bold tracking-tight">{L.finalTitle}</h2>
        <Link href="/tara" className={cx(buttonClass("primary", "lg"), "mt-6")}>
          {L.finalCta} →
        </Link>
      </section>
    </>
  );
}
