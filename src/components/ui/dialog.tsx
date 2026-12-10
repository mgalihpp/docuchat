"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

import { cx } from "./cx";
import { Button, useModal } from "./primitives";

/** Dialog tengah di desktop, bottom sheet di HP. */
export function Modal({
  open,
  onClose,
  labelledBy,
  children,
  className,
  role = "dialog",
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  className?: string;
  role?: "dialog" | "alertdialog";
}) {
  const ref = useModal(open, onClose);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="app fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div aria-hidden="true" onClick={onClose} className="a-fade absolute inset-0 bg-zinc-950/45 backdrop-blur-[2px]" />
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={cx(
          "relative flex max-h-[92dvh] w-full flex-col overflow-hidden bg-white outline-none",
          "a-up rounded-t-3xl pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_rgba(24,24,27,.18)]",
          "md:a-dialog md:max-w-[560px] md:rounded-[18px] md:pb-0 md:shadow-[0_30px_80px_rgba(0,0,0,.25)]",
          className,
        )}
      >
        <span aria-hidden="true" className="mt-2.5 h-1 w-9 self-center rounded-sm bg-zinc-200 md:hidden" />
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
  destructive,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="confirm-title" role="alertdialog" className="md:max-w-[420px]">
      <div className="flex flex-col gap-2 px-6 pt-5 pb-2">
        <h2 id="confirm-title" className="m-0 text-lg font-semibold">
          {title}
        </h2>
        <div className="text-sm leading-relaxed text-zinc-600">{body}</div>
      </div>
      <div className="flex flex-col-reverse gap-2 px-6 pt-3 pb-5 md:flex-row md:justify-end">
        <Button variant="outline" onClick={onClose} className="h-11 md:h-10">
          Batal
        </Button>
        <Button variant={destructive ? "destructive" : "primary"} onClick={onConfirm} loading={loading} className="h-11 md:h-10">
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
