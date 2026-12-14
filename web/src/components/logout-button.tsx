"use client";

import { useRouter } from "next/navigation";
import { useDict } from "@/lib/i18n/client";

export function LogoutButton() {
  const d = useDict();
  const router = useRouter();
  return (
    <button
      type="button"
      className="rounded-md px-2 py-1 text-sm text-muted hover:bg-ink/5 hover:text-ink"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
    >
      {d.common.logout}
    </button>
  );
}
