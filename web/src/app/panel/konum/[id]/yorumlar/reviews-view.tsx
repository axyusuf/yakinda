"use client";

import { useState } from "react";
import { useDict } from "@/lib/i18n/client";
import type { Review, ReviewStatus } from "@/lib/types";
import { api } from "@/components/business-picker";
import { Badge, Button, buttonClass, Card, cx, ErrorText, Spinner, Textarea } from "@/components/ui";

type Row = Review & { needs_attention: boolean };
interface Data {
  items: Row[];
  syncing: boolean;
  synced_at: string | null;
  google_url: string;
}

const STATUS_TONE: Record<ReviewStatus, "gray" | "green" | "amber" | "blue" | "red"> = {
  new: "gray",
  draft: "amber",
  approved: "blue",
  published: "green",
  skipped: "gray",
};

export function ReviewsView({ locationId, initial }: { locationId: string; initial: Data }) {
  const d = useDict();
  const [data, setData] = useState(initial);
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [err, setErr] = useState("");
  const [syncing, setSyncing] = useState(false);

  async function reload() {
    setData(await api<Data>(`/api/locations/${locationId}/reviews`));
  }

  const items = data.items.filter((r) => filter === "all" || r.status === "draft" || r.status === "approved" || r.status === "new");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg bg-white p-1 ring-1 ring-line">
          {(["open", "all"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cx("rounded-md px-3 py-1.5 text-sm font-medium", filter === f ? "bg-ink text-white" : "text-muted hover:text-ink")}
            >
              {f === "open" ? (d.locale === "en" ? "Waiting" : "Bekleyen") : d.locale === "en" ? "All" : "Tümü"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {data.synced_at && (
            <span className="text-xs text-muted">{new Date(data.synced_at).toLocaleString(d.locale === "en" ? "en-GB" : "tr-TR")}</span>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={syncing || data.syncing}
            onClick={async () => {
              setErr("");
              setSyncing(true);
              try {
                await api(`/api/locations/${locationId}/reviews/sync`, { method: "POST" });
                await reload();
              } catch (e) {
                setErr((e as Error).message);
              } finally {
                setSyncing(false);
              }
            }}
          >
            {(syncing || data.syncing) && <Spinner />}
            {syncing || data.syncing ? d.panel.syncing : d.panel.syncReviews}
          </Button>
        </div>
      </div>
      <p className="rounded-lg bg-[#e8f0fe] px-3 py-2 text-xs text-[#1a56db]">{d.panel.manualPublishHint}</p>
      <ErrorText>{err}</ErrorText>
      {items.length === 0 && <Card className="text-center text-muted">{d.panel.reviewsEmpty}</Card>}
      {items.map((r) => (
        <ReviewCard key={r.id} review={r} googleUrl={data.google_url} onChange={(nr) => setData({ ...data, items: data.items.map((x) => (x.id === nr.id ? { ...x, ...nr } : x)) })} />
      ))}
    </div>
  );
}

function ReviewCard({ review, googleUrl, onChange }: { review: Row; googleUrl: string; onChange: (r: Review) => void }) {
  const d = useDict();
  const [text, setText] = useState(review.draft_text ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState("");

  async function patch(body: Partial<Pick<Review, "status" | "draft_text">>, tag: string) {
    setErr("");
    setBusy(tag);
    try {
      const r = await api<{ review: Review }>(`/api/reviews/${review.id}`, { method: "PATCH", body: JSON.stringify(body) });
      onChange(r.review);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const editable = review.status !== "published" && review.status !== "skipped";

  return (
    <Card className={cx(review.needs_attention && editable && "border-danger/40")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold">{review.author}</span>
            <span className="text-sm text-[#b7791f]">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
          </div>
          {review.published_at && (
            <div className="text-xs text-muted">{new Date(review.published_at).toLocaleDateString(d.locale === "en" ? "en-GB" : "tr-TR")}</div>
          )}
        </div>
        <div className="flex gap-2">
          {review.needs_attention && editable && <Badge tone="red">!</Badge>}
          <Badge tone={STATUS_TONE[review.status]}>{d.panel.reviewStatus[review.status]}</Badge>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed">{review.text || <i className="text-muted">—</i>}</p>
      {review.needs_attention && editable && <p className="mt-2 text-xs font-medium text-danger">{d.panel.needsAttention}</p>}
      <div className="mt-4">
        <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} disabled={!editable} aria-label="Cevap" />
        {review.draft_model && <p className="mt-1 text-[11px] text-muted">{review.draft_model === "sablon" ? "şablon" : review.draft_model}</p>}
      </div>
      <ErrorText>{err}</ErrorText>
      {editable && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
          >
            {copied ? d.common.copied : d.common.copy}
          </Button>
          <a href={googleUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
            {d.panel.openGoogle} ↗
          </a>
          {review.status !== "approved" && (
            <Button size="sm" disabled={Boolean(busy)} onClick={() => patch({ status: "approved", draft_text: text }, "approve")}>
              {busy === "approve" && <Spinner />}
              {d.panel.approve}
            </Button>
          )}
          {review.status === "approved" && (
            <Button size="sm" disabled={Boolean(busy)} onClick={() => patch({ status: "published", draft_text: text }, "pub")}>
              {busy === "pub" && <Spinner />}
              {d.panel.markPublished}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            disabled={Boolean(busy)}
            onClick={async () => {
              setBusy("regen");
              setErr("");
              try {
                const r = await api<{ review: Review }>(`/api/reviews/${review.id}/regenerate`, { method: "POST" });
                setText(r.review.draft_text ?? "");
                onChange(r.review);
              } catch (e) {
                setErr((e as Error).message);
              } finally {
                setBusy(null);
              }
            }}
          >
            {busy === "regen" && <Spinner />}
            {d.panel.regenerate}
          </Button>
          <Button size="sm" variant="ghost" disabled={Boolean(busy)} onClick={() => patch({ status: "skipped" }, "skip")}>
            {d.panel.skip}
          </Button>
        </div>
      )}
    </Card>
  );
}
