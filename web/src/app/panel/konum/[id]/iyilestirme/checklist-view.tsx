"use client";

import { useState } from "react";
import { useDict } from "@/lib/i18n/client";
import { api } from "@/components/business-picker";
import { Card, cx, ErrorText } from "@/components/ui";

export function ChecklistView({
  locationId,
  keys,
  initial,
  score,
}: {
  locationId: string;
  keys: string[];
  initial: Record<string, boolean>;
  score: number;
}) {
  const d = useDict();
  const [done, setDone] = useState(initial);
  const [err, setErr] = useState("");
  const completed = keys.filter((k) => done[k]).length;

  function label(key: string) {
    const [group, k] = key.split(".") as ["score" | "habit", string];
    const src = group === "score" ? d.score : d.habit;
    return (src as Record<string, { l: string; tip: string }>)[k] ?? { l: key, tip: "" };
  }

  async function toggle(key: string) {
    const next = !done[key];
    setDone({ ...done, [key]: next });
    try {
      await api(`/api/locations/${locationId}/checklist`, { method: "PATCH", body: JSON.stringify({ key, done: next }) });
    } catch (e) {
      setDone((s) => ({ ...s, [key]: !next }));
      setErr((e as Error).message);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <Card>
        <h2 className="font-semibold">{d.panel.checklistTitle}</h2>
        <p className="text-sm text-muted">{d.panel.checklistSub}</p>
        <ErrorText>{err}</ErrorText>
        <ul className="mt-4 divide-y divide-line">
          {keys.map((k) => {
            const l = label(k);
            return (
              <li key={k}>
                <label className="flex cursor-pointer gap-3 py-3">
                  <input type="checkbox" checked={Boolean(done[k])} onChange={() => toggle(k)} className="mt-1 h-4 w-4 accent-[#0E9F6E]" />
                  <span>
                    <span className={cx("block text-sm font-medium", done[k] && "text-muted line-through")}>{l.l}</span>
                    <span className="block text-xs text-muted">{l.tip}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </Card>
      <div className="space-y-4">
        <Card className="text-center">
          <div className="text-xs font-medium uppercase tracking-wide text-muted">{d.report.profileTitle}</div>
          <div className="mt-1 text-4xl font-bold">
            {score}
            <span className="text-base text-muted">/100</span>
          </div>
        </Card>
        <Card className="text-center">
          <div className="text-xs font-medium uppercase tracking-wide text-muted">{d.panel.tabs.checklist}</div>
          <div className="mt-1 text-4xl font-bold">
            {completed}
            <span className="text-base text-muted">/{keys.length}</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-canvas">
            <div className="h-full rounded-full bg-brand" style={{ width: `${(completed / Math.max(1, keys.length)) * 100}%` }} />
          </div>
        </Card>
      </div>
    </div>
  );
}
