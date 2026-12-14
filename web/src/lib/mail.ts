import { getDb } from "./db";

/** E-posta: RESEND_API_KEY varsa Resend, yoksa "outbox" tablosuna yazılır (geliştirmede okunabilir). */
export async function sendMail(to: string, subject: string, html: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    await getDb().insert("outbox", { to, subject, html });
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM || "Yakında <bildirim@example.com>", to, subject, html }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    // Kaybolmasın: outbox'a da yaz.
    await getDb().insert("outbox", { to, subject: `[GÖNDERİLEMEDİ ${res.status}] ${subject}`, html });
  }
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function mailLayout(title: string, body: string) {
  return `<!doctype html><html><body style="font-family:Arial,sans-serif;background:#f4f6f8;padding:24px">
<div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;padding:28px">
<div style="font-weight:700;color:#0E9F6E;font-size:18px;margin-bottom:12px">📍 Yakında</div>
<h1 style="font-size:20px;color:#0B1B2B;margin:0 0 12px">${escapeHtml(title)}</h1>
${body}
<p style="color:#6b7280;font-size:12px;margin-top:28px">Bu e-postayı Yakında hesabınız veya ücretsiz taramanız nedeniyle aldınız.</p>
</div></body></html>`;
}
