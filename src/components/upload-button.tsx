"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { supabaseBrowser } from "@/lib/supabase-browser";
import { useTRPC } from "@/trpc/react";

const BUCKET = "documents";

// Browser kadang mengosongkan type untuk .md
function mimeOf(file: File) {
  if (file.type) return file.type;
  return file.name.endsWith(".md") ? "text/markdown" : "application/octet-stream";
}

export function UploadButton() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const createUpload = useMutation(trpc.document.createUpload.mutationOptions());
  const register = useMutation(
    trpc.document.register.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries(trpc.document.list.queryFilter()),
    }),
  );

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const meta = { name: file.name, mimeType: mimeOf(file), sizeBytes: file.size };
      const { path, token } = await createUpload.mutateAsync(meta);
      const { error } = await supabaseBrowser.storage
        .from(BUCKET)
        .uploadToSignedUrl(path, token, file, { contentType: meta.mimeType });
      if (error) throw new Error(error.message);
      await register.mutateAsync({ ...meta, storagePath: path });
    },
    onError: (e) => setError(e.message),
  });

  return (
    <div className="flex flex-col items-end gap-1">
      <label className="cursor-pointer rounded-md bg-black px-4 py-2 text-white">
        {upload.isPending ? "Mengunggah..." : "Unggah dokumen"}
        <input
          type="file"
          accept=".pdf,.txt,.md"
          className="hidden"
          disabled={upload.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setError(null);
            upload.mutate(file);
          }}
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
