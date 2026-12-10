"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { useUser } from "@/components/app/session";
import { IconChevronLeft } from "@/components/ui/icons";
import { Button, Logo } from "@/components/ui/primitives";
import { rupiah, TAX_RATE } from "@/lib/plans";
import { useTRPC } from "@/trpc/react";

export function Receipt({ id }: { id: string }) {
  const user = useUser();
  const trpc = useTRPC();
  const { data, isPending } = useQuery(trpc.account.invoices.queryOptions());
  const inv = data?.find((v) => v.id === id);
  // Dihitung dari jumlah yang tercatat, bukan harga sekarang, supaya bukti lama tetap benar.
  const base = inv ? Math.round(inv.amount / (1 + TAX_RATE)) : 0;

  return (
    <div className="flex min-h-dvh flex-col items-center bg-zinc-50 px-4 py-6 print:bg-white print:p-0">
      <div className="flex w-full max-w-[560px] items-center gap-2 pb-4 print:hidden">
        <Link href="/billing" className="flex h-11 items-center gap-1.5 rounded-lg pr-2 text-sm text-zinc-600 hover:text-zinc-900">
          <IconChevronLeft size={16} />
          Paket dan tagihan
        </Link>
        <Button className="ml-auto max-md:h-11" onClick={() => window.print()} disabled={!inv}>
          Simpan sebagai PDF
        </Button>
      </div>

      {isPending ? (
        <div className="h-[420px] w-full max-w-[560px] animate-pulse rounded-2xl bg-zinc-100" />
      ) : !inv ? (
        <p className="m-0 py-16 text-center text-zinc-500">Bukti pembayaran ini tidak ditemukan.</p>
      ) : (
        <article className="a-in flex w-full max-w-[560px] flex-col gap-6 rounded-2xl border border-zinc-200 bg-white p-8 max-md:p-5 print:border-0 print:p-0">
          <header className="flex items-start justify-between gap-4">
            <Logo href="/documents" />
            <span className="text-right text-[13px] text-zinc-500">
              Bukti pembayaran
              <br />
              <span className="font-mono text-zinc-900">#{inv.id.slice(0, 8).toUpperCase()}</span>
            </span>
          </header>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-zinc-500">Tanggal</dt>
            <dd className="m-0">
              {inv.createdAt.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
            </dd>
            <dt className="text-zinc-500">Ditagihkan ke</dt>
            <dd className="m-0">
              {user.name}
              <br />
              <span className="text-zinc-500">{user.email}</span>
            </dd>
            <dt className="text-zinc-500">Dibayar lewat</dt>
            <dd className="m-0">{inv.method}</dd>
          </dl>
          <div className="flex flex-col gap-2 rounded-xl bg-zinc-50 p-4 text-sm">
            <span className="flex justify-between">
              <span>DocuChat Pro, {inv.period === "yearly" ? "1 tahun" : "1 bulan"}</span>
              <span>{rupiah(base)}</span>
            </span>
            <span className="flex justify-between text-zinc-500">
              <span>PPN 11%</span>
              <span>{rupiah(inv.amount - base)}</span>
            </span>
            <span className="flex justify-between border-t border-zinc-200 pt-2 font-semibold">
              <span>Total</span>
              <span>{rupiah(inv.amount)}</span>
            </span>
          </div>
          <p className="m-0 text-xs text-zinc-400">
            Pembayaran simulasi. Belum ada payment gateway, jadi tidak ada uang yang ditarik.
          </p>
        </article>
      )}
    </div>
  );
}
