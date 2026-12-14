"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void; "expired-callback"?: () => void }) => string;
      remove: (id: string) => void;
    };
  }
}

/** Cloudflare Turnstile. Site anahtarı yoksa hiçbir şey göstermez (yerel geliştirme). */
export function Turnstile({ onToken }: { onToken: (t: string | null) => void }) {
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const ref = useRef<HTMLDivElement>(null);
  const idRef = useRef<string | null>(null);

  useEffect(() => {
    if (!key) return;
    const t = setInterval(() => {
      if (window.turnstile && ref.current && !idRef.current) {
        idRef.current = window.turnstile.render(ref.current, {
          sitekey: key,
          callback: (tok) => onToken(tok),
          "expired-callback": () => onToken(null),
        });
        clearInterval(t);
      }
    }, 200);
    return () => {
      clearInterval(t);
      if (idRef.current) window.turnstile?.remove(idRef.current);
      idRef.current = null;
    };
  }, [key, onToken]);

  if (!key) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" />
      <div ref={ref} />
    </>
  );
}
