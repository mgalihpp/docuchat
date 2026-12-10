"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { cx } from "@/components/ui/cx";
import { IconChevronLeft, IconLogout } from "@/components/ui/icons";

import { MobileAccount } from "./mobile-account";
import { parseTab, TABS, useSignOut, type TabId } from "./shared";
import { TabContent } from "./tabs";

const NAV = "flex items-center rounded-lg px-2.5 text-sm transition-colors hover:bg-zinc-100";

export function SettingsScreen() {
  const tab = parseTab(useSearchParams().get("tab"));
  const shown: TabId = tab ?? "profil";
  const { signOut, pending } = useSignOut();

  const pick = (id: TabId) => window.history.replaceState(null, "", `?tab=${id}`);

  return (
    <div className="flex min-h-dvh md:h-dvh">
      <aside className="hidden w-[248px] shrink-0 flex-col gap-0.5 border-r border-zinc-200 bg-zinc-50 px-2.5 py-3.5 md:flex">
        <Link href="/documents" className={cx(NAV, "h-10 gap-2 text-zinc-600")}>
          <IconChevronLeft size={16} />
          Kembali
        </Link>
        <span className="px-2.5 pt-3.5 pb-1.5 text-xs text-zinc-400">Pengaturan</span>
        <nav aria-label="Pengaturan" className="flex flex-col gap-0.5">
          {TABS.map((t) => {
            const on = shown === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => pick(t.id)}
                aria-current={on ? "page" : undefined}
                className={cx(
                  NAV,
                  "h-9 cursor-pointer text-left",
                  on && "bg-zinc-100 font-medium",
                  t.id === "hapus" ? "text-red-700" : "text-zinc-900",
                )}
              >
                {t.label}
              </button>
            );
          })}
          <Link href="/billing" className={cx(NAV, "h-9")}>
            Paket dan tagihan
          </Link>
        </nav>
        <button
          type="button"
          onClick={signOut}
          disabled={pending}
          className={cx(NAV, "mt-auto h-10 cursor-pointer gap-2 text-zinc-600 disabled:opacity-50")}
        >
          <IconLogout size={16} />
          Keluar
        </button>
      </aside>

      {tab === null && (
        <div className="flex flex-1 md:hidden">
          <MobileAccount />
        </div>
      )}

      <main className={cx("min-w-0 flex-1 overflow-auto", tab === null && "hidden md:block")}>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-1 border-b border-zinc-100 bg-white/90 px-2 backdrop-blur md:hidden">
          <Link
            href="/settings"
            aria-label="Kembali ke Akun"
            className="grid size-11 place-items-center rounded-lg text-zinc-700 active:bg-zinc-100"
          >
            <IconChevronLeft size={22} />
          </Link>
          <h1 className="m-0 text-[17px] font-semibold">{TABS.find((t) => t.id === shown)?.label}</h1>
        </header>
        <div key={shown} className="a-in flex max-w-[680px] flex-col gap-7 px-4 pt-5 pb-20 [--in-y:8px] md:px-10 md:pt-8">
          <TabContent tab={shown} />
        </div>
      </main>
    </div>
  );
}
