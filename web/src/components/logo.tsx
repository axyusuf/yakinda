import Link from "next/link";

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#0B1B2B" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <circle
            key={`${r}${c}`}
            cx={9 + c * 7}
            cy={9 + r * 7}
            r={2.3}
            fill={r === 1 && c === 1 ? "#0E9F6E" : r + c <= 2 ? "#34D399" : "#E3A008"}
            opacity={r === 1 && c === 1 ? 1 : 0.85}
          />
        )),
      )}
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-bold text-ink">
      <LogoMark />
      <span className="text-lg tracking-tight">Yakında</span>
    </Link>
  );
}
