"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";

import { cx } from "@/components/ui/cx";
import { IconExpand, IconEye, IconX } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import type { MessageSource } from "@/server/db/schema";
import { useTRPC } from "@/trpc/react";

const OVERLAP = 200;
const CONTEXT = 420;

function useSourceContext(src: MessageSource | null) {
  const trpc = useTRPC();
  const { data, isPending } = useQuery({
    ...trpc.chat.sourceContext.queryOptions({ chunkId: src?.chunkId ?? "" }),
    enabled: !!src,
    staleTime: Infinity,
  });
  const before = data?.before ? data.before.slice(0, -OVERLAP).slice(-CONTEXT) : null;
  const after = data?.after ? data.after.slice(OVERLAP, OVERLAP + CONTEXT) : null;
  return { before, after, loading: !!src && isPending };
}

export function useOpenSource() {
  const trpc = useTRPC();
  const toast = useToast();
  const fileUrl = useMutation(trpc.document.fileUrl.mutationOptions());
  return async (src: MessageSource) => {
    const w = window.open("about:blank", "_blank");
    try {
      const { url } = await fileUrl.mutateAsync({ id: src.documentId });
      const full = src.pageStart ? `${url}#page=${src.pageStart}` : url;
      if (w) w.location.href = full;
      else window.location.href = full;
    } catch (e) {
      w?.close();
      toast(e instanceof Error ? e.message : "File tidak bisa dibuka", "error");
    }
  };
}

const pageLabel = (s: MessageSource) =>
  s.pageStart ? (s.pageEnd && s.pageEnd !== s.pageStart ? `hal. ${s.pageStart}–${s.pageEnd}` : `hal. ${s.pageStart}`) : "tanpa nomor halaman";

function Page({ src, serif = 13 }: { src: MessageSource; serif?: number }) {
  const { before, after, loading } = useSourceContext(src);
  return (
    <div
      className="flex flex-col gap-3 rounded-lg bg-white px-7 py-8 font-serif text-zinc-700 shadow-[0_1px_3px_rgba(24,24,27,.1)]"
      style={{ fontSize: serif, lineHeight: 1.75 }}
    >
      {src.pageStart && <span className="font-mono text-[11px] text-zinc-400">HALAMAN {src.pageStart}</span>}
      {loading ? (
        <span className="h-3 w-3/4 animate-pulse rounded bg-zinc-100" />
      ) : (
        before && <p className="m-0 text-zinc-500">…{before.trimStart()}</p>
      )}
      <p key={src.chunkId} className="mark m-0 rounded px-1 py-0.5 whitespace-pre-line text-zinc-900">
        {src.content}
      </p>
      {after && <p className="m-0 text-zinc-500">{after.trimEnd()}…</p>}
    </div>
  );
}

/** Panel kanan di desktop. */
export function SourceViewer({
  sources,
  active,
  onPick,
  onClose,
}: {
  sources: MessageSource[];
  active: number | null;
  onPick: (n: number) => void;
  onClose: () => void;
}) {
  const open = useOpenSource();
  const src = active ? sources[active - 1] : undefined;
  return (
    <section
      aria-label="Penampil dokumen"
      className="a-slide-x fixed inset-y-0 right-0 z-30 flex w-[min(440px,100vw)] flex-col border-l border-zinc-200 bg-white shadow-[-12px_0_40px_rgba(24,24,27,.12)] xl:static xl:z-auto xl:w-auto xl:max-w-[480px] xl:min-w-[400px] xl:flex-[1_1_400px] xl:shadow-none"
      style={{ ["--in-x" as string]: "24px" }}
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200 px-4 text-[13px]">
        {src ? (
          <>
            <b className="font-mono text-indigo-700">{active}</b>
            <span className="min-w-0 truncate font-medium">{src.documentName}</span>
            <span className="shrink-0 text-zinc-500">· {pageLabel(src)}</span>
          </>
        ) : (
          <span className="font-medium">Sumber jawaban</span>
        )}
        <span className="ml-auto shrink-0 text-xs text-zinc-500">{src && `Sumber ${active} dari ${sources.length}`}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup penampil"
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100"
        >
          <IconX size={16} />
        </button>
      </div>
      {sources.length > 1 && (
        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-zinc-100 px-4 py-2.5">
          {sources.map((s, i) => (
            <button
              key={s.chunkId}
              type="button"
              onClick={() => onPick(i + 1)}
              aria-pressed={active === i + 1}
              className={cx(
                "press flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs",
                active === i + 1 ? "border-indigo-200 bg-indigo-50 text-indigo-800" : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50",
              )}
            >
              <b className="font-mono">{i + 1}</b>
              {s.pageStart ? `hal. ${s.pageStart}` : s.documentName}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 overflow-y-auto bg-zinc-100 p-6">
        {src ? (
          <Page src={src} />
        ) : (
          <p className="m-0 text-center text-sm text-zinc-500">Klik nomor sumber di jawaban untuk melihat kalimat aslinya di sini.</p>
        )}
      </div>
      {src && (
        <div className="flex shrink-0 justify-end border-t border-zinc-200 px-4 py-3">
          <button
            type="button"
            onClick={() => void open(src)}
            className="press flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 px-3 text-[13px] font-medium hover:bg-zinc-50"
          >
            <IconEye size={15} />
            Buka file asli
          </button>
        </div>
      )}
    </section>
  );
}

type Snap = "closed" | "half" | "full";

/** Sheet sumber yang bisa ditarik di HP: tertutup, setengah, penuh. */
export function SourceSheet({
  sources,
  active,
  snap,
  onSnap,
  onPick,
  onAsk,
}: {
  sources: MessageSource[];
  active: number | null;
  snap: Snap;
  onSnap: (s: Snap) => void;
  onPick: (n: number) => void;
  onAsk: (src: MessageSource) => void;
}) {
  const open = useOpenSource();
  const [vh, setVh] = useState(844);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef(0);

  useEffect(() => {
    const set = () => setVh(window.innerHeight);
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);

  useEffect(() => {
    if (snap === "closed") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onSnap("closed");
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [snap, onSnap]);

  const top = 56;
  const height = vh - top;
  const base = { closed: height, half: height * 0.47, full: 0 }[snap];
  const y = Math.max(0, base + (drag ?? 0));
  const scrim = Math.max(0, Math.min(0.4, 0.4 * (1 - y / height)));
  const src = active ? sources[active - 1] : undefined;

  const down = (e: PointerEvent) => {
    start.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag(0);
  };
  const move = (e: PointerEvent) => drag !== null && setDrag(e.clientY - start.current);
  const up = () => {
    if (drag === null) return;
    const pos = base + drag;
    setDrag(null);
    onSnap(pos < height * 0.25 ? "full" : pos < height * 0.72 ? "half" : "closed");
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="app md:hidden">
      {snap !== "closed" && (
        <button
          type="button"
          aria-label="Tutup sumber"
          onClick={() => onSnap("closed")}
          className="a-fade fixed inset-0 z-40"
          style={{ background: `rgba(24,24,27,${scrim.toFixed(2)})` }}
        />
      )}
      <section
        aria-label="Sumber jawaban"
        aria-hidden={snap === "closed"}
        inert={snap === "closed"}
        className="fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-3xl bg-white shadow-[0_-12px_40px_rgba(24,24,27,.18)]"
        style={{
          height,
          transform: `translateY(${y}px)`,
          // Tombol bawah tetap terlihat di posisi setengah layar.
          paddingBottom: snap === "closed" ? 0 : Math.min(y, height * 0.6),
          transition: drag !== null ? "none" : "transform .42s cubic-bezier(.2,.9,.25,1), padding-bottom .42s cubic-bezier(.2,.9,.25,1)",
        }}
      >
        <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="shrink-0 cursor-grab touch-none px-5 pt-2.5 pb-3.5">
          <div className={cx("mx-auto mb-3.5 h-[5px] w-10 rounded-full bg-zinc-300", snap === "half" && drag === null && "a-bob")} />
          {src && (
            <div className="flex items-center gap-2.5">
              <span className="grid h-7 min-w-7 place-items-center rounded-lg bg-indigo-50 font-mono text-[13px] font-semibold text-indigo-700">{active}</span>
              <div className="flex min-w-0 flex-1 flex-col">
                <b className="truncate text-[15px]">{src.documentName}</b>
                <span className="text-[13px] text-zinc-500">{src.pageStart ? `Halaman ${src.pageStart}` : "Tanpa nomor halaman"}</span>
              </div>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onSnap("closed")}
                aria-label="Tutup"
                className="press grid size-11 place-items-center rounded-xl bg-zinc-100"
              >
                <IconX size={18} />
              </button>
            </div>
          )}
        </div>
        <div className="flex shrink-0 gap-2 px-5 pb-3">
          <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
            {sources.map((s, i) => (
              <button
                key={s.chunkId}
                type="button"
                onClick={() => onPick(i + 1)}
                className={cx(
                  "press h-10 min-w-[96px] flex-1 shrink-0 rounded-[10px] border border-zinc-200 text-sm",
                  active === i + 1 ? "bg-zinc-100 font-medium" : "bg-white",
                )}
              >
                Sumber {i + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onSnap(snap === "full" ? "half" : "full")}
            aria-label={snap === "full" ? "Perkecil" : "Perbesar"}
            className="press grid size-10 shrink-0 place-items-center rounded-[10px] border border-zinc-200 bg-white"
          >
            <IconExpand size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-zinc-200 bg-zinc-100 px-5 pt-4 pb-6">{src && <Page src={src} serif={15} />}</div>
        {src && (
          <div className="flex shrink-0 gap-2 border-t border-zinc-200 px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
            <button type="button" onClick={() => void open(src)} className="press h-12 flex-1 rounded-xl border border-zinc-200 bg-white text-[15px] font-medium">
              Buka halaman penuh
            </button>
            <button type="button" onClick={() => onAsk(src)} className="press h-12 flex-1 rounded-xl bg-zinc-900 text-[15px] font-medium text-zinc-50">
              Tanya soal ini
            </button>
          </div>
        )}
      </section>
    </div>,
    document.body,
  );
}
