"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDict } from "@/lib/i18n/client";
import type { Location, Tone } from "@/lib/types";
import { api } from "@/components/business-picker";
import { Button, Card, ErrorText, Input, Label, Select, Spinner } from "@/components/ui";

export function SettingsView({ loc, maxGrid }: { loc: Location; maxGrid: number }) {
  const d = useDict();
  const router = useRouter();
  const [tone, setTone] = useState<Tone>(loc.tone);
  const [signature, setSignature] = useState(loc.signature);
  const [grid, setGrid] = useState(loc.grid_size);
  const [radius, setRadius] = useState(loc.radius_km);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    setSaved(false);
    try {
      await api(`/api/locations/${loc.id}`, {
        method: "PATCH",
        body: JSON.stringify({ tone, signature, grid_size: grid, radius_km: radius }),
      });
      setSaved(true);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <Card>
        <h2 className="mb-4 font-semibold">{d.panel.settingsTitle}</h2>
        <form onSubmit={save} className="space-y-4">
          <div>
            <Label htmlFor="tone">{d.panel.tone}</Label>
            <Select id="tone" value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
              {(["samimi", "resmi", "enerjik"] as const).map((t) => (
                <option key={t} value={t}>
                  {d.panel.tones[t]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="sig">{d.panel.signature}</Label>
            <Input id="sig" value={signature} maxLength={80} onChange={(e) => setSignature(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="grid">{d.panel.gridSize}</Label>
              <Select id="grid" value={grid} onChange={(e) => setGrid(Number(e.target.value))}>
                {[3, 5, 7, 9].map((g) => (
                  <option key={g} value={g} disabled={g > maxGrid}>
                    {g}×{g}
                    {g > maxGrid ? " (Pro)" : ""}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="radius">{d.panel.radius}</Label>
              <Select id="radius" value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
                {[0.5, 1, 1.5, 2, 3, 4, 5].map((r) => (
                  <option key={r} value={r}>
                    {r} km
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <ErrorText>{err}</ErrorText>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={busy}>
              {busy && <Spinner />}
              {d.common.save}
            </Button>
            {saved && <span className="text-sm text-brand-dark">✓</span>}
          </div>
        </form>
      </Card>
      <Card tone="danger">
        <Button
          variant="danger"
          onClick={async () => {
            if (!confirm(d.panel.deleteConfirm)) return;
            await api(`/api/locations/${loc.id}`, { method: "DELETE" });
            router.push("/panel");
            router.refresh();
          }}
        >
          {d.panel.deleteLocation}
        </Button>
      </Card>
    </div>
  );
}
