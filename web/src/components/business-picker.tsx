"use client";

import { useState } from "react";
import { CITIES } from "@/lib/cities";
import { useDict } from "@/lib/i18n/client";
import type { Listing } from "@/lib/types";
import { Button, ErrorText, Input, Label, Select, Spinner } from "./ui";

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || `Hata ${res.status}`);
  return data;
}

export function Stars({ rating, reviews }: { rating?: number | null; reviews?: number | null }) {
  if (!rating) return <span className="text-xs text-muted">—</span>;
  return (
    <span className="text-xs text-muted">
      <span className="font-semibold text-[#b7791f]">★ {rating.toFixed(1)}</span>
      {reviews != null && <> · {reviews}</>}
    </span>
  );
}

/** Şehir + ad ile Google Haritalar'da işletme bul, birini seç. */
export function BusinessPicker({
  onPick,
  defaultCity = "İstanbul",
}: {
  onPick: (l: Listing, city: string) => void;
  defaultCity?: string;
}) {
  const d = useDict();
  const [city, setCity] = useState(defaultCity);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Listing[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [demo, setDemo] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const r = await api<{ items: Listing[]; demo: boolean }>(
        `/api/business/search?q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`,
      );
      setItems(r.items);
      setDemo(r.demo);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={search} className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
        <div>
          <Label htmlFor="city">{d.scan.cityLabel}</Label>
          <Select id="city" value={city} onChange={(e) => setCity(e.target.value)}>
            {CITIES.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="q">{d.scan.searchLabel}</Label>
          <Input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.scan.searchPlaceholder} required minLength={2} />
        </div>
        <Button type="submit" disabled={loading || q.trim().length < 2}>
          {loading ? <Spinner /> : null}
          {d.scan.searchBtn}
        </Button>
      </form>
      <ErrorText>{err}</ErrorText>
      {demo && items && <p className="text-xs text-muted">{d.common.demoNote}</p>}
      {items && items.length === 0 && <p className="text-sm text-muted">{d.scan.noResults}</p>}
      {items && items.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
          {items.map((l) => (
            <li key={l.cid} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <div className="truncate font-semibold">{l.title}</div>
                <div className="truncate text-xs text-muted">
                  {[l.category, l.address].filter(Boolean).join(" · ")}
                </div>
                <Stars rating={l.rating} reviews={l.reviews} />
              </div>
              <Button size="sm" variant="secondary" type="button" onClick={() => onPick(l, city)}>
                {d.scan.pick}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
