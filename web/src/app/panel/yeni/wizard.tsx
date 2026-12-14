"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDict } from "@/lib/i18n/client";
import type { Listing, Location } from "@/lib/types";
import { api, BusinessPicker, Stars } from "@/components/business-picker";
import { Button, Card, ErrorText, Input, Spinner } from "@/components/ui";

export function Wizard({ maxKeywords }: { maxKeywords: number }) {
  const d = useDict();
  const router = useRouter();
  const [picked, setPicked] = useState<{ l: Listing; city: string } | null>(null);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pick(l: Listing, city: string) {
    setPicked({ l, city });
    try {
      const r = await api<{ items: string[] }>(
        `/api/keywords/suggest?category=${encodeURIComponent(l.category ?? "")}&city=${encodeURIComponent(city)}`,
      );
      setKeywords(r.items.slice(0, maxKeywords));
    } catch {
      setKeywords([]);
    }
  }

  function add() {
    const k = draft.trim();
    if (k.length < 2 || keywords.includes(k) || keywords.length >= maxKeywords) return;
    setKeywords([...keywords, k]);
    setDraft("");
  }

  async function create() {
    if (!picked) return;
    setErr("");
    setBusy(true);
    try {
      const r = await api<{ location: Location }>("/api/locations", {
        method: "POST",
        body: JSON.stringify({ listing: picked.l, city: picked.city, keywords }),
      });
      router.push(`/panel/konum/${r.location.id}`);
      router.refresh();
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
              <div className="truncate font-semibold">{picked.l.title}</div>
              <div className="truncate text-xs text-muted">{picked.l.address}</div>
              <Stars rating={picked.l.rating} reviews={picked.l.reviews} />
            </div>
            <Button size="sm" variant="secondary" onClick={() => setPicked(null)}>
              {d.scan.change}
            </Button>
          </div>
        ) : (
          <BusinessPicker onPick={pick} />
        )}
      </Card>
      {picked && (
        <Card>
          <h2 className="font-semibold">{d.panel.wizardKeywords}</h2>
          <p className="mt-1 text-sm text-muted">
            {d.panel.wizardKeywordsHint} ({keywords.length}/{maxKeywords})
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {keywords.map((k) => (
              <span key={k} className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas py-1 pl-3 pr-1 text-sm">
                {k}
                <button
                  type="button"
                  aria-label={`${k} sil`}
                  onClick={() => setKeywords(keywords.filter((x) => x !== k))}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <div className="flex-1">
              <Input
                id="kw"
                aria-label={d.panel.addKeyword}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    add();
                  }
                }}
                placeholder={d.scan.keywordPlaceholder}
              />
            </div>
            <Button type="button" variant="secondary" onClick={add} disabled={keywords.length >= maxKeywords}>
              {d.panel.addKeyword}
            </Button>
          </div>
          <div className="mt-5">
            <ErrorText>{err}</ErrorText>
          </div>
          <Button size="lg" className="mt-3 w-full" onClick={create} disabled={busy || keywords.length === 0}>
            {busy && <Spinner />}
            {d.panel.create}
          </Button>
        </Card>
      )}
    </div>
  );
}
