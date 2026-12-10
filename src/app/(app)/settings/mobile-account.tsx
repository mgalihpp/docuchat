"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState } from "react";

import { MobileNav } from "@/components/app/shell";
import { useUser } from "@/components/app/session";
import { IconBell, IconChevronRight, IconHelp, IconLanguage, IconLock, IconLogout, IconShield, IconTrash, IconUser } from "@/components/ui/icons";
import { Avatar, Switch, useModal } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";
import { PRO_PRICE, rupiah } from "@/lib/plans";
import { useTRPC } from "@/trpc/react";

import { authErrorMessage, LANGUAGES, useSessions, useSignOut } from "./shared";

const ROW = "flex min-h-14 items-center gap-3.5 border-b border-zinc-100 px-4 transition-colors active:bg-zinc-100";

export function MobileAccount() {
  const user = useUser();
  const { data: auth } = authClient.useSession();
  const { data: sessions } = useSessions();
  const lang = LANGUAGES.find((l) => l.value === auth?.user.answerLanguage) ?? LANGUAGES[0];
  const [askOut, setAskOut] = useState(false);

  const rows = [
    { t: "Profil", v: "", href: "/settings?tab=profil", Icon: IconUser },
    {
      t: user.hasPassword ? "Kata sandi dan perangkat" : "Perangkat",
      v: sessions ? `${sessions.sessions.length} perangkat` : "",
      href: "/settings?tab=keamanan",
      Icon: IconLock,
    },
    { t: "Bahasa jawaban", v: auth ? lang.short : "", href: "/settings?tab=profil", Icon: IconLanguage },
    { t: "Data dan privasi", v: "", href: "/settings?tab=data", Icon: IconShield },
    { t: "Bantuan", v: "", href: "/#faq", Icon: IconHelp },
  ];

  return (
    <div className="flex min-h-dvh w-full flex-col gap-4 bg-zinc-100 px-4 pt-4 pb-[calc(96px+env(safe-area-inset-bottom))]">
      <h1 className="mx-1 mt-2 mb-0 text-[28px] font-semibold tracking-[-0.02em]">Akun</h1>
      <div className="a-in flex items-center gap-3.5 rounded-[18px] bg-white p-4 [--in-y:10px]">
        <Avatar name={user.name} size={52} />
        <span className="min-w-0 flex-1">
          <b className="block truncate font-semibold">{user.name}</b>
          <span className="block truncate text-sm text-zinc-500">{user.email}</span>
        </span>
      </div>

      <PlanCard />

      <div className="a-in overflow-hidden rounded-[18px] bg-white [--in-y:10px] [animation-delay:.12s]">
        {rows.map(({ t, v, href, Icon }) => (
          <Link key={t} href={href} className={ROW}>
            <Icon size={20} strokeWidth={1.8} className="text-zinc-600" />
            <span className="flex-1">{t}</span>
            <span className="text-sm text-zinc-400">{v}</span>
            <IconChevronRight size={16} className="text-zinc-300" />
          </Link>
        ))}
        <NotifyRow initial={auth?.user.notifyReady} />
      </div>

      <div className="a-in overflow-hidden rounded-[18px] bg-white [--in-y:10px] [animation-delay:.18s]">
        <button type="button" onClick={() => setAskOut(true)} className={`${ROW} w-full cursor-pointer text-left text-base`}>
          <IconLogout size={20} strokeWidth={1.8} className="text-zinc-600" />
          Keluar
        </button>
        <Link href="/settings?tab=hapus" className={`${ROW} border-b-0 text-red-700`}>
          <IconTrash size={20} strokeWidth={1.8} />
          Hapus akun
        </Link>
      </div>

      <MobileNav />
      {askOut && <SignOutSheet onClose={() => setAskOut(false)} />}
    </div>
  );
}

function PlanCard() {
  const trpc = useTRPC();
  const { data } = useQuery(trpc.account.usage.queryOptions());
  if (!data) return <div className="h-[170px] animate-pulse rounded-[18px] bg-zinc-200" />;
  const limit = data.limits.questionsPerMonth;
  const reset = data.quotaResetsAt.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  return (
    <div className="a-in flex flex-col gap-3 rounded-[18px] bg-zinc-900 p-4 text-zinc-50 [--in-y:10px] [animation-delay:.06s]">
      <span className="flex justify-between text-sm">
        <b className="font-medium">Paket {data.limits.label}</b>
        <span className="text-zinc-400">diisi ulang {reset}</span>
      </span>
      <span className="text-sm text-zinc-300">
        {data.questions.toLocaleString("id-ID")} dari {limit.toLocaleString("id-ID")} pertanyaan bulan ini
      </span>
      <div
        role="progressbar"
        aria-label="Pemakaian pertanyaan"
        aria-valuenow={data.questions}
        aria-valuemin={0}
        aria-valuemax={limit}
        className="h-1.5 overflow-hidden rounded-full bg-zinc-700"
      >
        <div
          className="a-bar h-full rounded-full bg-zinc-50"
          style={{ width: `${Math.min(100, (data.questions / limit) * 100)}%` }}
        />
      </div>
      {data.plan !== "pro" && (
        <Link
          href="/billing"
          className="press grid h-11 place-items-center rounded-xl bg-zinc-50 font-medium text-zinc-900"
        >
          Upgrade ke Pro · {rupiah(PRO_PRICE.monthly)}/bulan
        </Link>
      )}
    </div>
  );
}

function NotifyRow({ initial }: { initial: boolean | null | undefined }) {
  const toast = useToast();
  const [override, setOverride] = useState<boolean | null>(null);
  const checked = override ?? initial ?? true;

  async function change(v: boolean) {
    setOverride(v);
    const res = await authClient.updateUser({ notifyReady: v });
    if (res.error) {
      setOverride(!v);
      toast(authErrorMessage(res.error), "error");
    }
  }

  return (
    <div className="flex min-h-14 items-center gap-3.5 px-4">
      <IconBell size={20} strokeWidth={1.8} className="text-zinc-600" />
      <span className="flex-1">Kabari saat dokumen siap</span>
      <Switch ios checked={checked} onChange={change} label="Kabari saat dokumen siap" />
    </div>
  );
}

function SignOutSheet({ onClose }: { onClose: () => void }) {
  const ref = useModal(true, onClose);
  const id = useId();
  const { signOut, pending } = useSignOut();
  return (
    <>
      <div className="a-fade fixed inset-0 z-50 bg-zinc-950/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className="a-up fixed inset-x-2 bottom-[calc(8px+env(safe-area-inset-bottom))] z-50 flex flex-col gap-2 outline-none"
      >
        <div className="overflow-hidden rounded-2xl bg-white text-center">
          <p id={id} className="m-0 border-b border-zinc-100 p-4 text-[13px] text-zinc-500">
            Keluar dari DocuChat di HP ini? Dokumen dan chat-mu tetap tersimpan.
          </p>
          <button
            type="button"
            onClick={signOut}
            disabled={pending}
            className="grid h-14 w-full cursor-pointer place-items-center text-[17px] text-red-600 active:bg-zinc-100 disabled:opacity-50"
          >
            Keluar
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-14 cursor-pointer rounded-2xl bg-white text-[17px] font-semibold text-zinc-900 active:bg-zinc-100"
        >
          Batal
        </button>
      </div>
    </>
  );
}
