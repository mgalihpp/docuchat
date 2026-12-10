"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type DragEvent } from "react";

import { cx } from "@/components/ui/cx";
import { Modal } from "@/components/ui/dialog";
import { IconCamera, IconDocLines, IconDrive, IconUpload, IconX } from "@/components/ui/icons";
import { Button, CloseButton, FileTile, Progress, fileType } from "@/components/ui/primitives";
import { useIsDesktop } from "@/lib/use-media";
import { ACCEPT, formatBytes, useUpload, type UploadItem } from "@/lib/use-upload";
import { useTRPC } from "@/trpc/react";

import { CameraCapture } from "./camera";

const HINT = "PDF, TXT, atau Markdown · maksimal 16 MB per file";

/**
 * Alur upload. Desktop: dialog dengan dropzone. HP: sheet pilihan sumber
 * (file / kamera / Drive), lalu daftar progres di sheet yang sama.
 */
export function UploadFlow({
  open,
  onClose,
  defaultFolderId,
  initialFiles,
}: {
  open: boolean;
  onClose: () => void;
  defaultFolderId: string | null;
  initialFiles?: File[];
}) {
  const trpc = useTRPC();
  const desktop = useIsDesktop();
  const { data: folders = [] } = useQuery(trpc.folder.list.queryOptions());
  const { items, add, remove, reset } = useUpload();
  const [folderId, setFolderId] = useState<string | null>(defaultFolderId);
  const [over, setOver] = useState(false);
  const [camera, setCamera] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const seeded = useRef<File[] | undefined>(undefined);

  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) setFolderId(defaultFolderId);
  }

  useEffect(() => {
    if (open && initialFiles?.length && seeded.current !== initialFiles) {
      seeded.current = initialFiles;
      void add(initialFiles, defaultFolderId);
    }
  }, [open, initialFiles, add, defaultFolderId]);

  const close = () => {
    onClose();
    reset();
    setCamera(false);
  };

  const pick = (files: FileList | File[] | null) => {
    const list = Array.from(files ?? []);
    if (list.length) void add(list, folderId);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    pick(e.dataTransfer.files);
  };

  const ok = items.filter((i) => i.state !== "error");
  const busy = ok.some((i) => i.state === "uploading");
  const summary = items.length
    ? `${ok.length} file ${busy ? "sedang diupload" : "diupload"}, ${items.length - ok.length} ditolak`
    : "Belum ada file";

  const fileInput = (
    <input
      ref={input}
      type="file"
      accept={ACCEPT}
      multiple
      hidden
      onChange={(e) => {
        pick(e.target.files);
        e.target.value = "";
      }}
    />
  );

  const folderOptions = [...folders.map((f) => ({ id: f.id as string | null, name: f.name })), { id: null, name: "Tanpa folder" }];

  return (
    <>
      <Modal open={open && !camera} onClose={close} labelledBy="upload-title">
        {fileInput}
        {desktop ? (
          <>
            <div className="flex items-center px-6 pt-5">
              <h2 id="upload-title" className="m-0 mr-auto text-lg font-semibold">
                Upload dokumen
              </h2>
              <CloseButton onClick={close} />
            </div>
            <div className="flex min-h-0 flex-col gap-3.5 px-6 py-4">
              <label className="flex items-center gap-2.5 text-sm text-zinc-600">
                Simpan ke folder
                <select
                  value={folderId ?? ""}
                  onChange={(e) => setFolderId(e.target.value || null)}
                  className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm text-zinc-900"
                >
                  {folderOptions.map((f) => (
                    <option key={f.id ?? "none"} value={f.id ?? ""}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => input.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!over) setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={onDrop}
                className={cx(
                  "flex h-[200px] shrink-0 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[14px] border-2 border-dashed transition-[background-color,border-color,transform] duration-200",
                  over ? "scale-[1.01] border-indigo-500 bg-indigo-50" : "border-zinc-300 bg-zinc-50 hover:bg-zinc-100/70",
                )}
              >
                <span className={cx("grid size-[52px] place-items-center rounded-[14px] bg-zinc-100", over && "a-bob")}>
                  <IconUpload size={24} />
                </span>
                <b className="font-medium">{over ? "Lepas untuk upload" : "Tarik file ke sini, atau klik untuk memilih"}</b>
                <span className="text-[13px] text-zinc-500">{HINT}</span>
              </button>
              <FileList items={items} onRemove={remove} />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-6 pt-3.5 pb-5">
              <span className="mr-auto text-[13px] text-zinc-500" aria-live="polite">
                {summary}
              </span>
              <Button variant="outline" onClick={close}>
                {items.length ? "Tutup" : "Batal"}
              </Button>
              <Button onClick={close} disabled={!ok.length || busy}>
                Selesai
              </Button>
            </div>
          </>
        ) : items.length ? (
          <>
            <div className="flex items-center px-4 pt-3">
              <h2 id="upload-title" className="m-0 mr-auto text-lg font-semibold">
                Upload dokumen
              </h2>
              <CloseButton onClick={close} />
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-3">
              <FileList items={items} onRemove={remove} mobile />
            </div>
            <div className="flex gap-2 px-4 pt-2 pb-5">
              <Button variant="outline" className="h-12 flex-1" onClick={() => input.current?.click()}>
                Tambah lagi
              </Button>
              <Button className="h-12 flex-1" onClick={close} disabled={busy}>
                {busy ? "Mengupload…" : "Selesai"}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col px-3 pt-2.5 pb-7">
            <h2 id="upload-title" className="mx-3 mb-1 text-lg font-semibold">
              Tambah dokumen
            </h2>
            <p className="mx-3 mb-3 text-[13px] text-zinc-500">Simpan ke folder:</p>
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-3 pb-3.5">
              {folderOptions.map((f) => {
                const on = folderId === f.id;
                return (
                  <button
                    key={f.id ?? "none"}
                    type="button"
                    onClick={() => setFolderId(f.id)}
                    aria-pressed={on}
                    className={cx(
                      "press h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium transition-colors",
                      on ? "border-zinc-900 bg-zinc-900 text-zinc-50" : "border-zinc-200 bg-white",
                    )}
                  >
                    {f.name}
                  </button>
                );
              })}
            </div>
            <SourceOption
              icon={<IconDocLines size={22} />}
              title="Pilih file"
              desc="Dari penyimpanan HP atau Files"
              onClick={() => input.current?.click()}
            />
            <SourceOption
              icon={<IconCamera size={22} />}
              tone="bg-indigo-50 text-indigo-600"
              title="Foto dokumen"
              desc="Potret tiap halaman, kami gabungkan jadi PDF"
              onClick={() => setCamera(true)}
            />
            <SourceOption
              icon={<IconDrive size={22} />}
              tone="bg-emerald-50 text-emerald-600"
              title="Google Drive"
              desc="Segera hadir"
              disabled
            />
            <p className="mx-3 mt-2.5 text-xs text-zinc-400">{HINT}</p>
          </div>
        )}
      </Modal>
      {open && camera && (
        <CameraCapture
          onClose={() => setCamera(false)}
          onDone={(file) => {
            setCamera(false);
            void add([file], folderId);
          }}
        />
      )}
    </>
  );
}

function SourceOption({
  icon,
  title,
  desc,
  onClick,
  tone = "bg-zinc-100 text-zinc-900",
  disabled,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick?: () => void;
  tone?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="press flex min-h-16 items-center gap-3.5 rounded-[14px] px-3 py-2 text-left active:bg-zinc-100 disabled:opacity-50"
    >
      <span className={cx("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>{icon}</span>
      <span className="flex-1">
        <b className="block text-base font-medium">{title}</b>
        <span className="text-[13px] text-zinc-500">{desc}</span>
      </span>
    </button>
  );
}

function FileList({ items, onRemove, mobile }: { items: UploadItem[]; onRemove: (key: string) => void; mobile?: boolean }) {
  if (!items.length) return null;
  return (
    <ul className={cx("m-0 flex list-none flex-col gap-2 p-0", !mobile && "max-h-[260px] overflow-y-auto")}>
      {items.map((f, i) => {
        const err = f.state === "error";
        const done = f.state === "done";
        return (
          <li
            key={f.key}
            className={cx(
              "a-in flex flex-col gap-2 border p-3",
              mobile ? "rounded-2xl p-3.5" : "rounded-xl",
              err ? "a-shake border-red-200 bg-red-50" : "border-zinc-200 bg-white",
            )}
            style={{ animationDelay: `${i * 60}ms`, ["--in-y" as string]: "-6px" }}
          >
            <div className="flex items-center gap-3">
              <FileTile type={fileType(f.name)} className="h-9 w-[30px]" />
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm font-medium">{f.name}</b>
                <span className={cx("text-[13px]", err ? "text-red-700" : done ? "text-green-700" : "text-zinc-500")}>
                  {err
                    ? f.error
                    : done
                      ? "Terupload. Kami sedang membacanya, kamu boleh tutup jendela ini."
                      : `Mengupload… ${Math.round(f.pct)}% · ${formatBytes(f.size)}`}
                </span>
              </span>
              {f.state !== "uploading" && (
                <button
                  type="button"
                  onClick={() => onRemove(f.key)}
                  aria-label={`Hapus ${f.name} dari daftar`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100"
                >
                  <IconX size={16} />
                </button>
              )}
            </div>
            {!err && <Progress value={f.pct} className="h-1" barClassName={done ? "bg-green-600" : undefined} />}
          </li>
        );
      })}
    </ul>
  );
}
