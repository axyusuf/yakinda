import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark shadow-sm",
  secondary: "bg-white text-ink border border-line hover:border-ink/30",
  ghost: "text-ink hover:bg-ink/5",
  danger: "bg-white text-danger border border-danger/30 hover:bg-danger/5",
};

export function buttonClass(variant: Variant = "primary", size: "sm" | "md" | "lg" = "md") {
  const sizes = { sm: "h-8 px-3 text-sm", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-base" };
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
    VARIANTS[variant],
    sizes[size],
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  return <button {...p} className={cx(buttonClass(variant, size), className)} />;
}

export function Card({
  className,
  children,
  id,
  tone = "plain",
}: {
  className?: string;
  children: ReactNode;
  id?: string;
  tone?: "plain" | "dark" | "soft" | "danger";
}) {
  // Zemin/kenar rengi tek yerden: className ile bg-* ezmek Tailwind sırasına takılıyor.
  const tones = {
    plain: "border-line bg-white",
    dark: "border-ink bg-ink text-white",
    soft: "border-brand/30 bg-brand-soft",
    danger: "border-danger/30 bg-white",
  };
  return (
    <div
      id={id}
      className={cx(
        "rounded-2xl border p-5 shadow-[0_1px_2px_rgba(11,27,43,0.04)]",
        tones[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">
      {children}
    </label>
  );
}

const field =
  "w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cx(field, "h-10", className)} />;
}

export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...p} className={cx(field, "h-10", className)}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cx(field, "py-2 leading-relaxed", className)} />;
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "amber" | "red" | "blue" }) {
  const tones = {
    gray: "bg-ink/5 text-muted",
    green: "bg-brand-soft text-brand-dark",
    amber: "bg-amber/15 text-[#8a5a00]",
    red: "bg-danger/10 text-danger",
    blue: "bg-[#e8f0fe] text-[#1a56db]",
  };
  return <span className={cx("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}

export function Stat({ label, value, help, tone }: { label: string; value: ReactNode; help?: string; tone?: "good" | "mid" | "bad" }) {
  const color = tone === "good" ? "text-brand-dark" : tone === "bad" ? "text-danger" : tone === "mid" ? "text-[#8a5a00]" : "text-ink";
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className={cx("mt-1 text-3xl font-bold tabular-nums", color)}>{value}</div>
      {help && <div className="mt-1 text-xs leading-snug text-muted">{help}</div>}
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
      {children}
    </p>
  );
}
