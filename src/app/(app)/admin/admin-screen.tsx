"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import type { Outputs } from "@/components/app/types";
import { cx } from "@/components/ui/cx";
import { IconChevronLeft } from "@/components/ui/icons";
import { useTRPC } from "@/trpc/react";

type Overview = Outputs["admin"]["overview"];

const num = (n: number) => n.toLocaleString("id-ID");
const pct = (part: number, whole: number, digits = 0) =>
  `${((part / whole) * 100).toLocaleString("id-ID", { maximumFractionDigits: digits })}%`;
const shortDate = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });

const GOOD = "text-green-700";
const BAD = "text-amber-700";
const MUTED = "text-zinc-500";

function kpis(o: Overview) {
  const change =
    o.activeUsersPrev === 0
      ? { d: "belum ada data minggu lalu", c: MUTED }
      : o.activeUsers === o.activeUsersPrev
        ? { d: "sama dengan minggu lalu", c: MUTED }
        : {
            d: `${o.activeUsers > o.activeUsersPrev ? "naik" : "turun"} ${pct(Math.abs(o.activeUsers - o.activeUsersPrev), o.activeUsersPrev)} dari minggu lalu`,
            c: o.activeUsers > o.activeUsersPrev ? GOOD : BAD,
          };
  return [
    { t: "Pengguna aktif", v: num(o.activeUsers), ...change },
    {
      t: "Dokumen diupload",
      v: num(o.documents),
      d: o.documents ? `${pct(o.failedDocuments, o.documents, 1)} gagal dibaca` : "belum ada upload",
      c: MUTED,
    },
    {
      t: "Pertanyaan",
      v: num(o.questions),
      d:
        o.avgLatencyMs === null
          ? "belum ada data waktu jawab"
          : `rata-rata ${(o.avgLatencyMs / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} detik sampai jawaban muncul`,
      c: MUTED,
    },
    {
      t: "Dinilai membantu",
      v: o.rated ? pct(o.helpful, o.rated) : "-",
      d: o.rated ? `dari ${num(o.rated)} penilaian, sepanjang waktu` : "belum ada penilaian",
      c: o.rated && o.helpful / o.rated >= 0.8 ? GOOD : MUTED,
    },
  ];
}

const SECTIONS = [
  { href: "#ringkasan", label: "Ringkasan" },
  { href: "#penilaian", label: "Penilaian jawaban" },
  { href: "#gagal", label: "Dokumen gagal" },
];

const CARD = "rounded-[14px] border border-zinc-200 bg-white p-5";

export function AdminScreen() {
  const trpc = useTRPC();
  const { data, isPending, isError } = useQuery(trpc.admin.overview.queryOptions());

  return (
    <div className="flex min-h-dvh bg-zinc-50 md:h-dvh">
      <aside className="hidden w-[220px] shrink-0 flex-col gap-0.5 border-r border-zinc-200 bg-white px-2.5 py-3.5 text-sm md:flex">
        <span className="px-2.5 pt-1.5 pb-3.5 font-semibold">
          DocuChat <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-normal text-amber-800">Tim internal</span>
        </span>
        <nav aria-label="Bagian dasbor" className="flex flex-col gap-0.5">
          {SECTIONS.map((s, i) => (
            <a
              key={s.href}
              href={s.href}
              className={cx("flex h-9 items-center rounded-lg px-2.5 transition-colors hover:bg-zinc-100", i === 0 && "bg-zinc-100 font-medium")}
            >
              {s.label}
            </a>
          ))}
        </nav>
        <Link href="/documents" className="mt-auto flex h-10 items-center gap-2 rounded-lg px-2.5 text-zinc-600 hover:bg-zinc-100">
          <IconChevronLeft size={16} />
          Kembali ke aplikasi
        </Link>
      </aside>

      <main id="ringkasan" className="flex min-w-0 flex-1 flex-col gap-5 overflow-auto px-4 pt-4 pb-12 md:px-8 md:pt-7">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/documents"
            aria-label="Kembali ke aplikasi"
            className="-ml-2 grid size-11 place-items-center rounded-lg text-zinc-700 active:bg-zinc-100 md:hidden"
          >
            <IconChevronLeft size={22} />
          </Link>
          <h1 className="m-0 mr-auto text-[22px] font-semibold tracking-[-0.02em]">Ringkasan</h1>
          <span className="flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm">7 hari terakhir</span>
        </div>

        {isError && <p className="m-0 text-sm text-red-700">Data gagal dimuat. Muat ulang halaman.</p>}
        {isPending && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[118px] animate-pulse rounded-[14px] bg-zinc-200/60" />
            ))}
          </div>
        )}
        {data && <Dashboard data={data} />}
      </main>
    </div>
  );
}

function Dashboard({ data }: { data: Overview }) {
  const max = Math.max(1, ...data.days.map((d) => d.questions));
  const total = data.days.reduce((s, d) => s + d.questions, 0);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis(data).map((k, i) => (
          <div
            key={k.t}
            className="a-in flex flex-col gap-1.5 rounded-[14px] border border-zinc-200 bg-white p-4 [--in-y:8px] md:p-[18px]"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="text-[13px] text-zinc-500">{k.t}</span>
            <b className="text-[22px] font-semibold tracking-[-0.02em] tabular-nums md:text-[28px]">{k.v}</b>
            <span className={cx("text-[13px]", k.c)}>{k.d}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className={cx(CARD, "flex flex-col gap-3.5")}>
          <div className="flex justify-between gap-3">
            <h2 className="m-0 text-[15px] font-semibold">Pertanyaan per hari</h2>
            <span className="text-[13px] text-zinc-500">Total {num(total)}</span>
          </div>
          <div className="flex h-[180px] items-end gap-2 border-b border-zinc-200 px-1 md:gap-3.5">
            {data.days.map((d, i) => (
              <div key={d.date.toISOString()} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="font-mono text-[11px] font-medium text-zinc-500">{num(d.questions)}</span>
                <div
                  className="a-grow-y w-full rounded-t-md bg-zinc-900"
                  style={{ height: `${(d.questions / max) * 140}px`, animationDelay: `${i * 60}ms` }}
                />
              </div>
            ))}
          </div>
          <div className="flex gap-2 px-1 md:gap-3.5">
            {data.days.map((d) => (
              <span key={d.date.toISOString()} className="flex-1 text-center text-xs text-zinc-400">
                {d.date.toLocaleDateString("id-ID", { weekday: "short" })}
              </span>
            ))}
          </div>
        </section>

        <section id="penilaian" className={cx(CARD, "flex scroll-mt-4 flex-col gap-2.5")}>
          <h2 className="m-0 mb-1 text-[15px] font-semibold">Jawaban yang dinilai kurang tepat</h2>
          {data.badAnswers.length === 0 && <p className="m-0 text-sm text-zinc-500">Belum ada jawaban yang dinilai kurang tepat.</p>}
          {data.badAnswers.map((r) => (
            <div key={r.id} className="flex flex-col gap-1 rounded-[10px] bg-zinc-50 p-3 text-[13px]">
              <b className="text-sm font-medium">&ldquo;{r.conversationTitle}&rdquo;</b>
              <span className="line-clamp-2 text-zinc-500">{r.answer}</span>
              <span className="text-zinc-400">
                {r.documentName ?? "Percakapan folder"} · {shortDate(r.createdAt)}
              </span>
            </div>
          ))}
        </section>
      </div>

      <section id="gagal" className={cx(CARD, "flex scroll-mt-4 flex-col gap-1")}>
        <h2 className="m-0 mb-2 text-[15px] font-semibold">Dokumen yang gagal dibaca</h2>
        {data.failures.length === 0 ? (
          <p className="m-0 text-sm text-zinc-500">Tidak ada dokumen yang gagal.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="text-xs text-zinc-400">
                  <th className="w-[28%] py-1.5 pr-3 font-normal">File</th>
                  <th className="w-[22%] py-1.5 pr-3 font-normal">Pengguna</th>
                  <th className="py-1.5 pr-3 font-normal">Penyebab</th>
                  <th className="w-[100px] py-1.5 font-normal">Waktu</th>
                </tr>
              </thead>
              <tbody>
                {data.failures.map((f) => (
                  <tr key={f.id} className="border-t border-zinc-100 align-top">
                    <td className="max-w-0 truncate py-2.5 pr-3" title={f.name}>
                      {f.name}
                    </td>
                    <td className="max-w-0 truncate py-2.5 pr-3 text-zinc-600" title={f.email}>
                      {f.email}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">
                        {f.error ?? "Tidak diketahui"}
                      </span>
                    </td>
                    <td className="py-2.5 text-zinc-500">{shortDate(f.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
