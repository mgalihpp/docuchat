"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { UploadFlow } from "@/components/app/documents/upload-flow";
import { AppSidebar } from "@/components/app/shell";
import { FOLDER_DOT, docState, type Doc, type Folder, type Outputs } from "@/components/app/types";
import { cx } from "@/components/ui/cx";
import { ConfirmDialog, Modal } from "@/components/ui/dialog";
import {
  IconArrowUp,
  IconChevronLeft,
  IconChevronRight,
  IconCopy,
  IconDoc,
  IconDocLines,
  IconFiles,
  IconFolder,
  IconDots,
  IconPanelRight,
  IconPaperclip,
  IconPlus,
  IconRefresh,
  IconSparkle,
  IconThumbDown,
  IconThumbUp,
  IconTrash,
} from "@/components/ui/icons";
import { Spinner } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { dayGroup } from "@/lib/format";
import { useIsDesktop } from "@/lib/use-media";
import type { MessageSource } from "@/server/db/schema";
import { useTRPC } from "@/trpc/react";

import { AnswerText, countTokens, parseAnswer, plainAnswer, useReveal } from "./answer-text";
import { SourceSheet, SourceViewer } from "./source-panel";

type Msg = Outputs["chat"]["messages"][number];
type Conv = Outputs["chat"]["conversations"][number];
type Scope = { documentId: string | null; folderId: string | null };

const STARTERS = [
  "Ringkas isi dokumen ini jadi poin-poin",
  "Apa poin terpenting yang perlu saya tahu?",
  "Ada tanggal atau tenggat penting yang disebut?",
  "Istilah apa saja yang perlu saya pahami?",
];

function scopeInfo(scope: Scope, docs: Doc[], folders: Folder[]) {
  const doc = docs.find((d) => d.id === scope.documentId);
  const folder = folders.find((f) => f.id === (doc ? doc.folderId : scope.folderId));
  const ready = docs.filter((d) => docState(d) === "ready");
  if (doc)
    return {
      kind: "doc" as const,
      label: doc.name,
      short: doc.name,
      doc,
      folder,
      sub: doc.pageCount ? `${doc.name} · ${doc.pageCount} hal` : doc.name,
      placeholder: `Tanya soal ${doc.name}…`,
      count: 1,
    };
  if (scope.folderId && folder) {
    const n = ready.filter((d) => d.folderId === folder.id).length;
    return {
      kind: "folder" as const,
      label: `Seluruh folder ${folder.name}`,
      short: `folder ${folder.name}`,
      doc: undefined,
      folder,
      sub: `Folder ${folder.name} · ${n} dokumen`,
      placeholder: `Tanya soal ${n} dokumen di folder ${folder.name}…`,
      count: n,
    };
  }
  return {
    kind: "all" as const,
    label: "Semua dokumen",
    short: "semua dokumenmu",
    doc: undefined,
    folder: undefined,
    sub: `Semua dokumen · ${ready.length} siap`,
    placeholder: `Tanya soal ${ready.length} dokumenmu…`,
    count: ready.length,
  };
}

function ScopeIcon({ kind }: { kind: "doc" | "folder" | "all" }) {
  if (kind === "doc") return <IconDoc size={16} />;
  if (kind === "folder") return <IconFolder size={16} />;
  return <IconFiles size={16} />;
}

const scopeHref = (s: Scope) =>
  s.documentId ? `/chat?doc=${s.documentId}` : s.folderId ? `/chat?folder=${s.folderId}` : "/chat";

export function ChatView() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const desktop = useIsDesktop();

  const convId = params.get("c");
  const { data: docs = [] } = useQuery({
    ...trpc.document.list.queryOptions(),
    refetchInterval: (q) => (q.state.data?.some((d) => docState(d) === "busy") ? 3000 : false),
  });
  const { data: folders = [] } = useQuery(trpc.folder.list.queryOptions());
  const { data: conversations, isPending: convsPending } = useQuery(trpc.chat.conversations.queryOptions());
  const conv = conversations?.find((c) => c.id === convId);
  const { data: messages = [], isPending: msgsPending } = useQuery({
    ...trpc.chat.messages.queryOptions({ conversationId: convId ?? "" }),
    enabled: !!convId,
  });

  const scope: Scope = conv
    ? { documentId: conv.documentId, folderId: conv.folderId }
    : { documentId: params.get("doc"), folderId: params.get("folder") };
  const info = scopeInfo(scope, docs, folders);

  const [input, setInput] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; quota: boolean; question: string } | null>(null);
  const [animateId, setAnimateId] = useState<string | null>(null);
  const [active, setActive] = useState<{ messageId: string; n: number } | null>(null);
  const [viewer, setViewer] = useState(false);
  const [snap, setSnap] = useState<"closed" | "half" | "full">("closed");
  const [upload, setUpload] = useState(false);
  const [menuSheet, setMenuSheet] = useState(false);
  const [confirmDel, setConfirmDel] = useState<Conv | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);

  // Reset tampilan saat pindah percakapan / cakupan.
  const key = `${convId}|${scope.documentId}|${scope.folderId}`;
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setActive(null);
    setError(null);
    setSnap("closed");
  }

  const refreshLists = () =>
    Promise.all([
      qc.invalidateQueries(trpc.chat.conversations.queryFilter()),
      qc.invalidateQueries(trpc.account.usage.queryFilter()),
      qc.invalidateQueries(trpc.document.list.queryFilter()),
    ]);

  const ask = useMutation(trpc.chat.ask.mutationOptions());
  const regenerate = useMutation(trpc.chat.regenerate.mutationOptions());
  const feedback = useMutation(trpc.chat.feedback.mutationOptions());
  const delConv = useMutation(trpc.chat.deleteConversation.mutationOptions());

  const send = async (raw: string) => {
    const question = raw.trim();
    if (!question || pending) return;
    setInput("");
    setError(null);
    setPending(question);
    try {
      const res = await ask.mutateAsync({
        question,
        conversationId: conv?.id,
        documentId: conv ? undefined : (scope.documentId ?? undefined),
        folderId: conv ? undefined : (scope.folderId ?? undefined),
      });
      const userMsg: Msg = {
        ...res.message,
        id: crypto.randomUUID(),
        role: "user",
        content: question,
        sources: null,
        followups: null,
        feedback: null,
        latencyMs: null,
        createdAt: new Date(new Date(res.message.createdAt).getTime() - 1),
      };
      const msgKey = trpc.chat.messages.queryKey({ conversationId: res.conversationId });
      qc.setQueryData(msgKey, (old: Msg[] | undefined) => [...(old ?? []), userMsg, res.message]);
      setAnimateId(res.message.id);
      if (res.conversationId !== convId) router.replace(`/chat?c=${res.conversationId}`, { scroll: false });
      void refreshLists();
    } catch (e) {
      const text = e instanceof Error ? e.message : "Gagal mengirim pertanyaan.";
      setError({ text, quota: /kuota/i.test(text), question });
      setInput(question);
    } finally {
      setPending(null);
    }
  };

  // ?q= dari halaman lain: langsung tanyakan sekali.
  const autoAsked = useRef(false);
  useEffect(() => {
    const q = params.get("q");
    if (!q || autoAsked.current || convId) return;
    autoAsked.current = true;
    void send(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length, pending, error]);

  const patchMessage = (id: string, patch: Partial<Msg>) =>
    qc.setQueryData(trpc.chat.messages.queryKey({ conversationId: convId ?? "" }), (old: Msg[] | undefined) =>
      old?.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    );

  const actions = {
    copy: async (m: Msg) => {
      await navigator.clipboard.writeText(plainAnswer(m.content));
    },
    regenerate: async (m: Msg) => {
      try {
        const updated = await regenerate.mutateAsync({ messageId: m.id });
        patchMessage(m.id, updated);
        setAnimateId(m.id);
        if (active?.messageId === m.id) setActive(null);
        void qc.invalidateQueries(trpc.account.usage.queryFilter());
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal membuat ulang jawaban", "error");
      }
    },
    feedback: (m: Msg, value: 1 | -1) => {
      const next = m.feedback === value ? null : value;
      patchMessage(m.id, { feedback: next });
      feedback.mutate(
        { messageId: m.id, value: next },
        {
          onSuccess: () => next === -1 && toast("Terima kasih, masukanmu kami catat", "info"),
          onError: () => patchMessage(m.id, { feedback: m.feedback }),
        },
      );
    },
    cite: (m: Msg, n: number) => {
      setActive({ messageId: m.id, n });
      if (desktop) setViewer(true);
      else setSnap((s) => (s === "full" ? "full" : "half"));
    },
  };

  const activeMsg = messages.find((m) => m.id === active?.messageId);
  const lastAnswer = [...messages].reverse().find((m) => m.role === "assistant");
  const viewerMsg = activeMsg ?? lastAnswer;
  const viewerSources = viewerMsg?.sources ?? [];
  const suggestions = lastAnswer?.followups?.length ? lastAnswer.followups : STARTERS;
  const isNew = !convId && !pending && messages.length === 0;
  const loadingConv = !!convId && (msgsPending || (convsPending && !conv));
  const busyDoc = info.doc && docState(info.doc) !== "ready" ? info.doc : undefined;
  const readyCount = docs.filter((d) => docState(d) === "ready").length;
  const noDocs = !convId && readyCount === 0 && !busyDoc;

  const broader: Scope | null =
    info.kind === "doc"
      ? info.folder
        ? { documentId: null, folderId: info.folder.id }
        : { documentId: null, folderId: null }
      : info.kind === "folder"
        ? { documentId: null, folderId: null }
        : null;
  const scopeOptions = broader
    ? [
        { key: "self", label: info.label, kind: info.kind, scope },
        { key: "broad", label: scopeInfo(broader, docs, folders).label, kind: scopeInfo(broader, docs, folders).kind, scope: broader },
      ]
    : [];

  const askAbout = (src: MessageSource) => {
    setSnap("closed");
    const quote = src.content.replace(/\s+/g, " ").slice(0, 140);
    setInput(`Jelaskan bagian ini lebih rinci: "${quote}${src.content.length > 140 ? "…" : ""}"`);
    setTimeout(() => composer.current?.focus(), 350);
  };

  const removeConversation = (c: Conv) =>
    delConv.mutate(
      { id: c.id },
      {
        onSuccess: async () => {
          await qc.invalidateQueries(trpc.chat.conversations.queryFilter());
          if (c.id === convId) router.replace(scopeHref({ documentId: c.documentId, folderId: c.folderId }));
          toast("Chat dihapus");
        },
        onError: (e) => toast(e.message, "error"),
        onSettled: () => setConfirmDel(null),
      },
    );

  return (
    <div className="flex h-dvh bg-stone-50 text-zinc-900">
      <AppSidebar quota="questions">
        <ChatSidebar
          docs={docs}
          folders={folders}
          conversations={conversations ?? []}
          activeConv={convId}
          activeDoc={!convId ? scope.documentId : null}
          onDelete={setConfirmDel}
          newHref={scopeHref(scope)}
        />
      </AppSidebar>

      <main className="flex h-dvh min-w-0 flex-[999_1_520px] flex-col">
        {/* Header desktop */}
        <div className="hidden h-14 shrink-0 items-center gap-2.5 border-b border-zinc-200 px-5 text-sm md:flex">
          <span className="min-w-0 truncate font-medium">{conv?.title ?? "Chat baru"}</span>
          {scopeOptions.length > 0 ? (
            <div role="radiogroup" aria-label="Yang ditanya" className="flex shrink-0 rounded-[10px] bg-zinc-100 p-[3px]">
              {scopeOptions.map((o) => {
                const on = o.key === "self";
                return (
                  <button
                    key={o.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={o.label}
                    title={!on && conv ? `${o.label} (chat baru)` : o.label}
                    onClick={() => !on && router.push(scopeHref(o.scope))}
                    className={cx(
                      "grid size-[30px] cursor-pointer place-items-center rounded-[7px] transition-colors duration-200",
                      on ? "bg-white text-zinc-900 shadow-[0_1px_3px_rgba(0,0,0,.1)]" : "text-zinc-500 hover:text-zinc-900",
                    )}
                  >
                    <ScopeIcon kind={o.kind} />
                  </button>
                );
              })}
            </div>
          ) : (
            <span
              role="img"
              aria-label={info.label}
              title={info.label}
              className="grid size-9 shrink-0 place-items-center rounded-lg bg-zinc-100 text-zinc-700"
            >
              <ScopeIcon kind={info.kind} />
            </span>
          )}
          <button
            type="button"
            onClick={() => setViewer((v) => !v)}
            aria-label={viewer ? "Tutup dokumen" : "Buka dokumen"}
            aria-pressed={viewer}
            title={viewer ? "Tutup dokumen" : "Buka dokumen"}
            className={cx(
              "press ml-auto grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border",
              viewer ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50",
            )}
          >
            <IconPanelRight size={17} />
          </button>
        </div>

        {/* Header HP */}
        <div className="flex h-14 shrink-0 items-center gap-1 border-b border-zinc-100 bg-stone-50 px-2 md:hidden">
          <Link href="/documents" aria-label="Kembali ke daftar dokumen" className="press grid size-11 place-items-center rounded-xl">
            <IconChevronLeft size={22} />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col items-center">
            <span className="max-w-full truncate text-[15px] font-semibold">{conv?.title ?? "Chat baru"}</span>
            <span className="flex max-w-full items-center gap-1 text-xs text-zinc-500">
              <span className={cx("size-1.5 shrink-0 rounded-full", busyDoc ? "bg-amber-500" : "bg-emerald-500")} />
              <span className="truncate">{info.sub}</span>
            </span>
          </div>
          <button type="button" onClick={() => setMenuSheet(true)} aria-label="Menu percakapan" className="press grid size-11 place-items-center rounded-xl">
            <IconDots vertical size={20} />
          </button>
        </div>

        <div ref={scroller} className="no-scrollbar flex-1 overflow-y-auto px-4 pt-5 pb-2 md:px-5 md:py-8">
          <div className="mx-auto flex max-w-[720px] flex-col gap-5 md:gap-6">
            {busyDoc && (
              <div role="status" className="a-in flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
                <Spinner size={14} className="border-indigo-600" />
                {docState(busyDoc) === "failed"
                  ? `${busyDoc.name} belum bisa dibaca. ${busyDoc.error ?? ""}`
                  : `${busyDoc.name} sedang dibaca. Kamu bisa bertanya setelah siap.`}
              </div>
            )}
            {loadingConv ? (
              <div className="flex flex-col gap-4" aria-label="Memuat percakapan">
                <div className="h-12 w-3/5 animate-pulse self-end rounded-2xl bg-zinc-200/70" />
                <div className="h-24 animate-pulse rounded-2xl bg-zinc-100" />
              </div>
            ) : noDocs ? (
              <div className="a-in flex flex-col items-center gap-4 py-12 text-center">
                <span className="a-bob grid size-16 place-items-center rounded-[18px] bg-zinc-100 text-zinc-500">
                  <IconDocLines size={28} />
                </span>
                <h2 className="m-0 text-xl font-semibold">Belum ada dokumen yang siap ditanya</h2>
                <p className="m-0 max-w-sm text-zinc-500">Upload dokumen dulu. Setelah selesai dibaca, kamu bisa bertanya di sini.</p>
                <Link href="/documents?upload=1" className="press flex h-10 items-center rounded-[10px] bg-zinc-900 px-4 text-sm font-medium text-zinc-50">
                  Upload dokumen
                </Link>
              </div>
            ) : isNew ? (
              <div className="a-in flex flex-col items-center gap-4 py-8 text-center md:py-12">
                <h2 className="m-0 text-2xl font-semibold tracking-tight">Mau tanya apa soal {info.short}?</h2>
                <div className="grid w-full max-w-[560px] gap-2 sm:grid-cols-2">
                  {STARTERS.map((s, i) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      disabled={!!busyDoc}
                      className="press a-in cursor-pointer rounded-xl border border-zinc-200 bg-white p-3.5 text-left text-sm text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
                      style={{ animationDelay: `${0.1 + i * 0.06}s` }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) =>
                m.role === "user" ? (
                  <UserBubble key={m.id}>{m.content}</UserBubble>
                ) : (
                  <Answer
                    key={m.id}
                    msg={m}
                    animate={animateId === m.id}
                    onAnimated={() => setAnimateId(null)}
                    activeCite={active?.messageId === m.id ? active.n : null}
                    isLast={i === messages.length - 1 && !pending}
                    busy={regenerate.isPending && regenerate.variables?.messageId === m.id}
                    onFollowup={(q) => void send(q)}
                    actions={actions}
                    mobile={!desktop}
                  />
                ),
              )
            )}
            {pending && (
              <>
                <UserBubble>{pending}</UserBubble>
                <div className="a-in flex gap-3" style={{ animationDelay: "0.15s" }}>
                  <BotMark />
                  <span className="a-shimmer self-center text-[15px]">Mencari jawaban di {info.short}…</span>
                </div>
              </>
            )}
            {error && (
              <div role="alert" className="a-shake flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error.text}
                <div className="flex gap-2">
                  {error.quota ? (
                    <Link href="/billing" className="press flex h-8 items-center rounded-lg bg-zinc-900 px-3 text-[13px] font-medium text-zinc-50">
                      Upgrade ke Pro
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void send(error.question)}
                      className="press h-8 cursor-pointer rounded-lg border border-red-200 bg-white px-3 text-[13px] font-medium"
                    >
                      Coba lagi
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <Composer
          ref={composer}
          value={input}
          onChange={setInput}
          onSend={() => void send(input)}
          onAttach={() => setUpload(true)}
          placeholder={info.placeholder}
          disabled={!!busyDoc || noDocs}
          sending={!!pending}
          suggestions={isNew || noDocs ? [] : suggestions}
          onSuggestion={(q) => void send(q)}
        />
      </main>

      {desktop && viewer && (
        <SourceViewer
          sources={viewerSources}
          active={activeMsg ? active!.n : null}
          onPick={(n) => viewerMsg && setActive({ messageId: viewerMsg.id, n })}
          onClose={() => setViewer(false)}
        />
      )}
      {!desktop && (
        <SourceSheet
          sources={activeMsg?.sources ?? []}
          active={active?.n ?? null}
          snap={activeMsg ? snap : "closed"}
          onSnap={setSnap}
          onPick={(n) => activeMsg && setActive({ messageId: activeMsg.id, n })}
          onAsk={askAbout}
        />
      )}

      <UploadFlow open={upload} onClose={() => setUpload(false)} defaultFolderId={info.folder?.id ?? null} />
      <ConfirmDialog
        open={confirmDel !== null}
        onClose={() => setConfirmDel(null)}
        title="Hapus chat ini?"
        body={
          <>
            Percakapan <b className="font-medium text-zinc-900">{confirmDel?.title}</b> akan dihapus permanen. Dokumennya tetap aman.
          </>
        }
        confirmLabel="Hapus chat"
        destructive
        loading={delConv.isPending}
        onConfirm={() => confirmDel && removeConversation(confirmDel)}
      />
      <MobileMenu
        open={menuSheet}
        onClose={() => setMenuSheet(false)}
        conversations={conversations ?? []}
        current={conv}
        newHref={scopeHref(scope)}
        onDelete={(c) => {
          setMenuSheet(false);
          setConfirmDel(c);
        }}
      />
    </div>
  );
}

/* -------------------------------- Messages ------------------------------- */

function BotMark({ small }: { small?: boolean }) {
  return (
    <span className={cx("grid shrink-0 place-items-center bg-indigo-50 text-indigo-600", small ? "size-[22px] rounded-[7px]" : "size-8 rounded-[10px]")}>
      <IconSparkle size={small ? 12 : 16} />
    </span>
  );
}

function UserBubble({ children }: { children: ReactNode }) {
  return (
    <div className="a-in max-w-[84%] self-end rounded-[18px_18px_6px_18px] bg-zinc-900 px-3.5 py-2.5 text-[15px] leading-[1.45] whitespace-pre-wrap text-zinc-50 md:max-w-[80%] md:rounded-[16px_16px_4px_16px] md:px-4 md:py-3 md:leading-normal">
      {children}
    </div>
  );
}

type Actions = {
  copy: (m: Msg) => Promise<void>;
  regenerate: (m: Msg) => Promise<void>;
  feedback: (m: Msg, v: 1 | -1) => void;
  cite: (m: Msg, n: number) => void;
};

function Answer({
  msg,
  animate,
  onAnimated,
  activeCite,
  isLast,
  busy,
  onFollowup,
  actions,
  mobile,
}: {
  mobile: boolean;
  msg: Msg;
  animate: boolean;
  onAnimated: () => void;
  activeCite: number | null;
  isLast: boolean;
  busy: boolean;
  onFollowup: (q: string) => void;
  actions: Actions;
}) {
  const blocks = useMemo(() => parseAnswer(msg.content), [msg.content]);
  const total = countTokens(blocks);
  const { n, done } = useReveal(total, animate, onAnimated);
  const [copied, setCopied] = useState(false);
  const [menu, setMenu] = useState<"closed" | "main" | "feedback">("closed");
  const press = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sources = msg.sources ?? [];

  const copy = async () => {
    await actions.copy(msg);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  useEffect(() => {
    if (menu === "closed") return;
    const close = (e: Event) => {
      if (!(e.target as HTMLElement).closest("[data-answer-menu]")) setMenu("closed");
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menu]);

  return (
    <div className="a-in flex gap-3" style={{ animationDelay: "0.1s" }}>
      <span className="hidden md:block">
        <BotMark />
      </span>
      <div
        className={cx(
          "relative -m-1 flex min-w-0 flex-1 flex-col gap-2.5 rounded-xl p-1 transition-colors duration-200 md:m-0 md:gap-3 md:p-0",
          menu !== "closed" && "bg-zinc-100 md:bg-transparent",
        )}
        onPointerDown={(e) => {
          if (e.pointerType !== "touch") return;
          clearTimeout(press.current);
          press.current = setTimeout(() => {
            navigator.vibrate?.(15);
            setMenu("main");
          }, 450);
        }}
        onPointerUp={() => clearTimeout(press.current)}
        onPointerLeave={() => clearTimeout(press.current)}
        onPointerMove={() => clearTimeout(press.current)}
        onContextMenu={(e) => {
          if (window.matchMedia("(min-width: 768px)").matches) return;
          e.preventDefault();
        }}
      >
        <div className="flex items-center gap-2 text-xs text-zinc-500 md:hidden">
          <BotMark small />
          DocuChat{sources.length ? ` · ${sources.length} sumber` : ""}
        </div>
        <div className="max-md:select-none">
          {busy ? (
            <span className="a-shimmer text-[15px]">Membuat ulang jawaban…</span>
          ) : (
            <AnswerText blocks={blocks} shown={n} activeCite={activeCite} onCite={(k) => actions.cite(msg, k)} mobile={mobile} />
          )}
        </div>
        {done && !busy && (
          <>
            {sources.length > 0 && (
              <div className="a-in hidden flex-wrap gap-2 md:flex">
                {sources.map((s, i) => (
                  <button
                    key={s.chunkId}
                    type="button"
                    onClick={() => actions.cite(msg, i + 1)}
                    className={cx(
                      "press flex cursor-pointer items-center gap-2 rounded-lg border bg-white px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50",
                      activeCite === i + 1 ? "border-indigo-200" : "border-zinc-200",
                    )}
                  >
                    <b className="font-mono text-indigo-700">{i + 1}</b>
                    <span className="max-w-[220px] truncate">{s.documentName}</span>
                    {s.pageStart && <span className="text-zinc-400">· hal. {s.pageStart}</span>}
                  </button>
                ))}
              </div>
            )}
            {sources.length > 0 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto md:hidden">
                {sources.map((s, i) => (
                  <button
                    key={s.chunkId}
                    type="button"
                    onClick={() => actions.cite(msg, i + 1)}
                    className="press flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-600"
                  >
                    <b className="font-mono text-indigo-700">{i + 1}</b>
                    {s.pageStart ? `hal. ${s.pageStart}` : s.documentName}
                  </button>
                ))}
              </div>
            )}
            <div className="a-in hidden items-center gap-1 md:flex" style={{ animationDelay: "0.15s" }}>
              <IconAction label="Jawaban membantu" pressed={msg.feedback === 1} onClick={() => actions.feedback(msg, 1)}>
                <IconThumbUp size={16} fill={msg.feedback === 1 ? "#C7D2FE" : "none"} />
              </IconAction>
              <IconAction label="Jawaban kurang tepat" pressed={msg.feedback === -1} onClick={() => actions.feedback(msg, -1)}>
                <IconThumbDown size={16} fill={msg.feedback === -1 ? "#FECACA" : "none"} />
              </IconAction>
              <IconAction label="Salin jawaban" onClick={() => void copy()}>
                <IconCopy size={16} />
              </IconAction>
              <IconAction label="Buat ulang jawaban" onClick={() => void actions.regenerate(msg)}>
                <IconRefresh size={16} />
              </IconAction>
              {copied && <span className="a-in ml-1.5 text-xs text-green-700">Tersalin</span>}
              {msg.latencyMs && <span className="ml-auto text-xs text-zinc-400">{(msg.latencyMs / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} dtk</span>}
            </div>
            <span className="text-xs text-zinc-400 md:hidden">{copied ? <span className="text-green-700">Tersalin</span> : "Tahan pesan untuk opsi lain"}</span>
            {isLast && (msg.followups?.length ?? 0) > 0 && (
              <div className="a-in hidden flex-col gap-1.5 md:flex" style={{ animationDelay: "0.3s" }}>
                <span className="text-xs text-zinc-400">Tanya lanjutan</span>
                <div className="flex flex-wrap gap-2">
                  {msg.followups!.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onFollowup(f)}
                      className="press h-[34px] cursor-pointer rounded-full border border-zinc-200 bg-white px-3 text-[13px] text-zinc-800 hover:bg-zinc-50"
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        {menu !== "closed" && (
          <div
            data-answer-menu
            role="menu"
            className="a-pop absolute top-full left-1 z-10 mt-1.5 flex w-[220px] origin-top-left flex-col rounded-[14px] border border-zinc-200 bg-white p-1.5 shadow-[0_16px_40px_rgba(24,24,27,.16)] md:hidden"
          >
            {menu === "main" ? (
              <>
                <MenuBtn
                  onClick={() => {
                    setMenu("closed");
                    void copy();
                  }}
                >
                  Salin jawaban
                </MenuBtn>
                <MenuBtn
                  onClick={() => {
                    setMenu("closed");
                    void actions.regenerate(msg);
                  }}
                >
                  Buat ulang
                </MenuBtn>
                <MenuBtn onClick={() => setMenu("feedback")}>
                  Beri masukan <IconChevronRight size={16} className="ml-auto text-zinc-400" />
                </MenuBtn>
              </>
            ) : (
              <>
                <MenuBtn
                  onClick={() => {
                    setMenu("closed");
                    actions.feedback(msg, 1);
                  }}
                >
                  <IconThumbUp size={16} /> Membantu {msg.feedback === 1 && "✓"}
                </MenuBtn>
                <MenuBtn
                  onClick={() => {
                    setMenu("closed");
                    actions.feedback(msg, -1);
                  }}
                >
                  <IconThumbDown size={16} /> Kurang tepat {msg.feedback === -1 && "✓"}
                </MenuBtn>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function MenuBtn({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="press flex h-11 items-center gap-2 rounded-[10px] px-3 text-left text-[15px] active:bg-zinc-100">
      {children}
    </button>
  );
}

function IconAction({ label, children, onClick, pressed }: { label: string; children: ReactNode; onClick: () => void; pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cx(
        "press grid size-8 cursor-pointer place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100",
        pressed && "bg-indigo-50 text-indigo-700",
      )}
    >
      {children}
    </button>
  );
}

/* -------------------------------- Composer ------------------------------- */

function Composer({
  ref,
  value,
  onChange,
  onSend,
  onAttach,
  placeholder,
  disabled,
  sending,
  suggestions,
  onSuggestion,
}: {
  ref: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onAttach: () => void;
  placeholder: string;
  disabled: boolean;
  sending: boolean;
  suggestions: string[];
  onSuggestion: (q: string) => void;
}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value, ref]);

  const canSend = !!value.trim() && !disabled && !sending;
  return (
    <div className="shrink-0 bg-gradient-to-b from-stone-50/0 to-stone-50 to-25% pt-2 md:px-5 md:pt-3 md:pb-5">
      {suggestions.length > 0 && !sending && (
        <div className="a-hint no-scrollbar flex snap-x gap-2 overflow-x-auto px-4 pb-2.5 md:hidden">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
              onClick={() => onSuggestion(s)}
              className="press h-9 shrink-0 snap-start rounded-full border border-zinc-200 bg-white px-3.5 text-sm disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) onSend();
        }}
        className="flex items-end gap-2 px-3 pb-[max(16px,env(safe-area-inset-bottom))] md:mx-auto md:max-w-[720px] md:rounded-2xl md:border md:border-zinc-200 md:bg-white md:py-2.5 md:pr-2.5 md:pl-4 md:shadow-[0_8px_24px_rgba(24,24,27,.06)]"
      >
        <button
          type="button"
          onClick={onAttach}
          aria-label="Lampirkan dokumen"
          className="press grid size-11 shrink-0 place-items-center rounded-full border border-zinc-200 bg-white md:hidden"
        >
          <IconPlus size={20} />
        </button>
        <div className="flex min-h-11 min-w-0 flex-1 items-end gap-1.5 rounded-[22px] border border-zinc-200 bg-white py-[5px] pr-1.5 pl-4 shadow-[0_4px_16px_rgba(24,24,27,.06)] md:min-h-0 md:rounded-none md:border-0 md:p-0 md:shadow-none">
          <label htmlFor="ask" className="sr-only">
            Tanyakan sesuatu
          </label>
          <textarea
            id="ask"
            ref={ref}
            rows={1}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (canSend) onSend();
              }
            }}
            placeholder={disabled ? "Tunggu dokumen selesai dibaca…" : placeholder}
            className="max-h-[200px] min-w-0 flex-1 resize-none bg-transparent py-1.5 text-base outline-none placeholder:text-zinc-400 disabled:cursor-not-allowed md:py-2 md:text-[15px]"
          />
          <button
            type="button"
            onClick={onAttach}
            aria-label="Lampirkan dokumen"
            className="press hidden size-10 shrink-0 cursor-pointer place-items-center rounded-[10px] text-zinc-600 hover:bg-zinc-100 md:grid"
          >
            <IconPaperclip size={18} />
          </button>
          <button
            type="submit"
            aria-label="Kirim"
            disabled={!canSend}
            className="press grid size-[34px] shrink-0 cursor-pointer place-items-center rounded-full bg-zinc-900 text-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 md:size-10 md:rounded-[10px]"
          >
            {sending ? <Spinner size={14} className="border-zinc-50" /> : <IconArrowUp size={18} strokeWidth={2.4} />}
          </button>
        </div>
      </form>
      <p className="m-0 hidden pt-2 text-center text-xs text-zinc-500 md:block">
        Jawaban hanya diambil dari dokumenmu. Klik nomor sumber untuk mengecek kalimat aslinya.
      </p>
    </div>
  );
}

/* -------------------------------- Sidebar -------------------------------- */

function groupHistory(conversations: Conv[]) {
  const groups: { label: string; items: Conv[] }[] = [];
  for (const c of conversations) {
    const label = dayGroup(c.createdAt);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(c);
    else groups.push({ label, items: [c] });
  }
  return groups;
}

function ChatSidebar({
  docs,
  folders,
  conversations,
  activeConv,
  activeDoc,
  onDelete,
  newHref,
}: {
  docs: Doc[];
  folders: Folder[];
  conversations: Conv[];
  activeConv: string | null;
  activeDoc: string | null;
  onDelete: (c: Conv) => void;
  newHref: string;
}) {
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const toggle = (k: string) =>
    setClosed((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const docGroups = [
    ...folders.map((f) => ({ key: f.id, name: f.name, dot: FOLDER_DOT[f.color], href: `/chat?folder=${f.id}`, docs: docs.filter((d) => d.folderId === f.id) })),
    { key: "none", name: "Tanpa folder", dot: "bg-zinc-300", href: null, docs: docs.filter((d) => !d.folderId) },
  ].filter((g) => g.docs.length > 0);

  return (
    <>
      <Link
        href={newHref}
        className="press flex h-[38px] shrink-0 items-center justify-center gap-2 rounded-[10px] border border-zinc-200 bg-white text-sm font-medium hover:bg-zinc-50"
      >
        <IconPlus size={16} />
        Chat baru
      </Link>
      <div className="flex flex-col gap-0.5">
        {docGroups.map((g) => {
          const open = !closed.has(g.key);
          const busy = g.docs.find((d) => docState(d) === "busy");
          return (
            <div key={g.key} className="flex flex-col gap-0.5">
              <Fold label={g.name} open={open} onToggle={() => toggle(g.key)} count={g.docs.length} dot={g.dot} />
              {open && (
                <div className="a-in flex flex-col gap-0.5 pl-2.5" style={{ ["--in-y" as string]: "-4px" }}>
                  {g.href && (
                    <Link href={g.href} className="flex items-center gap-2.5 rounded-lg p-2 text-[13px] text-zinc-600 hover:bg-zinc-100">
                      <IconSparkle size={14} />
                      Tanya seluruh folder
                    </Link>
                  )}
                  {g.docs.map((d) => {
                    const st = docState(d);
                    return (
                      <Link
                        key={d.id}
                        href={`/chat?doc=${d.id}`}
                        aria-current={activeDoc === d.id ? "true" : undefined}
                        className={cx(
                          "flex items-center gap-2.5 rounded-lg p-2 text-[13px] transition-colors hover:bg-zinc-100",
                          activeDoc === d.id && "bg-zinc-100 font-medium",
                          st === "failed" && "text-zinc-400",
                        )}
                      >
                        <IconDocLines size={14} className="shrink-0 text-zinc-500" />
                        <span className="min-w-0 flex-1 truncate">{d.name}</span>
                        {st === "busy" && <Spinner size={12} />}
                      </Link>
                    );
                  })}
                  {busy && (
                    <>
                      <div className="mx-2 mt-1.5 h-1 overflow-hidden rounded bg-indigo-50">
                        <div className="a-indeterminate h-full rounded bg-gradient-to-r from-indigo-400 to-indigo-500" />
                      </div>
                      <span className="px-2 py-1 text-[11px] text-zinc-500">{busy.name} sedang dibaca, sebentar lagi siap</span>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-col gap-0.5">
        {groupHistory(conversations).map((g) => {
          const open = !closed.has(`h-${g.label}`);
          return (
            <div key={g.label} className="flex flex-col gap-0.5">
              <Fold label={g.label} open={open} onToggle={() => toggle(`h-${g.label}`)} />
              {open && (
                <div className="a-in flex flex-col" style={{ ["--in-y" as string]: "-4px" }}>
                  {g.items.map((c) => (
                    <HistoryItem key={c.id} c={c} active={c.id === activeConv} onDelete={() => onDelete(c)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Fold({ label, open, onToggle, count, dot }: { label: string; open: boolean; onToggle: () => void; count?: number; dot?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="flex h-[30px] cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-xs font-medium text-zinc-500 hover:bg-zinc-100"
    >
      <IconChevronRight size={12} className={cx("shrink-0 transition-transform duration-200", open && "rotate-90")} />
      {dot && <span className={cx("size-1.5 shrink-0 rounded-[2px]", dot)} />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && <span className="text-[11px] text-zinc-400">{count}</span>}
    </button>
  );
}

function HistoryItem({ c, active, onDelete }: { c: Conv; active: boolean; onDelete: () => void }) {
  return (
    <div className="group relative">
      <Link
        href={`/chat?c=${c.id}`}
        aria-current={active ? "page" : undefined}
        title={c.documentName ?? c.folderName ?? "Semua dokumen"}
        className={cx(
          "block truncate rounded-lg p-2 pr-9 text-[13px] transition-colors hover:bg-zinc-100",
          active ? "bg-zinc-100 font-medium" : "text-zinc-600",
        )}
      >
        {c.title}
      </Link>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Hapus chat ${c.title}`}
        className="absolute top-1/2 right-1 hidden size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-zinc-400 group-focus-within:grid group-hover:grid hover:bg-zinc-200 hover:text-red-600"
      >
        <IconTrash size={13} />
      </button>
    </div>
  );
}

function MobileMenu({
  open,
  onClose,
  conversations,
  current,
  newHref,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  conversations: Conv[];
  current: Conv | undefined;
  newHref: string;
  onDelete: (c: Conv) => void;
}) {
  const router = useRouter();
  const go = (href: string) => {
    onClose();
    router.push(href);
  };
  return (
    <Modal open={open} onClose={onClose} labelledBy="chat-menu-title">
      <div className="flex min-h-0 flex-col px-3 pt-2 pb-6">
        <h2 id="chat-menu-title" className="sr-only">
          Menu percakapan
        </h2>
        <button type="button" onClick={() => go(newHref)} className="press flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] active:bg-zinc-100">
          <IconPlus size={18} /> Chat baru
        </button>
        {current && (
          <button
            type="button"
            onClick={() => onDelete(current)}
            className="press flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] text-red-600 active:bg-zinc-100"
          >
            <IconTrash size={18} /> Hapus chat ini
          </button>
        )}
        {conversations.length > 0 && (
          <div className="mt-2 flex max-h-[50dvh] flex-col overflow-y-auto border-t border-zinc-100 pt-2">
            {groupHistory(conversations).map((g) => (
              <div key={g.label} className="flex flex-col">
                <span className="px-3 pt-2 pb-1 text-xs font-medium text-zinc-400">{g.label}</span>
                {g.items.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => go(`/chat?c=${c.id}`)}
                    className={cx(
                      "press flex min-h-12 flex-col justify-center rounded-xl px-3 py-1.5 text-left active:bg-zinc-100",
                      c.id === current?.id && "bg-zinc-100",
                    )}
                  >
                    <span className="truncate text-[15px]">{c.title}</span>
                    <span className="truncate text-xs text-zinc-500">{c.documentName ?? (c.folderName ? `Folder ${c.folderName}` : "Semua dokumen")}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
