"use client";

import { Fragment, useEffect, useState } from "react";

import { cx } from "@/components/ui/cx";

type Token = { kind: "word"; text: string; bold: boolean } | { kind: "cite"; n: number };
type Block = { list: "ul" | "ol" | null; tokens: Token[] };

const INLINE = /(\*\*[^*]+\*\*|\[\d+(?:\s*,\s*\d+)*\])/g;

/** Markdown ringan: paragraf, daftar (- / 1.), **tebal**, dan sitasi [n]. */
export function parseAnswer(text: string): Block[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      let list: Block["list"] = null;
      if (/^[-*•]\s+/.test(line)) {
        list = "ul";
        line = line.replace(/^[-*•]\s+/, "");
      } else if (/^\d+[.)]\s+/.test(line)) {
        list = "ol";
        line = line.replace(/^\d+[.)]\s+/, "");
      }
      line = line.replace(/^#+\s+/, "");
      const tokens: Token[] = [];
      for (const part of line.split(INLINE)) {
        if (!part) continue;
        const cite = part.match(/^\[(\d+(?:\s*,\s*\d+)*)\]$/);
        if (cite) {
          for (const n of cite[1]!.split(",")) tokens.push({ kind: "cite", n: Number(n.trim()) });
          continue;
        }
        const bold = part.startsWith("**") && part.endsWith("**");
        for (const w of (bold ? part.slice(2, -2) : part).split(/\s+/)) if (w) tokens.push({ kind: "word", text: w, bold });
      }
      return { list, tokens };
    });
}

export const plainAnswer = (text: string) =>
  text
    .replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, "")
    .replace(/\*\*/g, "")
    .trim();

/** Jumlah token yang tampil; naik bertahap kalau `animate`. */
export function useReveal(total: number, animate: boolean, onDone?: () => void) {
  const [n, setN] = useState(animate ? 0 : total);
  const [prev, setPrev] = useState({ animate, total });
  if (prev.animate !== animate || prev.total !== total) {
    setPrev({ animate, total });
    setN(animate ? 0 : total);
  }
  useEffect(() => {
    if (!animate) return;
    // 70ms per kata, tapi jawaban panjang tetap selesai dalam ±6 detik.
    const step = Math.max(1, Math.ceil(total / 85));
    const id = setInterval(() => {
      setN((x) => {
        const next = Math.min(total, x + step);
        if (next >= total) clearInterval(id);
        return next;
      });
    }, 70);
    return () => clearInterval(id);
  }, [animate, total]);
  const done = n >= total;
  useEffect(() => {
    if (done && animate) onDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  return { n, done };
}

export function AnswerText({
  blocks,
  shown,
  activeCite,
  onCite,
  mobile,
}: {
  blocks: Block[];
  shown: number;
  activeCite: number | null;
  onCite: (n: number) => void;
  mobile?: boolean;
}) {
  let i = 0;
  const groups: { list: Block["list"]; blocks: Block[] }[] = [];
  for (const b of blocks) {
    const last = groups.at(-1);
    if (last && b.list && last.list === b.list) last.blocks.push(b);
    else groups.push({ list: b.list, blocks: [b] });
  }

  const renderTokens = (tokens: Token[]) =>
    tokens.map((t, k) => {
      const idx = i++;
      if (idx >= shown) return null;
      if (t.kind === "cite")
        return (
          <button
            key={k}
            type="button"
            onClick={() => onCite(t.n)}
            aria-label={`Buka sumber ${t.n}`}
            className={cx(
              "a-word mx-0.5 inline-grid cursor-pointer place-items-center rounded-md px-1.5 align-[1px] font-mono font-semibold text-indigo-700 transition-[transform,background-color] duration-150 hover:-translate-y-px hover:bg-indigo-100",
              mobile ? "h-[26px] min-w-7 rounded-lg text-xs" : "h-[22px] min-w-[22px] text-[11px]",
              activeCite === t.n ? "bg-indigo-200" : "bg-indigo-50",
            )}
          >
            {t.n}
          </button>
        );
      return (
        <Fragment key={k}>
          <span className={cx("a-word", t.bold && "font-semibold text-zinc-900")}>{t.text}</span>{" "}
        </Fragment>
      );
    });

  return (
    <div className={cx("flex flex-col gap-3 text-zinc-800", mobile ? "text-base leading-[1.65]" : "text-[15px] leading-[1.75]")}>
      {groups.map((g, gi) => {
        if (!g.list)
          return g.blocks.map((b, bi) => {
            const start = i;
            const content = renderTokens(b.tokens);
            return start < shown ? (
              <p key={`${gi}-${bi}`} className="m-0">
                {content}
              </p>
            ) : null;
          });
        const List = g.list;
        const start = i;
        const items = g.blocks.map((b, bi) => {
          const s = i;
          const content = renderTokens(b.tokens);
          return s < shown ? <li key={bi}>{content}</li> : null;
        });
        return start < shown ? (
          <List key={gi} className={cx("m-0 flex flex-col gap-1.5 pl-5", List === "ul" ? "list-disc" : "list-decimal")}>
            {items}
          </List>
        ) : null;
      })}
    </div>
  );
}

export const countTokens = (blocks: Block[]) => blocks.reduce((s, b) => s + b.tokens.length, 0);
