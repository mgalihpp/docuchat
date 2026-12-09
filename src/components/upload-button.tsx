"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useUploadThing } from "@/lib/uploadthing";
import { useTRPC } from "@/trpc/react";

export function UploadButton() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const register = useMutation(
    trpc.document.register.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries(trpc.document.list.queryFilter()),
    }),
  );

  const { startUpload, isUploading } = useUploadThing("documentUploader", {
    onClientUploadComplete: (files) => {
      for (const f of files) {
        register.mutate({
          name: f.name,
          mimeType: f.type,
          sizeBytes: f.size,
          fileKey: f.key,
          fileUrl: f.ufsUrl,
        });
      }
    },
    onUploadError: (e) => setError(e.message),
  });

  return (
    <div className="flex flex-col items-end gap-1">
      <label className="cursor-pointer rounded-md bg-black px-4 py-2 text-white">
        {isUploading ? "Mengunggah..." : "Unggah dokumen"}
        <input
          type="file"
          accept=".pdf,.txt,.md"
          className="hidden"
          disabled={isUploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setError(null);
            void startUpload([file]);
          }}
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
