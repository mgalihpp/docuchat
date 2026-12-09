"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { useTRPC } from "@/trpc/react";

const STATUS_LABEL = {
  uploaded: "Menunggu",
  processing: "Diproses",
  ready: "Siap",
  failed: "Gagal",
} as const;

export function DocumentList() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery(
    trpc.document.list.queryOptions(undefined, {
      // polling selama ada dokumen yang masih diproses
      refetchInterval: (q) =>
        q.state.data?.some((d) => d.status === "uploaded" || d.status === "processing")
          ? 3000
          : false,
    }),
  );

  const invalidate = () =>
    queryClient.invalidateQueries(trpc.document.list.queryFilter());
  const remove = useMutation(
    trpc.document.delete.mutationOptions({ onSuccess: invalidate }),
  );
  const retry = useMutation(
    trpc.document.retry.mutationOptions({ onSuccess: invalidate }),
  );

  if (isLoading) return <p className="text-neutral-500">Memuat...</p>;
  if (!data?.length)
    return <p className="text-neutral-500">Belum ada dokumen. Unggah PDF atau teks pertama Anda.</p>;

  return (
    <ul className="divide-y rounded-md border">
      {data.map((doc) => (
        <li key={doc.id} className="flex items-center justify-between gap-4 p-4">
          <div className="min-w-0">
            <p className="truncate font-medium">{doc.name}</p>
            <p className="text-sm text-neutral-500">
              {STATUS_LABEL[doc.status]}
              {doc.pageCount ? ` · ${doc.pageCount} hlm` : ""}
              {doc.error ? ` · ${doc.error}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            {doc.status === "ready" && (
              <Link href={`/chat?doc=${doc.id}`} className="underline">
                Chat
              </Link>
            )}
            {doc.status === "failed" && (
              <button className="underline" onClick={() => retry.mutate({ id: doc.id })}>
                Coba lagi
              </button>
            )}
            <button
              className="text-red-600 underline"
              onClick={() => {
                if (confirm("Hapus dokumen ini beserta datanya secara permanen?"))
                  remove.mutate({ id: doc.id });
              }}
            >
              Hapus
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
