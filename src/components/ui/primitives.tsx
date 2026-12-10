"use client";

import Link from "next/link";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";

import { cx } from "./cx";
import { IconCheck, IconDocLines, IconX } from "./icons";

type Variant = "primary" | "outline" | "secondary" | "ghost" | "destructive" | "danger-outline";
type Size = "sm" | "md" | "lg";

const VARIANT: Record<Variant, string> = {
  primary: "bg-zinc-900 text-zinc-50 hover:bg-zinc-800",
  outline: "border border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50",
  secondary: "bg-zinc-100 text-zinc-900 hover:bg-zinc-200",
  ghost: "bg-transparent text-zinc-900 hover:bg-zinc-100",
  destructive: "bg-red-600 text-white hover:bg-red-700",
  "danger-outline": "border border-red-200 bg-white text-red-700 hover:bg-red-50",
};
const SIZE: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-lg",
  md: "h-10 px-4 text-sm rounded-[10px]",
  lg: "h-[46px] px-5 text-[15px] rounded-[10px]",
};

export const buttonClass = (variant: Variant = "primary", size: Size = "md", extra?: string) =>
  cx(
    "press inline-flex items-center justify-center gap-2 font-medium select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT[variant],
    SIZE[size],
    extra,
  );

export function Button({
  variant,
  size,
  loading,
  className,
  children,
  disabled,
  ...rest
}: ComponentProps<"button"> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button
      type="button"
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Spinner className={variant === "primary" || variant === "destructive" || !variant ? "border-zinc-50" : "border-zinc-900"} />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  ...rest
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}

export function Spinner({ className, size = 16 }: { className?: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className={cx("a-spin inline-block shrink-0 rounded-full border-2 border-r-transparent", className ?? "border-zinc-900")}
      style={{ width: size, height: size }}
    />
  );
}

export function Logo({ href = "/", small = false, className }: { href?: string; small?: boolean; className?: string }) {
  return (
    <Link href={href} className={cx("flex items-center gap-2.5 font-semibold text-zinc-900", className)}>
      <span
        className={cx("grid place-items-center bg-zinc-900 text-zinc-50", small ? "size-[26px] rounded-[7px]" : "size-7 rounded-lg")}
      >
        <IconDocLines size={small ? 14 : 16} strokeWidth={2.3} />
      </span>
      DocuChat
    </Link>
  );
}

export function Avatar({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("grid shrink-0 place-items-center rounded-full bg-indigo-100 font-semibold text-indigo-700", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {initials(name)}
    </span>
  );
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts.at(-1)![0] : "")).toUpperCase();
}

export function Switch({
  checked,
  onChange,
  label,
  ios = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  ios?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "flex shrink-0 cursor-pointer rounded-full transition-colors duration-200",
        ios ? "h-[31px] w-[51px] p-0.5" : "h-[26px] w-11 p-[3px]",
        checked ? (ios ? "bg-[#34C759]" : "bg-zinc-900") : "bg-zinc-200",
      )}
    >
      <span
        className={cx(
          "rounded-full bg-white shadow transition-transform duration-200 ease-[var(--ease-out-soft)]",
          ios ? "size-[27px]" : "size-5",
          checked && (ios ? "translate-x-5" : "translate-x-[18px]"),
        )}
      />
    </button>
  );
}

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  label,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
  size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[10px] bg-zinc-100 p-[3px]">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cx(
              "cursor-pointer whitespace-nowrap font-medium text-zinc-900 transition-[background-color,box-shadow] duration-200",
              size === "sm" ? "h-[30px] rounded-[7px] px-2.5 text-xs" : "h-[34px] rounded-lg px-3.5 text-[13px]",
              on ? "bg-white shadow-[0_1px_3px_rgba(0,0,0,.1)]" : "bg-transparent",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Progress({
  value,
  className,
  barClassName,
  animate = false,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  animate?: boolean;
}) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cx("h-1.5 overflow-hidden rounded-full bg-zinc-100", className)}
    >
      <div
        className={cx("h-full rounded-full bg-zinc-900 transition-[width] duration-500", animate && "a-bar", barClassName)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function CheckRule({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className={cx("flex items-center gap-2 text-[13px]", ok ? "text-zinc-900" : "text-zinc-500")}>
      <span
        className={cx(
          "grid size-4 place-items-center rounded-full border",
          ok ? "border-green-600 bg-green-600" : "border-zinc-300 bg-white",
        )}
      >
        {ok && <IconCheck size={10} strokeWidth={4} className="a-check text-white" />}
      </span>
      {children}
    </span>
  );
}

export function SuccessCheck({ size = 64 }: { size?: number }) {
  return (
    <span className="grid place-items-center rounded-full bg-green-100" style={{ width: size, height: size }}>
      <svg width={size * 0.46} height={size * 0.46} viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="a-draw" d="M5 12l5 5L20 7" />
      </svg>
    </span>
  );
}

const TYPE_STYLE: Record<string, string> = {
  PDF: "bg-red-100 text-red-700",
  TXT: "bg-zinc-100 text-zinc-600",
  MD: "bg-zinc-100 text-zinc-600",
  DOC: "bg-blue-100 text-blue-700",
  XLS: "bg-green-100 text-green-700",
  IMG: "bg-violet-100 text-violet-700",
};

export function fileType(name: string, mime?: string) {
  if (mime === "application/pdf" || /\.pdf$/i.test(name)) return "PDF";
  if (/\.md$/i.test(name) || mime === "text/markdown") return "MD";
  if (/\.txt$/i.test(name) || mime === "text/plain") return "TXT";
  if (/\.docx?$/i.test(name)) return "DOC";
  if (/\.(xlsx?|csv)$/i.test(name)) return "XLS";
  if (/\.(png|jpe?g|heic|webp)$/i.test(name)) return "IMG";
  return (name.split(".").pop() ?? "?").slice(0, 4).toUpperCase();
}

export function FileTile({ type, className }: { type: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid shrink-0 place-items-center rounded-md font-mono text-[9px] font-semibold",
        TYPE_STYLE[type] ?? "bg-zinc-100 text-zinc-600",
        className ?? "h-10 w-[34px]",
      )}
    >
      {type}
    </span>
  );
}

/** Kunci fokus dan Esc untuk dialog/sheet. */
export function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const focusable = () =>
      Array.from(
        node?.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])') ?? [],
      ).filter((el) => !el.hasAttribute("disabled"));
    (focusable()[0] ?? node)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const els = focusable();
      if (!els.length) return;
      const first = els[0]!;
      const last = els.at(-1)!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.({ preventScroll: true });
    };
  }, [open]);
  return ref;
}

export function CloseButton({ onClick, label = "Tutup", className }: { onClick: () => void; label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cx("grid size-9 cursor-pointer place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100", className)}
    >
      <IconX size={18} />
    </button>
  );
}
