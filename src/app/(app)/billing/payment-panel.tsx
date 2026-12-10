"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";

import { useUser } from "@/components/app/session";
import { cx } from "@/components/ui/cx";
import { ButtonLink, Button, CloseButton, Spinner, SuccessCheck, useModal } from "@/components/ui/primitives";
import { PRO_PRICE, rupiah, totalWithTax } from "@/lib/plans";
import type { PAY_METHODS } from "@/server/api/routers/account";
import { useTRPC } from "@/trpc/react";

type PayMethod = (typeof PAY_METHODS)[number];
export type Period = keyof typeof PRO_PRICE;
type Step = "choose" | "qr" | "va" | "paid";

const METHODS: { value: PayMethod; label: string; desc: string; scan: string }[] = [
  { value: "QRIS", label: "QRIS", desc: "Scan dari aplikasi bank atau e-wallet apa saja", scan: "Scan pakai aplikasi bank atau e-wallet apa saja." },
  { value: "Virtual account BCA", label: "Virtual account BCA", desc: "Transfer dari m-BCA, KlikBCA, atau ATM", scan: "" },
  { value: "GoPay", label: "GoPay", desc: "Scan kode QR dari aplikasi Gojek", scan: "Scan pakai aplikasi Gojek." },
  { value: "OVO atau DANA", label: "OVO atau DANA", desc: "Scan kode QR dari aplikasinya", scan: "Scan pakai aplikasi OVO atau DANA." },
];

const WAIT_SECONDS = 15 * 60;
/** Lama layar menunggu sebelum pembayaran simulasi dianggap masuk. */
const SIMULATED_PAY_MS = 6000;

/** Nomor VA tetap per pengguna supaya tidak berubah tiap panel dibuka. */
function vaNumber(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const digits = (String(h).padStart(10, "0") + String(h * 7 + 13).padStart(10, "0")).slice(0, 12);
  return "8077" + digits;
}

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function PaymentPanel({ period, onClose }: { period: Period; onClose: () => void }) {
  const ref = useModal(true, onClose);
  const titleId = useId();
  const user = useUser();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("choose");
  const [method, setMethod] = useState<PayMethod>("QRIS");
  const [left, setLeft] = useState(WAIT_SECONDS);
  const [copied, setCopied] = useState(false);

  const base = PRO_PRICE[period];
  const total = totalWithTax(base);
  const va = vaNumber(user.id);

  const upgrade = useMutation(
    trpc.account.upgrade.mutationOptions({
      onSuccess: async () => {
        setStep("paid");
        await Promise.all([
          queryClient.invalidateQueries(trpc.account.usage.queryFilter()),
          queryClient.invalidateQueries(trpc.account.invoices.queryFilter()),
        ]);
      },
    }),
  );
  const { mutate } = upgrade;

  const waiting = step === "qr" || step === "va";
  useEffect(() => {
    if (!waiting) return;
    const tick = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    const pay = setTimeout(() => {
      clearInterval(tick);
      mutate({ period, method });
    }, SIMULATED_PAY_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(pay);
    };
  }, [waiting, mutate, period, method]);

  function start() {
    upgrade.reset();
    setLeft(WAIT_SECONDS);
    setCopied(false);
    setStep(method === "Virtual account BCA" ? "va" : "qr");
  }

  async function copy() {
    await navigator.clipboard.writeText(va);
    setCopied(true);
  }

  const title = step === "paid" ? "Selesai" : step === "choose" ? "Upgrade ke Pro" : "Selesaikan pembayaran";
  const countdown = (
    <span className="self-center rounded-full bg-amber-100 px-3 py-1 text-sm text-amber-700 tabular-nums">
      Selesaikan dalam {mmss(left)}
    </span>
  );
  const status = upgrade.isPending ? (
    <p className="m-0 flex items-center justify-center gap-2 text-[13px] text-zinc-500">
      <Spinner size={14} /> Pembayaran masuk, mengaktifkan Pro...
    </p>
  ) : upgrade.isError ? (
    <p role="alert" className="m-0 text-[13px] text-red-700">
      Pro gagal diaktifkan: {upgrade.error.message}. Coba lagi.
    </p>
  ) : (
    <p className="m-0 text-[13px] text-zinc-500">Halaman ini otomatis berubah setelah pembayaran masuk.</p>
  );

  return (
    <>
      <div className="a-fade fixed inset-0 z-50 bg-zinc-950/40" onClick={onClose} aria-hidden="true" />
      <aside
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="a-right fixed inset-y-0 right-0 z-50 flex w-[440px] max-w-full flex-col bg-white shadow-[-20px_0_60px_rgba(0,0,0,.15)] outline-none max-md:w-full"
      >
        <div className="flex items-center border-b border-zinc-100 px-6 py-5 max-md:px-4 max-md:py-3">
          <h2 id={titleId} className="m-0 mr-auto text-lg font-semibold">
            {title}
          </h2>
          <CloseButton onClick={onClose} className="max-md:size-11" />
        </div>

        <div className="flex flex-1 flex-col gap-[18px] overflow-auto px-6 py-5 max-md:px-4">
          {step === "choose" && (
            <div className="flex flex-col gap-[18px]">
              <div className="flex flex-col gap-2 rounded-xl bg-zinc-50 p-4 text-sm">
                <span className="flex justify-between">
                  <span>DocuChat Pro, {period === "yearly" ? "1 tahun" : "1 bulan"}</span>
                  <span>{rupiah(base)}</span>
                </span>
                <span className="flex justify-between text-zinc-500">
                  <span>PPN 11%</span>
                  <span>{rupiah(total - base)}</span>
                </span>
                <span className="flex justify-between border-t border-zinc-200 pt-2 font-semibold">
                  <span>Total</span>
                  <span>{rupiah(total)}</span>
                </span>
              </div>
              <span id={`${titleId}-m`} className="text-sm font-medium">
                Bayar pakai
              </span>
              <div role="radiogroup" aria-labelledby={`${titleId}-m`} className="flex flex-col gap-2">
                {METHODS.map((m) => {
                  const on = m.value === method;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setMethod(m.value)}
                      className={cx(
                        "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] px-3.5 py-2.5 text-left transition-[border-color,background-color] duration-200",
                        on ? "border-zinc-900 bg-zinc-50" : "border-zinc-200 bg-white hover:border-zinc-300",
                      )}
                    >
                      <span
                        className={cx(
                          "grid size-[18px] place-items-center rounded-full border-[1.5px]",
                          on ? "border-zinc-900" : "border-zinc-200",
                        )}
                      >
                        <span className={cx("size-2 rounded-full", on && "a-check bg-zinc-900")} />
                      </span>
                      <span className="flex-1">
                        <b className="block text-sm font-medium">{m.label}</b>
                        <span className="text-xs text-zinc-500">{m.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === "qr" && (
            <div className="a-fade flex flex-col items-center gap-3.5 text-center">
              <p className="m-0 text-zinc-600">{METHODS.find((m) => m.value === method)?.scan}</p>
              <div className="relative size-[220px] rounded-2xl border border-zinc-200 p-3.5" aria-label="Kode QR pembayaran (simulasi)" role="img">
                <div className="size-full rounded bg-[repeating-conic-gradient(#18181B_0_25%,#FFFFFF_0_50%)] bg-[length:16px_16px] opacity-90" />
                <span className="a-scan absolute inset-x-2.5 h-0.5 bg-indigo-500 shadow-[0_0_12px_2px_rgba(99,102,241,.6)]" />
              </div>
              <b className="text-[22px] tracking-[-0.02em]">{rupiah(total)}</b>
              {countdown}
              {status}
            </div>
          )}

          {step === "va" && (
            <div className="a-fade flex flex-col gap-3.5">
              <p className="m-0 text-zinc-600">Transfer ke nomor virtual account BCA ini:</p>
              <div className="flex items-center gap-3 rounded-xl bg-zinc-50 p-4">
                <b className="flex-1 font-mono text-[22px] font-semibold tracking-[0.04em] max-md:text-lg">
                  {va.replace(/(\d{4})(?=\d)/g, "$1 ")}
                </b>
                <Button variant="outline" size="sm" className="h-9 max-md:h-11" onClick={copy} aria-live="polite">
                  {copied ? "Tersalin" : "Salin"}
                </Button>
              </div>
              <span className="flex justify-between text-sm">
                <span className="text-zinc-500">Jumlah</span>
                <b>{rupiah(total)}</b>
              </span>
              <span className="self-start">{countdown}</span>
              <details className="text-sm text-zinc-600">
                <summary className="flex min-h-11 cursor-pointer items-center font-medium text-zinc-900">
                  Cara bayar lewat m-BCA
                </summary>
                <ol className="m-0 mt-2 list-decimal pl-5 leading-[1.9]">
                  <li>Buka m-BCA, pilih m-Transfer.</li>
                  <li>Pilih BCA Virtual Account.</li>
                  <li>Masukkan nomor di atas, cek nama DocuChat, lalu bayar.</li>
                </ol>
              </details>
              {status}
            </div>
          )}

          {step === "paid" && (
            <div className="a-fade flex flex-col items-center gap-3.5 pt-10 text-center">
              <SuccessCheck />
              <h3 className="m-0 text-xl font-semibold">Pembayaran berhasil</h3>
              <p className="m-0 leading-relaxed text-zinc-600">
                Kamu sekarang di paket Pro. Bukti bayar ada di Riwayat pembayaran.
              </p>
              <ButtonLink href="/documents" size="lg">
                Kembali ke dokumen
              </ButtonLink>
            </div>
          )}
        </div>

        {step !== "paid" && (
          <div className="flex flex-col gap-2 border-t border-zinc-100 px-6 py-4 pb-[calc(16px+env(safe-area-inset-bottom))] max-md:px-4">
            <Button size="lg" onClick={step === "choose" ? start : () => setStep("choose")} disabled={upgrade.isPending}>
              {step === "choose" ? `Bayar ${rupiah(total)}` : "Ganti cara bayar"}
            </Button>
            <span className="text-center text-xs text-zinc-400">
              Langganan bisa dihentikan kapan saja dari halaman ini.
            </span>
            <span className="text-center text-xs text-zinc-400">
              Simulasi: belum ada payment gateway, jadi tidak ada uang yang ditarik.
            </span>
          </div>
        )}
      </aside>
    </>
  );
}
