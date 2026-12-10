"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { supabaseBrowser } from "@/lib/supabase-browser";
import { useTRPC } from "@/trpc/react";

const BUCKET = "documents";
export const MAX_BYTES = 16 * 1024 * 1024;
export const ACCEPT = ".pdf,.txt,.md,application/pdf,text/plain,text/markdown";

export type UploadItem = {
  key: string;
  name: string;
  size: number;
  /** 0-100 selama mengupload */
  pct: number;
  state: "uploading" | "done" | "error";
  error?: string;
  documentId?: string;
};

// Browser kadang mengosongkan type untuk .md
function mimeOf(file: File) {
  if (file.type) return file.type;
  if (/\.md$/i.test(file.name)) return "text/markdown";
  if (/\.txt$/i.test(file.name)) return "text/plain";
  return "application/octet-stream";
}

export const formatBytes = (n: number) =>
  n >= 1024 * 1024
    ? `${(n / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`;

/** Cek di client dulu supaya pesan penolakan langsung muncul. Server tetap memvalidasi ulang. */
function precheck(file: File): string | null {
  const mime = mimeOf(file);
  if (!["application/pdf", "text/plain", "text/markdown"].includes(mime)) {
    if (/\.(xlsx?|csv)$/i.test(file.name)) return "File Excel belum bisa dibaca. Simpan sebagai PDF dulu, lalu upload lagi.";
    if (/\.docx?$/i.test(file.name)) return "File Word belum bisa dibaca. Simpan sebagai PDF dulu, lalu upload lagi.";
    return "Format ini belum didukung. Pakai PDF, TXT, atau Markdown.";
  }
  if (file.size > MAX_BYTES)
    return `Ukurannya ${formatBytes(file.size)}, batasnya 16 MB per file. Coba pecah jadi beberapa file.`;
  return null;
}

/**
 * Upload beberapa file ke Supabase Storage lewat signed URL, lalu daftarkan
 * ke DB (memicu ingestion). Progres per file disimpan di `items`.
 */
export function useUpload() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [items, setItems] = useState<UploadItem[]>([]);
  const createUpload = useMutation(trpc.document.createUpload.mutationOptions());
  const register = useMutation(trpc.document.register.mutationOptions());

  const patch = (key: string, p: Partial<UploadItem>) =>
    setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)));

  const uploadOne = useCallback(
    async (file: File, key: string, folderId: string | null) => {
      const meta = { name: file.name, mimeType: mimeOf(file), sizeBytes: file.size };
      // Supabase SDK tidak memberi progres; animasikan sampai 90% lalu selesaikan saat respons tiba.
      const timer = setInterval(() => {
        setItems((xs) =>
          xs.map((x) => (x.key === key && x.state === "uploading" ? { ...x, pct: Math.min(90, x.pct + 6) } : x)),
        );
      }, 180);
      try {
        const { path, token } = await createUpload.mutateAsync(meta);
        const { error } = await supabaseBrowser.storage
          .from(BUCKET)
          .uploadToSignedUrl(path, token, file, { contentType: meta.mimeType });
        if (error) throw new Error(error.message);
        const doc = await register.mutateAsync({ ...meta, storagePath: path, folderId });
        patch(key, { pct: 100, state: "done", documentId: doc.id });
        return doc;
      } catch (e) {
        patch(key, { state: "error", error: e instanceof Error ? e.message : "Upload gagal" });
        return null;
      } finally {
        clearInterval(timer);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const add = useCallback(
    async (files: File[], folderId: string | null = null) => {
      const fresh = files.map((f, i) => {
        const err = precheck(f);
        return {
          file: f,
          item: {
            key: `${Date.now()}-${i}-${f.name}`,
            name: f.name,
            size: f.size,
            pct: 0,
            state: err ? "error" : "uploading",
            error: err ?? undefined,
          } satisfies UploadItem,
        };
      });
      setItems((xs) => [...xs, ...fresh.map((f) => f.item)]);
      const results = await Promise.all(
        fresh.filter((f) => f.item.state === "uploading").map((f) => uploadOne(f.file, f.item.key, folderId)),
      );
      await Promise.all([
        queryClient.invalidateQueries(trpc.document.list.queryFilter()),
        queryClient.invalidateQueries(trpc.account.usage.queryFilter()),
      ]);
      return results.filter((d) => d !== null);
    },
    [queryClient, trpc, uploadOne],
  );

  const remove = (key: string) => setItems((xs) => xs.filter((x) => x.key !== key));
  const reset = () => setItems([]);

  return { items, add, remove, reset };
}
