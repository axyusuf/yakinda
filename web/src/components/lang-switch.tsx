"use client";

import { useRouter } from "next/navigation";
import { useDict } from "@/lib/i18n/client";

export function LangSwitch() {
  const d = useDict();
  const router = useRouter();
  const next = d.locale === "tr" ? "en" : "tr";
  return (
    <button
      type="button"
      onClick={() => {
        document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
      className="rounded-md px-2 py-1 text-xs font-semibold text-muted hover:bg-ink/5 hover:text-ink"
      aria-label="Dil / Language"
    >
      {next.toUpperCase()}
    </button>
  );
}
