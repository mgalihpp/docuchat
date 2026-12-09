"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { MessageSource } from "@/server/db/schema";
import { useTRPC } from "@/trpc/react";

type Msg = { id: string; role: "user" | "assistant"; content: string; sources?: MessageSource[] | null };

export function Chat({
  documentId,
  conversationId: initialConversationId,
}: {
  documentId?: string;
  conversationId?: string;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [pending, setPending] = useState<Msg[]>([]);
  const [input, setInput] = useState("");

  const history = useQuery(
    trpc.chat.messages.queryOptions(
      { conversationId: conversationId! },
      { enabled: !!conversationId },
    ),
  );

  const ask = useMutation(
    trpc.chat.ask.mutationOptions({
      onSuccess: async (res) => {
        setConversationId(res.conversationId);
        await queryClient.invalidateQueries(
          trpc.chat.messages.queryFilter({ conversationId: res.conversationId }),
        );
        setPending([]);
      },
      onError: () => setPending([]),
    }),
  );

  const messages: Msg[] = [...(history.data ?? []), ...pending];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || ask.isPending) return;
    setInput("");
    setPending([{ id: "pending", role: "user", content: question }]);
    ask.mutate({ question, conversationId, documentId });
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-4">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
        {messages.length === 0 && (
          <p className="text-neutral-500">
            Ajukan pertanyaan tentang {documentId ? "dokumen ini" : "semua dokumen Anda"}.
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={m.role === "user" ? "self-end rounded-lg bg-black px-4 py-2 text-white" : "max-w-[85%]"}
          >
            <p className="whitespace-pre-wrap">{m.content}</p>
            {m.sources && m.sources.length > 0 && (
              <details className="mt-2 text-sm text-neutral-600">
                <summary className="cursor-pointer">Sumber ({m.sources.length})</summary>
                <ol className="mt-1 list-decimal space-y-2 pl-5">
                  {m.sources.map((s) => (
                    <li key={s.chunkId}>
                      <span className="font-medium">
                        {s.documentName}, hlm. {s.pageStart}
                        {s.pageEnd && s.pageEnd !== s.pageStart ? `–${s.pageEnd}` : ""}
                      </span>
                      <p className="line-clamp-3">{s.content}</p>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </div>
        ))}
        {ask.isPending && <p className="text-neutral-500">Mencari jawaban...</p>}
        {ask.error && <p className="text-red-600">{ask.error.message}</p>}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tulis pertanyaan..."
          className="flex-1 rounded-md border p-2"
        />
        <button
          disabled={ask.isPending}
          className="rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          Kirim
        </button>
      </form>
    </div>
  );
}
