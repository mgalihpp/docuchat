"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { IconX } from "@/components/ui/icons";
import { Spinner } from "@/components/ui/primitives";
import { photosToPdf } from "@/lib/photos-to-pdf";

/**
 * Kamera layar penuh untuk memotret halaman dokumen. Hasilnya digabung jadi
 * satu PDF. Kalau kamera tidak bisa dibuka (izin ditolak / bukan HTTPS),
 * jatuh ke pemilih foto bawaan HP.
 */
export function CameraCapture({ onDone, onClose }: { onDone: (file: File) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const fallback = useRef<HTMLInputElement>(null);
  const [shots, setShots] = useState<{ blob: Blob; url: string }[]>([]);
  const [flash, setFlash] = useState(0);
  const [status, setStatus] = useState<"starting" | "live" | "denied" | "saving">("starting");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } },
          audio: false,
        });
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play().catch(() => {});
        }
        setStatus("live");
      } catch {
        if (!cancelled) setStatus("denied");
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => () => shots.forEach((s) => URL.revokeObjectURL(s.url)), [shots]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const add = (blobs: Blob[]) =>
    setShots((xs) => [...xs, ...blobs.map((blob) => ({ blob, url: URL.createObjectURL(blob) }))]);

  const shoot = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob((b) => b && add([b]), "image/jpeg", 0.9);
    setFlash((n) => n + 1);
    navigator.vibrate?.(20);
  };

  const finish = async () => {
    if (!shots.length) return;
    setStatus("saving");
    const stamp = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-");
    try {
      onDone(await photosToPdf(shots.map((s) => s.blob), `Foto-dokumen-${stamp}.pdf`));
    } catch {
      setStatus("live");
    }
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Foto dokumen" className="app a-fade fixed inset-0 z-[60] flex flex-col bg-zinc-950 text-zinc-50">
      <div className="flex items-center px-2 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <button type="button" onClick={onClose} aria-label="Tutup kamera" className="grid size-11 place-items-center rounded-full">
          <IconX size={22} />
        </button>
        <span className="mx-auto text-sm" aria-live="polite">
          {shots.length} halaman difoto
        </span>
        <span className="w-11" />
      </div>

      <div className="relative mx-5 my-2 grid flex-1 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-700 to-zinc-800">
        <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
        {status === "live" && (
          <>
            <div aria-hidden="true" className="absolute inset-[16%_13%] rounded-lg border-2 border-indigo-400 shadow-[0_0_0_9999px_rgba(0,0,0,.25)]" />
            <span className="absolute bottom-3.5 rounded-full bg-black/60 px-3 py-1.5 text-[13px]">Posisikan halaman di dalam bingkai</span>
          </>
        )}
        {status === "starting" && <Spinner className="border-zinc-50" size={24} />}
        {status === "denied" && (
          <div className="relative flex max-w-[260px] flex-col items-center gap-3 text-center text-sm text-zinc-300">
            <p className="m-0">Kamera tidak bisa dibuka di sini. Ambil foto lewat aplikasi kamera HP saja.</p>
            <button
              type="button"
              onClick={() => fallback.current?.click()}
              className="press h-11 rounded-full bg-indigo-500 px-5 font-semibold text-white"
            >
              Buka kamera HP
            </button>
          </div>
        )}
        {status === "saving" && (
          <div className="absolute inset-0 grid place-items-center bg-black/50 text-sm">
            <span className="flex items-center gap-2">
              <Spinner className="border-zinc-50" /> Menyusun PDF…
            </span>
          </div>
        )}
        {flash > 0 && <div key={flash} aria-hidden="true" className="a-flash pointer-events-none absolute inset-0 bg-white" />}
      </div>

      <input
        ref={fallback}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        hidden
        onChange={(e) => {
          add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      <div className="flex items-center justify-between px-6 pt-5 pb-[max(36px,env(safe-area-inset-bottom))]">
        <div className="relative h-14 w-16">
          {shots.slice(-3).map((s, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.url}
              src={s.url}
              alt=""
              className="a-thumb absolute h-[54px] w-10 rounded border-2 border-zinc-50 object-cover"
              style={{ left: i * 10 }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={status === "denied" ? () => fallback.current?.click() : shoot}
          disabled={status === "starting" || status === "saving"}
          aria-label="Foto halaman"
          className="press size-[72px] rounded-full border-4 border-zinc-50 p-1 disabled:opacity-40"
        >
          <span className="block size-full rounded-full bg-zinc-50" />
        </button>
        <button
          type="button"
          onClick={finish}
          disabled={!shots.length || status === "saving"}
          className="press h-11 w-16 rounded-full bg-indigo-500 text-sm font-semibold text-white disabled:opacity-50"
        >
          Selesai
        </button>
      </div>
    </div>,
    document.body,
  );
}
