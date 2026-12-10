"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { cx } from "@/components/ui/cx";
import { IconChat, IconDoc, IconUser } from "@/components/ui/icons";
import { Avatar, Logo, Progress } from "@/components/ui/primitives";
import { useTRPC } from "@/trpc/react";

import { useUser } from "./session";

const NAV = [
  { href: "/chat", label: "Chat", Icon: IconChat },
  { href: "/documents", label: "Dokumen", Icon: IconDoc },
];

/** Sidebar desktop (≥ md). Isi tengah berbeda per halaman lewat children. */
export function AppSidebar({ children, quota }: { children?: ReactNode; quota: "documents" | "questions" }) {
  const pathname = usePathname();
  const user = useUser();
  return (
    <aside className="hidden h-dvh w-[248px] shrink-0 flex-col gap-3.5 overflow-y-auto border-r border-zinc-200 bg-zinc-50 px-2.5 py-3.5 md:flex">
      <Logo href="/documents" small className="px-2 pt-1.5" />
      <nav aria-label="Navigasi utama" className="flex flex-col gap-0.5">
        {NAV.map(({ href, label, Icon }) => {
          const on = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={cx(
                "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors hover:bg-zinc-100",
                on && "bg-zinc-100 font-medium",
              )}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>
      {children}
      <QuotaCard kind={quota} />
      <Link
        href="/settings"
        className="flex h-11 shrink-0 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors hover:bg-zinc-100"
      >
        <Avatar name={user.name} />
        <span className="min-w-0 truncate">{user.name}</span>
      </Link>
    </aside>
  );
}

export function QuotaCard({ kind }: { kind: "documents" | "questions" }) {
  const trpc = useTRPC();
  const { data } = useQuery(trpc.account.usage.queryOptions());
  if (!data) return <div className="mt-auto h-[118px] shrink-0 animate-pulse rounded-xl border border-zinc-200 bg-white" />;
  const used = kind === "documents" ? data.documents : data.questions;
  const limit = kind === "documents" ? data.limits.documents : data.limits.questionsPerMonth;
  const pct = (used / limit) * 100;
  const full = used >= limit;
  const isPro = data.plan === "pro";
  return (
    <div className="mt-auto flex shrink-0 flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-3 text-[13px]">
      <span className="flex justify-between gap-2">
        <b className="font-medium">Paket {data.limits.label}</b>
        <span className="text-right text-zinc-500">
          {used.toLocaleString("id-ID")} dari {limit.toLocaleString("id-ID")} {kind === "documents" ? "dokumen" : "pertanyaan"}
        </span>
      </span>
      <Progress
        value={pct}
        animate
        className={kind === "questions" ? "bg-indigo-50" : undefined}
        barClassName={
          full || pct >= 90 ? "bg-amber-500" : kind === "questions" ? "bg-gradient-to-r from-indigo-400 to-indigo-600" : undefined
        }
      />
      {full && <span className="text-zinc-500">{kind === "documents" ? "Kuota dokumen sudah penuh." : "Kuota pertanyaan bulan ini habis."}</span>}
      {!isPro && (
        <Link
          href="/billing"
          className="press grid h-8 place-items-center rounded-lg bg-zinc-900 font-medium text-zinc-50 hover:bg-zinc-800"
        >
          Upgrade ke Pro
        </Link>
      )}
    </div>
  );
}

const MOBILE_NAV = [
  { href: "/chat", label: "Chat", Icon: IconChat },
  { href: "/documents", label: "Dokumen", Icon: IconDoc },
  { href: "/settings", label: "Akun", Icon: IconUser },
];

/** Navigasi bawah di HP (< md). */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-30 grid h-[calc(64px+env(safe-area-inset-bottom))] grid-cols-3 border-t border-zinc-200 bg-stone-50/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      {MOBILE_NAV.map(({ href, label, Icon }) => {
        const on = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cx(
              "flex flex-col items-center justify-center gap-1 text-[11px]",
              on ? "font-semibold text-zinc-900" : "text-zinc-500",
            )}
          >
            <span className={cx("grid h-[30px] w-14 place-items-center rounded-full transition-colors", on && "bg-zinc-200")}>
              <Icon size={22} />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
