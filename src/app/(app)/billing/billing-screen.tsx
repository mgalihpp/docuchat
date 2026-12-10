"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { cx } from "@/components/ui/cx";
import { IconCheck, IconChevronLeft } from "@/components/ui/icons";
import { Button, Segmented } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { PLANS, PRO_PRICE, rupiah } from "@/lib/plans";
import { useTRPC } from "@/trpc/react";

import { PaymentPanel, type Period } from "./payment-panel";

const NAV = "flex items-center rounded-lg px-2.5 text-sm transition-colors hover:bg-zinc-100";
const TEAM_PRICE = 59_000;
const num = (n: number) => n.toLocaleString("id-ID");
const longDate = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

export function BillingScreen() {
  const [period, setPeriod] = useState<Period>("monthly");
  const [paying, setPaying] = useState(false);

  return (
    <div className="flex min-h-dvh md:h-dvh">
      <aside className="hidden w-[248px] shrink-0 flex-col gap-0.5 border-r border-zinc-200 bg-zinc-50 px-2.5 py-3.5 md:flex">
        <Link href="/documents" className={cx(NAV, "h-10 gap-2 text-zinc-600")}>
          <IconChevronLeft size={16} />
          Kembali
        </Link>
        <span className="px-2.5 pt-3.5 pb-1.5 text-xs text-zinc-400">Pengaturan</span>
        <nav aria-label="Pengaturan" className="flex flex-col gap-0.5">
          <Link href="/settings" className={cx(NAV, "h-9")}>
            Profil dan keamanan
          </Link>
          <Link href="/billing" aria-current="page" className={cx(NAV, "h-9 bg-zinc-100 font-medium")}>
            Paket dan tagihan
          </Link>
        </nav>
      </aside>

      <main className="min-w-0 flex-1 overflow-auto">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-1 border-b border-zinc-100 bg-white/90 px-2 backdrop-blur md:hidden">
          <Link
            href="/settings"
            aria-label="Kembali ke Akun"
            className="grid size-11 place-items-center rounded-lg text-zinc-700 active:bg-zinc-100"
          >
            <IconChevronLeft size={22} />
          </Link>
          <h1 className="m-0 text-[17px] font-semibold md:hidden">Paket dan tagihan</h1>
        </header>
        <div className="a-in flex max-w-[980px] flex-col gap-7 px-4 pt-5 pb-20 [--in-y:8px] md:px-10 md:pt-8">
          <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em] max-md:hidden">Paket dan tagihan</h1>
          <UsageSection />
          <PlansSection period={period} setPeriod={setPeriod} onChoosePro={() => setPaying(true)} />
          <InvoicesSection />
        </div>
      </main>

      {paying && <PaymentPanel period={period} onClose={() => setPaying(false)} />}
    </div>
  );
}

function UsageSection() {
  const trpc = useTRPC();
  const { data } = useQuery(trpc.account.usage.queryOptions());
  if (!data) return <div className="h-[150px] animate-pulse rounded-2xl bg-zinc-100" />;
  const isPro = data.plan === "pro";
  const resetDay = data.quotaResetsAt.toLocaleDateString("id-ID", { day: "numeric", month: "long" });
  const items = [
    {
      t: "Dokumen",
      used: data.documents,
      limit: data.limits.documents,
      unit: "dokumen",
      full: isPro ? "Penuh. Hapus satu dokumen dulu." : "Penuh. Hapus satu dokumen atau upgrade.",
    },
    {
      t: "Halaman",
      used: data.pages,
      limit: data.limits.pages,
      unit: "halaman",
      full: isPro ? "Penuh. Hapus dokumen yang tidak dipakai." : "Penuh. Hapus dokumen atau upgrade.",
    },
    {
      t: "Pertanyaan bulan ini",
      used: data.questions,
      limit: data.limits.questionsPerMonth,
      unit: "pertanyaan",
      full: `Habis. Diisi ulang ${resetDay}.`,
    },
  ];
  return (
    <section className="flex flex-col gap-[18px] rounded-2xl border border-zinc-200 p-6 max-md:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="rounded-full bg-zinc-100 px-2.5 py-[3px] text-[13px]">Paket {data.limits.label}</span>
        <span className="mr-auto text-sm text-zinc-500">
          Kuota pertanyaan diisi ulang {resetDay}
          {isPro && data.planRenewsAt && ` · Pro aktif sampai ${longDate(data.planRenewsAt)}`}
        </span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-5">
        {items.map((u) => {
          const full = u.used >= u.limit;
          return (
            <div key={u.t} className="flex flex-col gap-2">
              <span className="flex justify-between text-sm">
                <b className="font-medium">{u.t}</b>
                <span className="text-zinc-500">
                  {num(u.used)} dari {num(u.limit)}
                </span>
              </span>
              <div
                role="progressbar"
                aria-label={u.t}
                aria-valuenow={u.used}
                aria-valuemin={0}
                aria-valuemax={u.limit}
                className="h-2 overflow-hidden rounded bg-zinc-100"
              >
                <div
                  className={cx("a-bar h-full rounded", full ? "bg-amber-500" : "bg-zinc-900")}
                  style={{ width: `${Math.min(100, (u.used / u.limit) * 100)}%` }}
                />
              </div>
              <span className={cx("text-[13px]", full ? "text-amber-700" : "text-zinc-500")}>
                {full ? u.full : `Sisa ${num(u.limit - u.used)} ${u.unit}.`}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const CARD = "flex flex-col gap-3.5 rounded-2xl p-6 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(0,0,0,.06)]";
const PRICE = "text-[32px] font-semibold tracking-[-0.03em]";
const LIST = "m-0 list-disc pl-[18px] text-sm leading-[1.9] text-zinc-600";
const CURRENT = "mt-auto grid h-10 place-items-center rounded-[10px] bg-zinc-100 text-sm text-zinc-500";

function PlansSection({
  period,
  setPeriod,
  onChoosePro,
}: {
  period: Period;
  setPeriod: (p: Period) => void;
  onChoosePro: () => void;
}) {
  const trpc = useTRPC();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data } = useQuery(trpc.account.usage.queryOptions());
  const [confirmCancel, setConfirmCancel] = useState(false);
  const isPro = data?.plan === "pro";
  const yearlySaving = PRO_PRICE.monthly * 12 - PRO_PRICE.yearly;

  const cancel = useMutation(
    trpc.account.cancelPlan.mutationOptions({
      onSuccess: async () => {
        setConfirmCancel(false);
        toast("Langganan dihentikan. Kamu kembali ke Free.");
        await queryClient.invalidateQueries(trpc.account.usage.queryFilter());
      },
      onError: (e) => toast(e.message, "error"),
    }),
  );
  const waitlist = useMutation(
    trpc.account.joinTeamWaitlist.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries(trpc.account.usage.queryFilter()),
      onError: () => toast("Gagal mendaftar. Coba lagi.", "error"),
    }),
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="m-0 mr-auto text-lg font-semibold">Ganti paket</h2>
        <Segmented
          label="Periode bayar"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "monthly", label: "Bulanan" },
            { value: "yearly", label: "Tahunan, hemat 2 bulan" },
          ]}
        />
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
        <div className={cx(CARD, "border border-zinc-200")}>
          <b className="font-medium">Free</b>
          <span className={PRICE}>Rp0</span>
          <ul className={LIST}>
            <li>
              {PLANS.free.documents} dokumen, total {num(PLANS.free.pages)} halaman
            </li>
            <li>{PLANS.free.questionsPerMonth} pertanyaan per bulan</li>
          </ul>
          {data && !isPro && <span className={CURRENT}>Paketmu sekarang</span>}
        </div>

        <div className={cx(CARD, "border-2 border-zinc-900")}>
          <b className="flex justify-between font-medium">
            Pro
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
              {isPro ? "Aktif" : period === "yearly" ? `Hemat ${rupiah(yearlySaving)}` : "Paling banyak dipilih"}
            </span>
          </b>
          <span className={PRICE}>
            {rupiah(PRO_PRICE[period])}
            <span className="text-sm font-normal tracking-normal text-zinc-500">
              {" "}
              {period === "yearly" ? "per tahun" : "per bulan"}
            </span>
          </span>
          <ul className={LIST}>
            <li>
              {PLANS.pro.documents} dokumen, total {num(PLANS.pro.pages)} halaman
            </li>
            <li>{num(PLANS.pro.questionsPerMonth)} pertanyaan per bulan</li>
            <li>Tanya satu folder sekaligus</li>
          </ul>
          {!data ? (
            <span className="mt-auto h-10 animate-pulse rounded-[10px] bg-zinc-100" />
          ) : isPro ? (
            <div className="mt-auto flex flex-col gap-2">
              <span className={CURRENT}>Paketmu sekarang</span>
              {confirmCancel ? (
                <div className="a-fade flex flex-col gap-2 rounded-[10px] bg-red-50 p-3 text-[13px] text-red-800">
                  Yakin berhenti? Kamu langsung kembali ke Free dan batasnya ikut turun.
                  <span className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1 max-md:h-11" onClick={() => setConfirmCancel(false)}>
                      Batal
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="flex-1 max-md:h-11"
                      loading={cancel.isPending}
                      onClick={() => cancel.mutate()}
                    >
                      Ya, berhenti
                    </Button>
                  </span>
                </div>
              ) : (
                <Button variant="ghost" className="text-red-700 max-md:h-11" onClick={() => setConfirmCancel(true)}>
                  Berhenti langganan
                </Button>
              )}
            </div>
          ) : (
            <Button className="mt-auto max-md:h-11" onClick={onChoosePro}>
              Pilih Pro
            </Button>
          )}
        </div>

        <div className={cx(CARD, "border border-dashed border-zinc-300 text-zinc-500")}>
          <b className="font-medium text-zinc-900">Team</b>
          <span className={cx(PRICE, "text-zinc-900")}>
            {rupiah(TEAM_PRICE)}
            <span className="text-sm font-normal tracking-normal text-zinc-500"> per orang</span>
          </span>
          <ul className="m-0 list-disc pl-[18px] text-sm leading-[1.9]">
            <li>Minimal 3 orang</li>
            <li>Folder bersama untuk tim</li>
            <li>Sambung ke Google Drive</li>
          </ul>
          {data?.teamWaitlist ? (
            <span className="a-fade mt-auto flex h-10 items-center justify-center gap-2 rounded-[10px] bg-green-50 text-sm text-green-800">
              <IconCheck size={16} strokeWidth={3} className="a-check" />
              Kami kabari lewat email
            </span>
          ) : (
            <Button
              variant="outline"
              className="mt-auto max-md:h-11"
              loading={waitlist.isPending}
              disabled={!data}
              onClick={() => waitlist.mutate()}
            >
              Kabari aku saat tersedia
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

const ROW_GRID = "grid grid-cols-2 gap-x-3 gap-y-1 md:grid-cols-[1fr_1fr_1fr_120px_100px] md:gap-3";

function InvoicesSection() {
  const trpc = useTRPC();
  const { data, isPending } = useQuery(trpc.account.invoices.queryOptions());
  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0 mb-2 text-lg font-semibold">Riwayat pembayaran</h2>
      {isPending ? (
        <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />
      ) : !data?.length ? (
        <p className="m-0 rounded-xl border border-dashed border-zinc-200 px-4 py-8 text-center text-sm text-zinc-500">
          Belum ada pembayaran. Tagihan Pro akan muncul di sini.
        </p>
      ) : (
        <div>
          <div className={cx(ROW_GRID, "hidden px-3 py-2 text-xs text-zinc-400 md:grid")}>
            <span>Tanggal</span>
            <span>Paket</span>
            <span>Dibayar lewat</span>
            <span>Jumlah</span>
            <span />
          </div>
          {data.map((v) => (
            <div key={v.id} className={cx(ROW_GRID, "items-center border-t border-zinc-100 p-3 text-sm")}>
              <span>{v.createdAt.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
              <span className="max-md:text-right">{v.period === "yearly" ? "Pro tahunan" : "Pro bulanan"}</span>
              <span className="text-zinc-500">{v.method}</span>
              <span className="tabular-nums max-md:text-right">{rupiah(v.amount)}</span>
              <Link
                href={`/billing/receipt/${v.id}`}
                className="font-medium text-indigo-600 hover:underline max-md:col-span-2 max-md:flex max-md:min-h-11 max-md:items-center"
              >
                Unduh PDF
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
