"use client";

import { useState } from "react";

import { FEATURE_TABS } from "./data";
import { Icon } from "./ui";

export function Features() {
  const [tab, setTab] = useState(0);

  return (
    <>
      <div role="tablist" aria-label="Fitur" className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
        {FEATURE_TABS.map((t, i) => {
          const sel = tab === i;
          return (
            <button
              key={t.label}
              type="button"
              role="tab"
              id={`tab-${i}`}
              aria-selected={sel}
              aria-controls={`panel-${i}`}
              onClick={() => setTab(i)}
              className="tile flex min-h-[44px] cursor-pointer flex-col gap-3.5 rounded-xl border p-4 text-left text-base font-semibold md:p-5 md:text-[17px]"
              style={{
                background: sel ? "#fff" : "#F6F5F4",
                borderColor: sel ? "rgba(0,0,0,.12)" : "transparent",
                boxShadow: sel ? "0 4px 14px rgba(0,0,0,.06)" : "none",
              }}
            >
              <Icon d={t.icon} size={20} stroke="#4F46E5" sw={2.2} />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="relative mt-4 h-[640px] overflow-hidden rounded-2xl md:h-[600px]">
        {FEATURE_TABS.map((t, i) => {
          const sel = tab === i;
          return (
            <div
              key={t.label}
              id={`panel-${i}`}
              role="tabpanel"
              aria-labelledby={`tab-${i}`}
              hidden={!sel}
              className="fd absolute inset-0"
              style={{ background: t.bg, opacity: sel ? 1 : 0, visibility: sel ? "visible" : "hidden" }}
            >
              <div
                className="win fd absolute inset-3 grid grid-rows-[auto_1fr] overflow-hidden md:inset-10 md:grid-cols-[360px_1fr] md:grid-rows-none"
                style={{ transform: `translateY(${sel ? 0 : 24}px)` }}
              >
                <div className="flex flex-col gap-4 border-b border-black/[0.08] bg-[#FBFBFA] p-5 text-sm leading-[1.55] md:gap-[18px] md:border-b-0 md:border-r md:p-6">
                  <span className="text-[13px] font-semibold text-black/55">Chat</span>
                  <span className="flex gap-2.5">
                    <span className="grid size-7 flex-none place-items-center rounded-full bg-[#E9E7E4] text-xs font-semibold">
                      R
                    </span>
                    <span>
                      <b className="block">Rina</b>
                      {t.q}
                    </span>
                  </span>
                  <span className="flex gap-2.5">
                    <span className="grid size-7 flex-none place-items-center rounded-lg bg-black">
                      <Icon d="M14 3H7a2 2 0 0 0-2 2v14h12V8z" size={14} stroke="#fff" sw={2.6} />
                    </span>
                    <span>
                      <b className="block">DocuChat</b>
                      {t.a}
                    </span>
                  </span>
                  <span className="mt-auto hidden h-11 items-center justify-between rounded-[10px] border border-black/10 bg-white pl-3.5 pr-2 text-black/40 md:flex">
                    Tanya soal dokumenmu
                    <span className="grid size-7 place-items-center rounded-lg bg-black">
                      <Icon d="M12 19V5M5 12l7-7 7 7" size={14} stroke="#fff" sw={2.6} />
                    </span>
                  </span>
                </div>
                <div className="min-w-0 overflow-hidden p-5 md:px-9 md:py-7">
                  <span className="block text-2xl font-bold tracking-[-0.8px] md:text-[28px] md:leading-[34px]">
                    {t.title}
                  </span>
                  <span className="my-3 hidden gap-4 text-[13px] text-black/55 md:flex">
                    <span className="font-medium text-black">{t.cols[0]}</span>
                    <span>{t.cols[1]}</span>
                    <span>{t.cols[2]}</span>
                  </span>
                  <div className="mt-3 md:mt-0">
                    {t.rows.map((r) => (
                      <span
                        key={r[0]}
                        className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 border-t border-black/[0.06] py-2.5 text-sm md:grid-cols-[1fr_96px_1.1fr] md:py-[11px]"
                      >
                        <span>{r[0]}</span>
                        <span className="justify-self-start rounded bg-[#E0E7FF] px-2 py-px text-xs text-[#4338CA]">
                          {r[1]}
                        </span>
                        <span className="mut col-span-2 md:col-span-1">{r[2]}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
