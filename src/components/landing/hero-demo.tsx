"use client";

import { useEffect, useState } from "react";

import { DOCK } from "./data";
import { Cite } from "./ui";

const BARS = ["92%", "74%", "86%", "64%", "80%", "52%"];

/** Mockup aplikasi di hero: siklus "membaca → mencari → jawaban + sumber". */
export function HeroDemo() {
  const [k, setK] = useState(4);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = setInterval(() => setK((v) => v + 1), 1600);
    return () => clearInterval(id);
  }, []);

  const p = k % 8;
  const ready = p >= 3;
  const status = p < 2 ? "Membaca PKB-2026.pdf" : "Mencari di 86 halaman";

  return (
    <div
      className="up relative h-[560px] overflow-hidden rounded-2xl md:h-[640px]"
      style={{
        animationDelay: ".3s",
        background:
          "radial-gradient(60% 70% at 12% 20%, #F59E0B 0, rgba(245,158,11,0) 60%), radial-gradient(50% 60% at 88% 10%, #EF4444 0, rgba(239,68,68,0) 60%), radial-gradient(70% 80% at 70% 100%, #4F46E5 0, rgba(79,70,229,0) 65%), radial-gradient(60% 70% at 20% 100%, #10B981 0, rgba(16,185,129,0) 60%), #1E293B",
      }}
    >
      <div className="win absolute inset-x-3 bottom-0 top-8 grid grid-cols-1 overflow-hidden rounded-b-none md:inset-x-16 md:top-14 lg:grid-cols-[240px_1fr] xl:grid-cols-[240px_1fr_330px]">
        {/* sidebar */}
        <div className="hidden flex-col gap-0.5 border-r border-black/[0.06] bg-[#F9F8F7] px-2.5 py-3.5 text-sm text-black/65 lg:flex">
          <span className="flex gap-1.5 px-1.5 pb-3">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2.5 rounded-full bg-[#E3E2DF]" />
            ))}
          </span>
          <span className="flex items-center gap-2 rounded-md px-2 py-1.5 text-black/40">Cari atau tanya</span>
          <span className="px-2 pb-1 pt-3.5 text-xs text-black/40">Folder HR</span>
          <span className="rounded-md bg-black/5 px-2 py-1.5 font-medium text-black">PKB-2026.pdf</span>
          <span className="px-2 py-1.5">Peraturan-Perusahaan.pdf</span>
          <span className="px-2 py-1.5">Kontrak-PKWT.docx</span>
          <span className="px-2 py-1.5">SOP-Cuti.pdf</span>
          <span className="px-2 pb-1 pt-3.5 text-xs text-black/40">Chat terakhir</span>
          <span className="px-2 py-1.5">Masa percobaan</span>
          <span className="px-2 py-1.5">Lembur di hari libur</span>
          <span className="px-2 py-1.5">Cuti melahirkan</span>
        </div>

        {/* chat */}
        <div className="flex flex-col gap-4 p-5 text-left md:gap-[18px] md:px-9 md:py-8">
          <span className="text-2xl font-bold tracking-[-0.8px] md:text-[30px] md:leading-9">Masa percobaan</span>
          <span className="max-w-[85%] self-end rounded-[14px] bg-[#F6F5F4] px-3.5 py-2.5 text-[15px] leading-normal md:max-w-[80%]">
            Berapa lama masa percobaan karyawan baru? Gajinya boleh di bawah UMR?
          </span>
          <div className="relative h-[150px] text-[15px] leading-[1.7]">
            <div
              className="fd absolute inset-0 flex flex-col gap-2.5"
              style={{ opacity: ready ? 0 : 1 }}
              aria-hidden={ready}
            >
              <span className="flex items-center gap-2.5 text-black/55">
                <span className="spin size-3.5 rounded-full border-2 border-[#4F46E5] border-r-transparent" />
                {status}
              </span>
              <span className="h-2.5 w-[88%] rounded-[5px] bg-[#F1F0EE]" />
              <span className="h-2.5 w-[70%] rounded-[5px] bg-[#F1F0EE]" />
              <span className="h-2.5 w-[78%] rounded-[5px] bg-[#F1F0EE]" />
            </div>
            <div
              className="fd absolute inset-0 flex flex-col gap-2.5"
              style={{ opacity: ready ? 1 : 0, transform: `translateY(${ready ? 0 : 8}px)` }}
              aria-hidden={!ready}
            >
              <span>
                Paling lama <b>3 bulan</b>, dan hanya untuk karyawan tetap <Cite n={1} />. Selama masa percobaan, gaji
                tetap tidak boleh di bawah upah minimum <Cite n={2} />.
              </span>
              <span className="flex flex-wrap gap-2 text-[13px] text-black/60">
                <span className="rounded-md bg-[#F6F5F4] px-2.5 py-1">1 · Pasal 8, hal. 12</span>
                <span className="rounded-md bg-[#F6F5F4] px-2.5 py-1">2 · Pasal 9, hal. 13</span>
              </span>
            </div>
          </div>
          <div className="mb-24 mt-auto flex h-12 items-center rounded-xl border border-black/10 px-4 text-[15px] text-black/40 shadow-[0_2px_8px_rgba(0,0,0,.04)] md:mb-[110px]">
            Tanya soal PKB-2026.pdf
            <span className="caret ml-0.5 h-[18px] w-[1.5px] bg-black" />
          </div>
        </div>

        {/* sumber */}
        <div className="hidden flex-col gap-2.5 border-l border-black/[0.06] bg-[#FCFBFA] px-6 py-7 text-left text-xs leading-[1.7] text-black/45 xl:flex">
          <span className="flex justify-between text-xs font-semibold">
            <span>Sumber 1 dari 2</span>
            <span className="text-[#4338CA]">Hal. 12</span>
          </span>
          <b className="text-sm text-black">Pasal 8. Masa percobaan</b>
          <span className="h-[7px] w-[92%] rounded bg-[#EFEEEC]" />
          <span className="h-[7px] w-[74%] rounded bg-[#EFEEEC]" />
          <span className="mk mk-anim px-1 py-0.5 text-[13px] text-black">
            (1) Masa percobaan paling lama 3 (tiga) bulan dan hanya berlaku bagi pekerja tetap.
          </span>
          {BARS.slice(2).map((w, i) => (
            <span key={i} className="h-[7px] rounded bg-[#EFEEEC]" style={{ width: w }} />
          ))}
        </div>
      </div>

      {/* dock */}
      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2 rounded-[20px] bg-white/85 p-2.5 shadow-[0_16px_40px_rgba(0,0,0,.18)] backdrop-blur-[12px] md:bottom-8 md:gap-3">
        {DOCK.map((d) => (
          <span
            key={d.k}
            className="relative grid size-11 place-items-center rounded-[13px] text-[11px] font-bold md:size-[52px]"
            style={{ background: d.bg, color: d.c }}
          >
            {d.k}
            <span
              className="absolute -bottom-[7px] size-1 rounded-full"
              style={{ background: d.active ? "rgba(0,0,0,.5)" : "transparent" }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}
