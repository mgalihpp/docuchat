"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import { cx } from "./cx";
import { IconCheck } from "./icons";

type Tone = "success" | "error" | "info";
type Toast = { id: number; text: string; tone: Tone };

const Ctx = createContext<(text: string, tone?: Tone) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const seq = useRef(0);
  const show = useCallback((text: string, tone: Tone = "success") => {
    const id = ++seq.current;
    setItems((xs) => [...xs.slice(-2), { id, text, tone }]);
    setTimeout(() => setItems((xs) => xs.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-[100] flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:items-end"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className="a-in pointer-events-auto flex items-center gap-2.5 rounded-xl bg-zinc-900 px-4 py-3 text-sm text-zinc-50 shadow-[0_10px_30px_rgba(0,0,0,.2)] [--in-y:16px]"
          >
            {t.tone === "success" ? (
              <IconCheck size={16} strokeWidth={3} className="text-green-400" />
            ) : (
              <span className={cx("size-2 rounded-full", t.tone === "error" ? "bg-red-400" : "bg-indigo-400")} />
            )}
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
