"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useDict } from "@/lib/i18n/client";
import type { Listing } from "@/lib/types";
import { api, BusinessPicker, Stars } from "@/components/business-picker";
import { Button, Card, ErrorText, Input, Label, Spinner } from "@/components/ui";
import { Turnstile } from "@/components/turnstile";

export function ScanForm() {
  const d = useDict();
  const router = useRouter();
  const [picked, setPicked] = useState<{ l: Listing; city: string } | null>(null);
  const [keyword, setKeyword] = useState("");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const onToken = useCallback((t: string | null) => setToken(t), []);
  const needsCaptcha = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) return;
    setErr("");
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/api/public-scan", {
        method: "POST",
        body: JSON.stringify({ listing: picked.l, keyword, city: picked.city, email, turnstileToken: token ?? undefined }),
      });
      router.push(`/rapor/${r.id}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="mb-4 font-semibold">{d.scan.step1}</h2>
        {picked ? (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-soft p-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-brand-dark">{d.scan.selected}</div>
              <div className="truncate font-semibold">{picked.l.title}</div>
              <div className="truncate text-xs text-muted">{picked.l.address}</div>
              <Stars rating={picked.l.rating} reviews={picked.l.reviews} />
            </div>
            <Button size="sm" variant="secondary" onClick={() => setPicked(null)} type="button">
              {d.scan.change}
            </Button>
          </div>
        ) : (
          <BusinessPicker
            onPick={(l, city) => {
              setPicked({ l, city });
              if (!keyword && l.category) setKeyword(l.category.toLocaleLowerCase("tr"));
            }}
          />
        )}
      </Card>

      <Card className={picked ? "" : "pointer-events-none opacity-50"}>
        <h2 className="mb-4 font-semibold">{d.scan.step2}</h2>
        <form onSubmit={start} className="space-y-4">
          <div>
            <Label htmlFor="kw">{d.scan.keywordLabel}</Label>
            <Input id="kw" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder={d.scan.keywordPlaceholder} required minLength={2} maxLength={80} />
          </div>
          <div>
            <Label htmlFor="em">{d.scan.emailLabel}</Label>
            <Input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ornek@isletme.com" />
            <p className="mt-1 text-xs text-muted">{d.scan.emailHint}</p>
          </div>
          <Turnstile onToken={onToken} />
          <ErrorText>{err}</ErrorText>
          <Button type="submit" size="lg" className="w-full" disabled={!picked || busy || keyword.trim().length < 2 || (needsCaptcha && !token)}>
            {busy && <Spinner />}
            {d.scan.start}
          </Button>
        </form>
      </Card>
    </div>
  );
}
