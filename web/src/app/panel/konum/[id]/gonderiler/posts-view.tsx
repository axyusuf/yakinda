"use client";

import { useState } from "react";
import { useDict } from "@/lib/i18n/client";
import type { Post } from "@/lib/types";
import { api } from "@/components/business-picker";
import { Badge, Button, Card, ErrorText, Input, Spinner, Textarea } from "@/components/ui";

function shiftMonth(m: string, delta: number) {
  const [y, mo] = m.split("-").map(Number);
  const dt = new Date(Date.UTC(y, mo - 1 + delta, 1));
  return dt.toISOString().slice(0, 7);
}

export function PostsView({ locationId, initialMonth, initial }: { locationId: string; initialMonth: string; initial: Post[] }) {
  const d = useDict();
  const [month, setMonth] = useState(initialMonth);
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const locale = d.locale === "en" ? "en-GB" : "tr-TR";

  async function load(m: string) {
    setMonth(m);
    setErr("");
    try {
      const r = await api<{ items: Post[] }>(`/api/locations/${locationId}/posts?month=${m}`);
      setItems(r.items);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  async function generate() {
    setErr("");
    setBusy(true);
    try {
      const r = await api<{ items: Post[] }>(`/api/locations/${locationId}/posts`, { method: "POST", body: JSON.stringify({ month }) });
      setItems(r.items);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const monthLabel = new Date(`${month}-15`).toLocaleDateString(locale, { month: "long", year: "numeric" });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => load(shiftMonth(month, -1))} aria-label="Önceki ay">
            ←
          </Button>
          <span className="min-w-36 text-center font-semibold capitalize">{monthLabel}</span>
          <Button variant="secondary" size="sm" onClick={() => load(shiftMonth(month, 1))} aria-label="Sonraki ay">
            →
          </Button>
        </div>
        <Button onClick={generate} disabled={busy}>
          {busy && <Spinner />}
          {items.length ? d.panel.regeneratePosts : d.panel.generatePosts}
        </Button>
      </div>
      <ErrorText>{err}</ErrorText>
      {items.length === 0 && <Card className="text-center text-muted">{d.panel.postsEmpty}</Card>}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((p) => (
          <PostCard key={p.id} post={p} locale={locale} onChange={(np) => setItems(items.map((x) => (x.id === np.id ? np : x)))} />
        ))}
      </div>
    </div>
  );
}

function PostCard({ post, locale, onChange }: { post: Post; locale: string; onChange: (p: Post) => void }) {
  const d = useDict();
  const [title, setTitle] = useState(post.title);
  const [body, setBody] = useState(post.body);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const dirty = title !== post.title || body !== post.body;

  async function patch(b: Partial<Post>) {
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ post: Post }>(`/api/posts/${post.id}`, { method: "PATCH", body: JSON.stringify(b) });
      onChange(r.post);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="flex flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <Badge tone="blue">{d.panel.postKind[post.kind]}</Badge>
          <Badge tone={post.status === "published" ? "green" : "gray"}>{d.panel.postStatus[post.status]}</Badge>
        </div>
        <span className="text-xs text-muted">{new Date(post.scheduled_for).toLocaleDateString(locale, { day: "numeric", month: "short" })}</span>
      </div>
      <Input value={title} onChange={(e) => setTitle(e.target.value)} className="font-semibold" aria-label="Başlık" />
      <Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} className="mt-2" aria-label="Metin" />
      <p className="mt-2 text-xs text-muted">
        CTA: <b>{post.cta}</b>
      </p>
      <ErrorText>{err}</ErrorText>
      <div className="mt-auto flex flex-wrap gap-2 pt-3">
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            await navigator.clipboard.writeText(`${title}\n\n${body}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? d.common.copied : d.common.copy}
        </Button>
        {dirty && (
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => patch({ title, body })}>
            {d.common.save}
          </Button>
        )}
        {post.status !== "published" && (
          <Button size="sm" disabled={busy} onClick={() => patch({ status: "published", title, body })}>
            {d.panel.markPublished}
          </Button>
        )}
      </div>
    </Card>
  );
}
