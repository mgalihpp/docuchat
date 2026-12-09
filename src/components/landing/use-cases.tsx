"use client";

import { useRef, useState } from "react";

import { USES } from "./data";
import { Icon } from "./ui";

const CARD = 420;
const GAP = 16;

export function UseCases() {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (i: number) => {
    const next = Math.max(0, Math.min(USES.length - 1, i));
    setIndex(next);
    scroller.current?.scrollTo({ left: next * (CARD + GAP), behavior: "smooth" });
  };

  const arrow = "grid size-11 place-items-center rounded-full border border-black/[0.12] bg-white transition-opacity";

  return (
    <>
      <div className="mx-auto flex max-w-[1240px] items-end justify-between gap-6 px-4 md:px-6">
        <h2 className="h2 rv max-w-[640px]">Dipakai untuk dokumen apa saja yang panjang.</h2>
        <span className="hidden gap-2.5 md:flex">
          <button
            type="button"
            aria-label="Sebelumnya"
            disabled={index === 0}
            onClick={() => go(index - 1)}
            className={`${arrow} cursor-pointer disabled:opacity-35`}
          >
            <Icon d="M19 12H5M11 6l-6 6 6 6" />
          </button>
          <button
            type="button"
            aria-label="Berikutnya"
            disabled={index >= USES.length - 1}
            onClick={() => go(index + 1)}
            className={`${arrow} cursor-pointer disabled:opacity-35`}
          >
            <Icon d="M5 12h14M13 6l6 6-6 6" />
          </button>
        </span>
      </div>

      <div
        ref={scroller}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / (CARD + GAP)))}
        className="mx-auto mt-10 flex max-w-[1240px] snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-5 [scrollbar-width:none] md:px-6 [&::-webkit-scrollbar]:hidden"
        style={{ scrollPaddingInline: 24 }}
      >
        {USES.map((u) => (
          <article
            key={u.title}
            className="grid h-[440px] w-[min(420px,86vw)] flex-none snap-start grid-cols-[72px_1fr] overflow-hidden rounded-2xl border border-black/[0.06] shadow-[0_10px_30px_rgba(0,0,0,.08)] md:grid-cols-[96px_1fr]"
          >
            <div
              role="img"
              aria-label={`Ilustrasi ${u.title}`}
              className="bg-[#ddd] bg-cover"
              style={{ backgroundImage: `url(${u.img})`, backgroundPosition: u.pos }}
            />
            <div className="flex flex-col gap-1 bg-white p-5 text-sm">
              <span className="mb-2.5 flex h-8 items-center rounded-lg bg-[#F6F5F4] px-2.5 text-[13px] text-black/40">
                Tanya soal {u.folder}
              </span>
              <h3 className="mb-1 text-[22px] font-bold leading-7 tracking-[-0.4px]">{u.title}</h3>
              <span className="mut pb-0.5 pt-2 text-xs">File</span>
              {u.files.map((f) => (
                <span key={f} className="flex items-center gap-2 py-[5px]">
                  <Icon d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5" size={14} stroke="rgba(0,0,0,.45)" />
                  <span className="truncate">{f}</span>
                </span>
              ))}
              <span className="mut pb-0.5 pt-3 text-xs">Sering ditanya</span>
              {u.qs.map((q) => (
                <span key={q} className="flex items-center gap-2 py-[5px]">
                  <Icon d="M21 12a8 8 0 0 1-12 7l-5 1 1-4a8 8 0 1 1 16-4z" size={14} stroke="#4F46E5" />
                  {q}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
