import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isAdmin, publicUser } from "@/lib/auth-core";
import { getDb } from "@/lib/db";
import { maxMonthlyUsd, monthSpend } from "@/lib/budget";
import { modes } from "@/lib/env";
import { Card, Stat } from "@/components/ui";
import { AdminView } from "./admin-view";

export default async function AdminPage() {
  const u = await requireUser();
  if (!isAdmin(u)) notFound();
  const db = getDb();
  const [users, leads, spend, outbox] = await Promise.all([
    db.list("users", undefined, { order: "created_at", desc: true }),
    db.list("scans", { is_public: true }, { order: "created_at", desc: true, limit: 50 }),
    monthSpend(),
    db.list("outbox", undefined, { order: "created_at", desc: true, limit: 10 }),
  ]);
  const m = modes();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Yönetici</h1>
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Bu ay API harcaması" value={`$${spend.toFixed(2)}`} help={`Tavan: $${maxMonthlyUsd()}`} />
        <Stat label="Kullanıcı" value={users.length} />
        <Stat label="Ücretsiz tarama (son 50)" value={leads.length} help={`${leads.filter((l) => l.lead_email).length} e-posta bıraktı`} />
        <Stat label="Modlar" value={<span className="text-sm">{`${m.db} · ${m.maps} · ${m.ai} · ${m.mail}`}</span>} />
      </div>
      <AdminView initial={users.map(publicUser)} />
      <Card>
        <h2 className="font-semibold">Ücretsiz taramalar (potansiyel müşteri)</h2>
        <table className="mt-3 w-full text-sm">
          <tbody className="divide-y divide-line">
            {leads.map((l) => (
              <tr key={l.id}>
                <td className="py-2">
                  <Link href={`/rapor/${l.id}`} className="font-medium hover:underline">
                    {l.target.title}
                  </Link>
                  <div className="text-xs text-muted">&ldquo;{l.keyword}&rdquo;</div>
                </td>
                <td className="py-2 text-muted">{l.lead_email ?? "—"}</td>
                <td className="py-2 text-right tabular-nums">Ø {l.avg_rank ?? "—"}</td>
                <td className="py-2 text-right text-xs text-muted">{new Date(l.created_at).toLocaleString("tr-TR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {m.mail === "outbox" && outbox.length > 0 && (
        <Card>
          <h2 className="font-semibold">Giden kutusu (e-posta anahtarı yok — gönderilmedi)</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {outbox.map((o) => (
              <li key={o.id}>
                <span className="text-muted">{o.to}</span> — {o.subject}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
