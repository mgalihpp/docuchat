"use client";

import { useEffect, useRef, useState } from "react";

import { cx } from "@/components/ui/cx";

const SLIDES = [
  {
    title: "Tanya seperti ke rekan kerja",
    sub: "Ketik pertanyaan pakai bahasa sehari-hari. Jawabannya langsung, tanpa perlu membaca ulang semua halaman.",
  },
  {
    title: "Cek sendiri di halaman aslinya",
    sub: "Setiap jawaban punya nomor sumber. Klik nomornya, kalimat aslinya langsung ditandai.",
  },
  {
    title: "Hasil scan juga bisa",
    sub: "Surat bertanda tangan atau dokumen fotokopian tetap bisa kamu tanya.",
  },
];
const INTERVAL = 4500;

const Cite = ({ small }: { small?: boolean }) => (
  <span
    className={cx(
      "inline-grid place-items-center rounded-md bg-indigo-50 font-mono font-semibold text-indigo-700",
      small ? "h-5 min-w-5 text-[11px]" : "h-[22px] min-w-[22px] text-[11px]",
    )}
  >
    1
  </span>
);

function SlideArt({ i, small }: { i: number; small: boolean }) {
  if (i === 0)
    return (
      <div className={cx("flex w-full flex-col gap-2.5", small ? "max-w-[310px]" : "max-w-[420px] gap-3")}>
        <span
          className={cx(
            "a-bubble max-w-[82%] self-end rounded-[18px_18px_4px_18px] bg-zinc-900 text-zinc-50",
            small ? "px-3.5 py-[11px] text-sm leading-[1.45]" : "px-4 py-3 text-[15px] leading-[1.45]",
          )}
        >
          Cuti melahirkan dapat berapa lama?
        </span>
        <span
          className={cx(
            "a-bubble max-w-[90%] self-start rounded-[18px_18px_18px_4px] bg-white shadow-[0_10px_30px_rgba(79,70,229,.12)] [animation-delay:.35s]",
            small ? "px-3.5 py-3 text-sm leading-[1.55]" : "px-4 py-3.5 text-[15px] leading-[1.6]",
          )}
        >
          3 bulan, dibagi 1,5 bulan sebelum dan 1,5 bulan sesudah melahirkan <Cite small={small} />
        </span>
        <span className="a-bubble flex gap-2 self-start [animation-delay:.7s]">
          {["Cuti haid?", "Cuti tahunan?"].map((t) => (
            <span
              key={t}
              className={cx(
                "rounded-full border border-indigo-100 bg-white text-indigo-700",
                small ? "px-2.5 py-1.5 text-xs" : "px-3 py-[7px] text-[13px]",
              )}
            >
              {t}
            </span>
          ))}
        </span>
      </div>
    );
  if (i === 1)
    return (
      <div className={cx("relative", small ? "h-[240px] w-[210px]" : "h-[300px] w-[260px]")}>
        <div className="absolute inset-0 -translate-x-[18px] -rotate-[5deg] rounded-xl bg-indigo-100" />
        <div
          className={cx(
            "absolute inset-0 flex flex-col rounded-xl bg-white font-serif leading-[1.6] text-zinc-600 shadow-[0_20px_50px_rgba(79,70,229,.18)]",
            small ? "gap-2 px-4 py-[18px] text-[11px]" : "gap-[9px] px-5 py-[22px] text-xs",
          )}
        >
          <span className="font-mono text-[10px] font-medium text-zinc-400">HALAMAN 22</span>
          <b className={cx("font-sans font-semibold text-zinc-900", small ? "text-xs" : "text-[13px]")}>
            Pasal 14. Cuti melahirkan
          </b>
          {["92%", "76%"].map((w) => (
            <span key={w} className="h-1.5 rounded bg-zinc-100" style={{ width: w }} />
          ))}
          <span className="mark-loop rounded px-[3px] py-0.5 text-zinc-900">
            1,5 bulan sebelum dan 1,5 bulan sesudah melahirkan
          </span>
          {["84%", "62%", "88%", "70%"].slice(0, small ? 3 : 4).map((w) => (
            <span key={w} className="h-1.5 rounded bg-zinc-100" style={{ width: w }} />
          ))}
        </div>
        <span
          className={cx(
            "a-bubble absolute rounded-[10px] bg-indigo-600 font-mono text-xs font-semibold text-white shadow-[0_8px_20px_rgba(79,70,229,.35)] [animation-delay:.3s]",
            small ? "top-6 -right-[26px] px-2.5 py-1.5" : "top-[30px] -right-9 px-3 py-[7px]",
          )}
        >
          1 · hal. 22
        </span>
      </div>
    );
  return (
    <div
      className={cx(
        "relative overflow-hidden bg-zinc-900 shadow-[0_20px_50px_rgba(24,24,27,.25)]",
        small ? "h-[240px] w-[220px] rounded-[20px] p-4" : "h-[300px] w-[270px] rounded-[22px] p-[18px]",
      )}
    >
      <div className="flex size-full -rotate-3 flex-col gap-2 rounded-md bg-stone-200 p-4">
        <span className="h-1.5 w-[60%] rounded-sm bg-stone-400" />
        {["92%", "80%", "88%", "70%"].map((w) => (
          <span key={w} className="h-[5px] rounded-sm bg-[#C9C5C1]" style={{ width: w }} />
        ))}
        <span className="mt-auto font-serif text-[15px] italic text-stone-500">ttd. Direksi</span>
      </div>
      <span className="a-scan absolute inset-x-3.5 h-0.5 bg-indigo-400 shadow-[0_0_16px_4px_rgba(129,140,248,.6)]" />
      <span className="a-bubble absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-3.5 py-[7px] text-[13px] font-medium [animation-delay:.4s]">
        Terbaca 14 halaman
      </span>
    </div>
  );
}

/** Carousel perkenalan: geser otomatis tiap 4,5 detik, bisa di-swipe dan dipilih lewat titik. */
export function AuthCarousel({ small = false, className }: { small?: boolean; className?: string }) {
  const [i, setI] = useState(0);
  const [tick, setTick] = useState(0);
  const startX = useRef<number | null>(null);

  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % SLIDES.length), INTERVAL);
    return () => clearInterval(t);
  }, [tick]);

  const go = (n: number) => {
    setI((n + SLIDES.length) % SLIDES.length);
    setTick((t) => t + 1);
  };
  const slide = SLIDES[i]!;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Kenalan dengan DocuChat"
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current == null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
      }}
      className={cx("flex touch-pan-y select-none flex-col justify-center", small ? "gap-[22px]" : "gap-9", className)}
    >
      <div key={i} className={cx("a-carousel relative grid place-items-center", small ? "h-[250px]" : "h-80")}>
        <SlideArt i={i} small={small} />
      </div>
      <div className={cx("flex flex-col text-center", small ? "min-h-24 gap-2" : "min-h-[100px] gap-2.5")}>
        <h2
          key={`t${i}`}
          className={cx(
            "a-in m-0 font-semibold tracking-[-0.03em]",
            small ? "text-[26px] leading-[1.15]" : "text-[28px]",
          )}
        >
          {slide.title}
        </h2>
        <p
          key={`p${i}`}
          className={cx(
            "a-in mx-auto text-zinc-600 [animation-delay:.08s]",
            small ? "max-w-[300px] text-[15px] leading-normal" : "max-w-[380px] leading-[1.6]",
          )}
        >
          {slide.sub}
        </p>
      </div>
      <div role="tablist" aria-label="Pilih slide" className="flex justify-center gap-0.5">
        {SLIDES.map((_, k) => {
          const on = k === i;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={on}
              aria-label={`Slide ${k + 1}`}
              onClick={() => go(k)}
              className="grid h-8 w-9 cursor-pointer place-items-center"
            >
              <span
                className={cx(
                  "relative block h-2 overflow-hidden rounded transition-[width] duration-300 ease-[var(--ease-out-soft)]",
                  on ? "w-6 bg-indigo-200" : "w-2 bg-zinc-300",
                )}
              >
                {on && <span key={`${i}-${tick}`} className="a-timer absolute inset-0 rounded bg-indigo-600" />}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
