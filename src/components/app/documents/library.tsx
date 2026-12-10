"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent, type ReactNode } from "react";

import { useUser } from "@/components/app/session";
import { AppSidebar, MobileNav } from "@/components/app/shell";
import { FOLDER_COLORS, FOLDER_DOT, docState, type Doc, type DocState, type Folder } from "@/components/app/types";
import { cx } from "@/components/ui/cx";
import { ConfirmDialog, Modal } from "@/components/ui/dialog";
import {
  IconAlert,
  IconChat,
  IconCheck,
  IconDocPlus,
  IconDots,
  IconEye,
  IconFolder,
  IconMove,
  IconPencil,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconShare,
  IconTrash,
  IconUpload,
} from "@/components/ui/icons";
import { Avatar, Button, CloseButton, FileTile, Spinner, fileType } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { relativeTime } from "@/lib/format";
import { useTRPC } from "@/trpc/react";

import { UploadFlow } from "./upload-flow";

const TABS: { key: "all" | DocState; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "ready", label: "Siap" },
  { key: "busy", label: "Sedang dibaca" },
  { key: "failed", label: "Belum bisa dibaca" },
];

const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi.");

/** Semua aksi dokumen & folder di satu tempat supaya desktop dan HP memakai logika yang sama. */
function useLibraryActions() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const toast = useToast();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries(trpc.document.list.queryFilter()),
      qc.invalidateQueries(trpc.folder.list.queryFilter()),
      qc.invalidateQueries(trpc.account.usage.queryFilter()),
      qc.invalidateQueries(trpc.chat.conversations.queryFilter()),
    ]);
  const opt = (ok: string) => ({
    onSuccess: async () => {
      await refresh();
      toast(ok);
    },
    onError: (e: unknown) => toast(errMsg(e), "error"),
  });
  const del = useMutation(trpc.document.delete.mutationOptions(opt("Dokumen dihapus")));
  const retry = useMutation(trpc.document.retry.mutationOptions(opt("Kami coba baca ulang dokumennya")));
  const move = useMutation(trpc.document.move.mutationOptions(opt("Dokumen dipindahkan")));
  const fileUrl = useMutation(trpc.document.fileUrl.mutationOptions());
  const createFolder = useMutation(trpc.folder.create.mutationOptions(opt("Folder dibuat")));
  const renameFolder = useMutation(trpc.folder.rename.mutationOptions(opt("Nama folder diubah")));
  const deleteFolder = useMutation(trpc.folder.delete.mutationOptions(opt("Folder dihapus")));

  const openFile = async (d: Doc) => {
    // Buka tab dulu secara sinkron supaya tidak diblokir popup blocker.
    const w = window.open("about:blank", "_blank");
    try {
      const { url } = await fileUrl.mutateAsync({ id: d.id });
      if (w) w.location.href = url;
      else window.location.href = url;
    } catch (e) {
      w?.close();
      toast(errMsg(e), "error");
    }
  };

  const share = async (d: Doc) => {
    try {
      const { url } = await fileUrl.mutateAsync({ id: d.id });
      if (navigator.share) {
        await navigator.share({ title: d.name, url }).catch(() => {});
      } else {
        await navigator.clipboard.writeText(url);
        toast("Tautan disalin, berlaku 10 menit");
      }
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  return { del, retry, move, createFolder, renameFolder, deleteFolder, openFile, share };
}
type Actions = ReturnType<typeof useLibraryActions>;

export function Library() {
  const trpc = useTRPC();
  const router = useRouter();
  const params = useSearchParams();
  const user = useUser();
  const actions = useLibraryActions();

  const { data: docs, isPending } = useQuery({
    ...trpc.document.list.queryOptions(),
    refetchInterval: (q) => (q.state.data?.some((d) => docState(d) === "busy") ? 3000 : false),
  });
  const { data: folders = [] } = useQuery(trpc.folder.list.queryOptions());

  const folderParam = params.get("folder");
  const folderId = folders.some((f) => f.id === folderParam) ? folderParam : null;
  const setFolder = (id: string | null) => {
    setTab("all");
    router.replace(id ? `/documents?folder=${id}` : "/documents", { scroll: false });
  };

  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");
  const [q, setQ] = useState("");
  const [upload, setUpload] = useState<{ files?: File[] } | null>(params.get("upload") ? {} : null);
  const [confirmDel, setConfirmDel] = useState<Doc | null>(null);
  const [moving, setMoving] = useState<Doc | null>(null);
  const [pageDrag, setPageDrag] = useState(false);

  const all = docs ?? [];
  const inFolder = folderId ? all.filter((d) => d.folderId === folderId) : all;
  const search = q.trim().toLowerCase();
  const rows = inFolder
    .filter((d) => tab === "all" || docState(d) === tab)
    .filter((d) => !search || d.name.toLowerCase().includes(search));
  const currentFolder = folders.find((f) => f.id === folderId);

  const onPageDrop = (e: DragEvent) => {
    e.preventDefault();
    setPageDrag(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) setUpload({ files });
  };

  const shared = { actions, onDelete: setConfirmDel, onMove: setMoving, onReupload: () => setUpload({}) };

  return (
    <div className="flex h-dvh bg-white text-zinc-900">
      <AppSidebar quota="documents">
        <FolderNav folders={folders} docs={all} active={folderId} onPick={setFolder} actions={actions} />
      </AppSidebar>

      {/* Desktop */}
      <main
        className="relative hidden min-w-0 flex-1 flex-col overflow-auto md:flex"
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          if (!pageDrag) setPageDrag(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setPageDrag(false);
        }}
        onDrop={onPageDrop}
      >
        <header className="flex flex-wrap items-center gap-3 px-8 pt-5">
          <h1 className="m-0 mr-auto text-[22px] font-semibold tracking-tight">{currentFolder?.name ?? "Semua dokumen"}</h1>
          <SearchBox value={q} onChange={setQ} className="w-[260px]" />
          <Button onClick={() => setUpload({})}>
            <IconPlus size={16} strokeWidth={2.2} />
            Upload
          </Button>
        </header>
        <div role="tablist" aria-label="Saring dokumen" className="flex gap-1.5 border-b border-zinc-100 px-8 pt-4">
          {TABS.map((t) => {
            const on = tab === t.key;
            const n = inFolder.filter((d) => t.key === "all" || docState(d) === t.key).length;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.key)}
                className={cx(
                  "flex h-10 cursor-pointer items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors",
                  on ? "border-zinc-900 text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-900",
                )}
              >
                {t.label}
                <span className="rounded-full bg-zinc-100 px-[7px] py-px text-xs text-zinc-500">{n}</span>
              </button>
            );
          })}
        </div>

        {isPending ? (
          <div className="flex flex-col gap-2 px-8 pt-5">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="h-[62px] animate-pulse rounded-[10px] bg-zinc-50" />
            ))}
          </div>
        ) : rows.length ? (
          <div className="px-8 pt-2 pb-8">
            <div className="grid grid-cols-[minmax(0,1fr)_160px_120px_120px] gap-4 px-3 py-2.5 text-xs text-zinc-400">
              <span>Nama</span>
              <span>Keadaan</span>
              <span>Diubah</span>
              <span />
            </div>
            {rows.map((d, i) => (
              <DesktopRow key={d.id} doc={d} index={i} folders={folders} {...shared} />
            ))}
          </div>
        ) : (
          <EmptyState
            filtered={inFolder.length > 0}
            folderName={currentFolder?.name}
            onUpload={() => setUpload({})}
            onReset={() => {
              setQ("");
              setTab("all");
            }}
          />
        )}

        {pageDrag && (
          <div className="a-fade pointer-events-none absolute inset-3 z-10 grid place-items-center rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/80">
            <span className="flex flex-col items-center gap-2.5 font-medium text-indigo-700">
              <span className="a-bob grid size-14 place-items-center rounded-2xl bg-white">
                <IconUpload size={26} />
              </span>
              Lepas untuk upload{currentFolder ? ` ke ${currentFolder.name}` : ""}
            </span>
          </div>
        )}
      </main>

      {/* HP */}
      <MobileLibrary
        user={user}
        docs={all}
        loading={isPending}
        folders={folders}
        onUpload={() => setUpload({})}
        {...shared}
      />
      <MobileNav />

      <UploadFlow
        open={upload !== null}
        initialFiles={upload?.files}
        defaultFolderId={folderId}
        onClose={() => {
          setUpload(null);
          if (params.get("upload")) router.replace("/documents", { scroll: false });
        }}
      />
      <ConfirmDialog
        open={confirmDel !== null}
        onClose={() => setConfirmDel(null)}
        title="Hapus dokumen ini?"
        body={
          <>
            <b className="font-medium text-zinc-900">{confirmDel?.name}</b> dan semua chat tentangnya akan dihapus permanen. Ini tidak bisa
            dibatalkan.
          </>
        }
        confirmLabel="Hapus"
        destructive
        loading={actions.del.isPending}
        onConfirm={() => confirmDel && actions.del.mutate({ id: confirmDel.id }, { onSettled: () => setConfirmDel(null) })}
      />
      <MoveDialog doc={moving} folders={folders} onClose={() => setMoving(null)} actions={actions} />
    </div>
  );
}

function SearchBox({ value, onChange, className, mobile }: { value: string; onChange: (v: string) => void; className?: string; mobile?: boolean }) {
  return (
    <label className={cx("relative flex items-center", className)}>
      <IconSearch size={16} className={cx("pointer-events-none absolute text-zinc-400", mobile ? "left-3.5" : "left-3")} />
      <span className="sr-only">Cari dokumen</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={mobile ? "Cari dokumen" : "Cari nama dokumen"}
        className={cx(
          "w-full",
          mobile
            ? "h-11 rounded-xl border-0 bg-zinc-100 pr-3.5 pl-10 text-base outline-none"
            : "field h-10 pl-9 text-sm",
        )}
      />
    </label>
  );
}

/* --------------------------------- Folder -------------------------------- */

function FolderNav({
  folders,
  docs,
  active,
  onPick,
  actions,
}: {
  folders: Folder[];
  docs: Doc[];
  active: string | null;
  onPick: (id: string | null) => void;
  actions: Actions;
}) {
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Folder | null>(null);
  const count = (id: string) => docs.filter((d) => d.folderId === id).length;

  const items: { id: string | null; name: string; dot: string; n: number; folder?: Folder }[] = [
    { id: null, name: "Semua dokumen", dot: "bg-zinc-900", n: docs.length },
    ...folders.map((f) => ({ id: f.id, name: f.name, dot: FOLDER_DOT[f.color], n: count(f.id), folder: f })),
  ];

  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-center justify-between px-2.5 pt-3 pb-1.5 text-xs text-zinc-400">
        Folder
        <button
          type="button"
          aria-label="Buat folder"
          onClick={() => setCreating(true)}
          className="grid size-6 cursor-pointer place-items-center rounded-md text-zinc-500 hover:bg-zinc-200/70"
        >
          <IconPlus size={14} />
        </button>
      </span>
      {items.map((it) =>
        editing && editing === it.id ? (
          <FolderNameInput
            key={it.id}
            initial={it.name}
            dot={it.dot}
            onCancel={() => setEditing(null)}
            onSave={(name) => actions.renameFolder.mutate({ id: it.id!, name }, { onSettled: () => setEditing(null) })}
          />
        ) : (
          <div key={it.id ?? "all"} className="group relative">
            <button
              type="button"
              onClick={() => onPick(it.id)}
              aria-current={active === it.id ? "true" : undefined}
              className={cx(
                "flex h-[34px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-zinc-100",
                active === it.id && "bg-zinc-100 font-medium",
              )}
            >
              <span className={cx("size-2 shrink-0 rounded-[2px]", it.dot)} />
              <span className="min-w-0 flex-1 truncate">{it.name}</span>
              <span className={cx("text-xs text-zinc-400", it.folder && "group-hover:invisible group-focus-within:invisible")}>{it.n}</span>
            </button>
            {it.folder && (
              <span className="absolute top-1 right-1 hidden gap-0.5 group-focus-within:flex group-hover:flex">
                <button
                  type="button"
                  aria-label={`Ganti nama ${it.name}`}
                  onClick={() => setEditing(it.id)}
                  className="grid size-[26px] cursor-pointer place-items-center rounded-md text-zinc-500 hover:bg-zinc-200"
                >
                  <IconPencil size={13} />
                </button>
                <button
                  type="button"
                  aria-label={`Hapus folder ${it.name}`}
                  onClick={() => setRemoving(it.folder!)}
                  className="grid size-[26px] cursor-pointer place-items-center rounded-md text-zinc-500 hover:bg-zinc-200 hover:text-red-600"
                >
                  <IconTrash size={13} />
                </button>
              </span>
            )}
          </div>
        ),
      )}
      {creating && (
        <FolderNameInput
          initial=""
          dot={FOLDER_DOT[FOLDER_COLORS[folders.length % FOLDER_COLORS.length]!]}
          onCancel={() => setCreating(false)}
          onSave={(name) =>
            actions.createFolder.mutate(
              { name, color: FOLDER_COLORS[folders.length % FOLDER_COLORS.length] },
              {
                onSuccess: (f) => onPick(f.id),
                onSettled: () => setCreating(false),
              },
            )
          }
        />
      )}
      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={`Hapus folder ${removing?.name ?? ""}?`}
        body="Dokumen di dalamnya tidak ikut terhapus. Dokumennya pindah ke Semua dokumen tanpa folder."
        confirmLabel="Hapus folder"
        destructive
        loading={actions.deleteFolder.isPending}
        onConfirm={() =>
          removing &&
          actions.deleteFolder.mutate(
            { id: removing.id },
            {
              onSuccess: () => active === removing.id && onPick(null),
              onSettled: () => setRemoving(null),
            },
          )
        }
      />
    </div>
  );
}

function FolderNameInput({
  initial,
  dot,
  onSave,
  onCancel,
}: {
  initial: string;
  dot: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState(initial);
  const done = useRef(false);
  const submit = () => {
    if (done.current) return;
    done.current = true;
    const name = v.trim();
    if (name && name !== initial) onSave(name);
    else onCancel();
  };
  return (
    <form
      className="a-in flex h-[34px] items-center gap-2.5 rounded-lg bg-white px-2.5 ring-1 ring-zinc-300"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <span className={cx("size-2 shrink-0 rounded-[2px]", dot)} />
      <input
        autoFocus
        value={v}
        maxLength={40}
        onChange={(e) => setV(e.target.value)}
        onBlur={submit}
        onKeyDown={(e) => e.key === "Escape" && ((done.current = true), onCancel())}
        placeholder="Nama folder"
        aria-label="Nama folder"
        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
      />
    </form>
  );
}

function MoveDialog({ doc, folders, onClose, actions }: { doc: Doc | null; folders: Folder[]; onClose: () => void; actions: Actions }) {
  const [creating, setCreating] = useState("");
  const options = [...folders.map((f) => ({ id: f.id as string | null, name: f.name, dot: FOLDER_DOT[f.color] })), { id: null, name: "Tanpa folder", dot: "bg-zinc-300" }];
  const moveTo = (folderId: string | null) => doc && actions.move.mutate({ id: doc.id, folderId }, { onSuccess: onClose });
  return (
    <Modal open={doc !== null} onClose={onClose} labelledBy="move-title" className="md:max-w-[420px]">
      <div className="flex items-center px-5 pt-4">
        <h2 id="move-title" className="m-0 mr-auto min-w-0 truncate text-lg font-semibold">
          Pindahkan ke folder
        </h2>
        <CloseButton onClick={onClose} />
      </div>
      <p className="m-0 truncate px-5 text-[13px] text-zinc-500">{doc?.name}</p>
      <ul className="m-0 flex list-none flex-col gap-0.5 overflow-y-auto p-3">
        {options.map((o) => {
          const here = (doc?.folderId ?? null) === o.id;
          return (
            <li key={o.id ?? "none"}>
              <button
                type="button"
                disabled={here || actions.move.isPending}
                onClick={() => moveTo(o.id)}
                className="press flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-[15px] hover:bg-zinc-100 disabled:cursor-default disabled:hover:bg-transparent"
              >
                <span className={cx("size-2.5 rounded-[3px]", o.dot)} />
                <span className="flex-1">{o.name}</span>
                {here && <IconCheck size={16} className="text-zinc-500" />}
              </button>
            </li>
          );
        })}
      </ul>
      <form
        className="flex gap-2 border-t border-zinc-100 px-5 pt-3 pb-5"
        onSubmit={(e) => {
          e.preventDefault();
          const name = creating.trim();
          if (!name || !doc) return;
          actions.createFolder.mutate(
            { name, color: FOLDER_COLORS[folders.length % FOLDER_COLORS.length] },
            {
              onSuccess: (f) => {
                setCreating("");
                moveTo(f.id);
              },
            },
          );
        }}
      >
        <input
          value={creating}
          onChange={(e) => setCreating(e.target.value)}
          maxLength={40}
          placeholder="Folder baru"
          aria-label="Nama folder baru"
          className="field h-10 min-w-0 flex-1 text-sm"
        />
        <Button type="submit" variant="outline" disabled={!creating.trim()} loading={actions.createFolder.isPending}>
          Buat & pindahkan
        </Button>
      </form>
    </Modal>
  );
}

/* ---------------------------------- Rows --------------------------------- */

type RowProps = {
  doc: Doc;
  actions: Actions;
  onDelete: (d: Doc) => void;
  onMove: (d: Doc) => void;
  onReupload: () => void;
};

function StatusBadge({ state }: { state: DocState }) {
  if (state === "ready")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-[3px] text-green-700">
        <span className="size-1.5 rounded-full bg-green-600" />
        Siap ditanya
      </span>
    );
  if (state === "busy")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-[3px]">
        <span className="a-spin size-2.5 rounded-full border-2 border-zinc-900 border-r-transparent" />
        <span className="a-shimmer">Sedang dibaca</span>
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-[3px] text-red-700">
      <IconAlert size={12} strokeWidth={2.6} />
      Belum bisa dibaca
    </span>
  );
}

function subline(d: Doc, state: DocState) {
  if (state === "failed") return d.error ?? "Dokumen ini belum bisa dibaca. Coba upload lagi.";
  if (state === "busy") return d.status === "uploaded" ? "Menunggu giliran dibaca" : "Sedang dibaca, sebentar lagi siap";
  const parts = [d.pageCount ? `${d.pageCount} halaman` : null, d.chats ? `${d.chats} chat` : null].filter(Boolean);
  return parts.join(" · ") || "Siap ditanya";
}

function DesktopRow({ doc: d, index, folders, actions, onDelete, onMove, onReupload }: RowProps & { index: number; folders: Folder[] }) {
  const state = docState(d);
  const folder = folders.find((f) => f.id === d.folderId);
  const [menu, setMenu] = useState(false);
  const name = (
    <>
      <FileTile type={fileType(d.name, d.mimeType)} />
      <span className="min-w-0">
        <b className="block truncate font-medium">{d.name}</b>
        <span className={cx("line-clamp-1 text-[13px]", state === "failed" ? "text-red-700" : "text-zinc-500")}>
          {folder && (
            <span className="mr-1.5 inline-flex items-center gap-1 text-zinc-500">
              <span className={cx("size-1.5 rounded-[2px]", FOLDER_DOT[folder.color])} />
              {folder.name} ·
            </span>
          )}
          {subline(d, state)}
        </span>
      </span>
    </>
  );
  return (
    <div
      className={cx(
        "group a-in grid grid-cols-[minmax(0,1fr)_160px_120px_120px] items-center gap-4 rounded-[10px] border-b border-zinc-100 p-3 transition-colors hover:bg-zinc-50",
        menu && "relative z-10",
      )}
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms`, ["--in-y" as string]: "8px" }}
    >
      {state === "ready" ? (
        <Link href={`/chat?doc=${d.id}`} className="flex min-w-0 items-center gap-3">
          {name}
        </Link>
      ) : (
        <span className="flex min-w-0 items-center gap-3">{name}</span>
      )}
      <span className="text-[13px]">
        <StatusBadge state={state} />
      </span>
      <span className="text-[13px] text-zinc-500" title={new Date(d.updatedAt).toLocaleString("id-ID")}>
        {relativeTime(d.updatedAt)}
      </span>
      <span
        className={cx(
          "relative flex justify-end gap-0.5 transition-opacity",
          menu ? "opacity-100" : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100",
        )}
      >
        {state === "failed" && (
          <Button variant="outline" size="sm" onClick={onReupload}>
            Upload lagi
          </Button>
        )}
        {state === "ready" && (
          <Link
            href={`/chat?doc=${d.id}`}
            aria-label={`Tanya ${d.name}`}
            className="grid size-9 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100"
          >
            <IconChat size={16} />
          </Link>
        )}
        <button
          type="button"
          aria-label={`Pilihan lain untuk ${d.name}`}
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu((v) => !v)}
          className="grid size-9 cursor-pointer place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100"
        >
          <IconDots />
        </button>
        {menu && (
          <Menu onClose={() => setMenu(false)}>
            {state === "ready" && (
              <MenuLink href={`/chat?doc=${d.id}`} icon={<IconChat size={15} />}>
                Tanya dokumen ini
              </MenuLink>
            )}
            <MenuItem icon={<IconEye size={15} />} onClick={() => void actions.openFile(d)}>
              Buka file asli
            </MenuItem>
            <MenuItem icon={<IconMove size={15} />} onClick={() => onMove(d)}>
              Pindahkan ke folder
            </MenuItem>
            {state === "failed" && (
              <MenuItem icon={<IconRefresh size={15} />} onClick={() => actions.retry.mutate({ id: d.id })}>
                Coba baca ulang
              </MenuItem>
            )}
            <MenuItem icon={<IconTrash size={15} />} danger onClick={() => onDelete(d)}>
              Hapus
            </MenuItem>
          </Menu>
        )}
      </span>
    </div>
  );
}

function Menu({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const els = Array.from(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
        const i = els.indexOf(document.activeElement as HTMLElement);
        els[(i + (e.key === "ArrowDown" ? 1 : -1) + els.length) % els.length]?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <div
      ref={ref}
      role="menu"
      onClick={onClose}
      className="a-pop absolute top-10 right-0 z-20 flex w-[220px] origin-top-right flex-col rounded-xl border border-zinc-200 bg-white p-1 shadow-[0_12px_32px_rgba(24,24,27,.12)]"
    >
      {children}
    </div>
  );
}

const menuItemClass = (danger?: boolean) =>
  cx(
    "flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm outline-none hover:bg-zinc-100 focus:bg-zinc-100",
    danger && "text-red-600",
  );

function MenuItem({ icon, children, onClick, danger }: { icon: ReactNode; children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className={menuItemClass(danger)}>
      {icon}
      {children}
    </button>
  );
}

function MenuLink({ icon, children, href }: { icon: ReactNode; children: ReactNode; href: string }) {
  return (
    <Link role="menuitem" href={href} className={menuItemClass()}>
      {icon}
      {children}
    </Link>
  );
}

function EmptyState({
  filtered,
  folderName,
  onUpload,
  onReset,
}: {
  filtered: boolean;
  folderName?: string;
  onUpload: () => void;
  onReset: () => void;
}) {
  const title = filtered ? "Tidak ada yang cocok" : folderName ? `Folder ${folderName} masih kosong` : "Belum ada dokumen";
  const text = filtered
    ? "Coba kata kunci lain, atau lihat semua dokumen."
    : "Upload PDF, TXT, atau Markdown. Setelah dibaca, kamu bisa langsung bertanya dan dapat jawaban beserta halamannya.";
  return (
    <div className="m-auto flex max-w-[380px] flex-col items-center gap-3.5 px-8 py-16 text-center">
      <span className="a-bob grid size-16 place-items-center rounded-[18px] bg-zinc-100 text-zinc-500">
        <IconDocPlus size={28} strokeWidth={1.6} />
      </span>
      <h2 className="m-0 text-lg font-semibold">{title}</h2>
      <p className="m-0 leading-relaxed text-zinc-500">{text}</p>
      {filtered ? (
        <Button variant="outline" onClick={onReset}>
          Tampilkan semua
        </Button>
      ) : (
        <Button onClick={onUpload}>Upload dokumen</Button>
      )}
    </div>
  );
}

/* ---------------------------------- HP ----------------------------------- */

const SWIPE = 144;

function MobileLibrary({
  user,
  docs,
  loading,
  folders,
  onUpload,
  ...shared
}: {
  user: { name: string };
  docs: Doc[];
  loading: boolean;
  folders: Folder[];
  onUpload: () => void;
} & Omit<RowProps, "doc">) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const filters = useMemo(
    () => [
      { key: "all", label: "Semua", test: () => true },
      ...folders.map((f) => ({ key: f.id, label: f.name, test: (d: Doc) => d.folderId === f.id })),
      { key: "busy", label: "Diproses", test: (d: Doc) => docState(d) === "busy" },
      { key: "failed", label: "Gagal dibaca", test: (d: Doc) => docState(d) === "failed" },
    ],
    [folders],
  );
  const active = filters.find((f) => f.key === filter) ?? filters[0]!;
  const search = q.trim().toLowerCase();
  const rows = docs.filter(active.test).filter((d) => !search || d.name.toLowerCase().includes(search));

  return (
    <div className="relative flex h-dvh min-w-0 flex-1 flex-col bg-stone-50 md:hidden">
      <div className="flex shrink-0 flex-col gap-3.5 px-4 pt-[max(20px,env(safe-area-inset-top))] pb-2">
        <div className="flex items-center justify-between">
          <h1 className="m-0 text-[32px] font-semibold tracking-[-0.03em]">Dokumen</h1>
          <Link href="/settings" aria-label="Akun">
            <Avatar name={user.name} size={36} className="bg-zinc-200 text-zinc-900" />
          </Link>
        </div>
        <SearchBox value={q} onChange={setQ} mobile />
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {filters.map((f) => {
            const on = active.key === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.key)}
                className={cx(
                  "press h-9 shrink-0 rounded-full border px-3.5 text-sm transition-colors duration-200",
                  on ? "border-zinc-900 bg-zinc-900 text-zinc-50" : "border-zinc-200 bg-white text-zinc-900",
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto pt-2 pb-[150px]" onScroll={() => open && setOpen(null)}>
        {loading ? (
          <div className="flex flex-col gap-1 px-4">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="h-[72px] animate-pulse rounded-xl bg-zinc-100" />
            ))}
          </div>
        ) : rows.length ? (
          <>
            <span className="block px-4 py-2 text-xs font-medium text-zinc-500">Geser kiri untuk aksi</span>
            {rows.map((d, i) => (
              <MobileRow
                key={d.id}
                doc={d}
                index={i}
                open={open === d.id}
                peek={i === 0 && !touched}
                onOpen={(v) => {
                  setTouched(true);
                  setOpen(v ? d.id : null);
                }}
                {...shared}
              />
            ))}
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 px-8 py-14 text-center">
            <span className="a-bob grid size-14 place-items-center rounded-2xl bg-zinc-100 text-zinc-500">
              <IconFolder size={24} />
            </span>
            <b className="font-semibold">{docs.length ? "Tidak ada yang cocok" : "Belum ada dokumen"}</b>
            <p className="m-0 text-sm text-zinc-500">
              {docs.length ? "Coba kata kunci atau saringan lain." : "Ketuk Upload untuk menambah PDF, TXT, atau foto dokumen."}
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onUpload}
        aria-label="Upload dokumen"
        className="a-pop press fixed right-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-20 flex h-14 items-center gap-2 rounded-[18px] bg-zinc-900 pr-5 pl-4 text-[15px] font-medium text-zinc-50 shadow-[0_12px_28px_rgba(24,24,27,.28)]"
        style={{ animationDelay: "0.5s" }}
      >
        <IconPlus size={20} strokeWidth={2.2} />
        Upload
      </button>
    </div>
  );
}

function MobileRow({
  doc: d,
  index,
  open,
  peek,
  onOpen,
  actions,
  onDelete,
  onMove,
}: RowProps & { index: number; open: boolean; peek: boolean; onOpen: (v: boolean) => void }) {
  const state = docState(d);
  const drag = useRef<{ x: number; y: number; dx: number; axis: "x" | "y" | null } | null>(null);
  const [dx, setDx] = useState<number | null>(null);
  const base = open ? -SWIPE : 0;
  const x = dx === null ? base : Math.max(-SWIPE - 24, Math.min(0, base + dx));

  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, axis: null };
  };
  const move = (e: PointerEvent) => {
    const s = drag.current;
    if (!s) return;
    const mx = e.clientX - s.x;
    const my = e.clientY - s.y;
    if (!s.axis && Math.hypot(mx, my) > 8) {
      s.axis = Math.abs(mx) > Math.abs(my) ? "x" : "y";
      if (s.axis === "x") (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (s.axis === "x") {
      s.dx = mx;
      setDx(mx);
    }
  };
  const up = () => {
    const s = drag.current;
    drag.current = null;
    if (!s || s.axis !== "x") return setDx(null);
    setDx(null);
    onOpen(base + s.dx < -SWIPE / 2);
  };

  const meta = subline(d, state);
  const body = (
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="truncate text-[15px] font-medium">{d.name}</span>
      {state === "busy" ? (
        <span className="flex flex-col gap-1.5">
          <span className="text-xs text-indigo-600">{meta}</span>
          <span className="h-1 overflow-hidden rounded bg-zinc-200">
            <span className="a-indeterminate block h-full rounded bg-indigo-600" />
          </span>
        </span>
      ) : (
        <span className={cx("line-clamp-2 text-[13px]", state === "failed" ? "text-red-700" : "text-zinc-500")}>
          {state === "ready" ? `${meta} · ${relativeTime(d.updatedAt).toLowerCase()}` : meta}
        </span>
      )}
    </span>
  );

  return (
    <div className="a-in relative overflow-hidden" style={{ animationDelay: `${Math.min(index, 10) * 0.06}s`, ["--in-y" as string]: "12px" }}>
      <div className={cx("absolute inset-y-0 right-0 flex", x === 0 && !peek && "invisible")} aria-hidden={!open}>
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={() => {
            onOpen(false);
            void actions.share(d);
          }}
          className="flex w-[72px] flex-col items-center justify-center gap-1 bg-indigo-600 text-xs text-white"
        >
          <IconShare size={20} />
          Bagikan
        </button>
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={() => {
            onOpen(false);
            onDelete(d);
          }}
          className="flex w-[72px] flex-col items-center justify-center gap-1 bg-red-600 text-xs text-white"
        >
          <IconTrash size={20} />
          Hapus
        </button>
      </div>
      <div
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          if (open) {
            e.preventDefault();
            e.stopPropagation();
            onOpen(false);
          }
        }}
        className={cx(
          "relative flex min-h-[72px] touch-pan-y items-center gap-3 bg-stone-50 py-3 pr-2 pl-4 select-none",
          peek && !open && dx === null && "a-peek",
        )}
        style={{ transform: `translateX(${x}px)`, transition: dx === null ? "transform .35s cubic-bezier(.2,.9,.25,1)" : "none" }}
      >
        <span
          className={cx(
            "grid h-[52px] w-11 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-white font-mono text-[10px] font-semibold",
            fileType(d.name, d.mimeType) === "PDF" ? "text-red-600" : "text-zinc-600",
          )}
        >
          {fileType(d.name, d.mimeType)}
        </span>
        {state === "ready" ? (
          <Link href={`/chat?doc=${d.id}`} className="flex min-w-0 flex-1" draggable={false}>
            {body}
          </Link>
        ) : (
          body
        )}
        <MobileKebab doc={d} state={state} actions={actions} onDelete={onDelete} onMove={onMove} onOpen={onOpen} open={open} />
      </div>
    </div>
  );
}

function MobileKebab({
  doc: d,
  state,
  actions,
  onDelete,
  onMove,
  onOpen,
  open,
}: {
  doc: Doc;
  state: DocState;
  actions: Actions;
  onDelete: (d: Doc) => void;
  onMove: (d: Doc) => void;
  onOpen: (v: boolean) => void;
  open: boolean;
}) {
  const [sheet, setSheet] = useState(false);
  const run = (fn: () => void) => () => {
    setSheet(false);
    fn();
  };
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (open) onOpen(false);
          else setSheet(true);
        }}
        aria-label={`Aksi untuk ${d.name}`}
        className="press grid size-11 shrink-0 place-items-center rounded-xl text-zinc-600"
      >
        {state === "busy" ? <Spinner size={14} className="border-indigo-600" /> : <IconDots vertical size={18} />}
      </button>
      <Modal open={sheet} onClose={() => setSheet(false)} labelledBy={`sheet-${d.id}`}>
        <div className="flex flex-col px-3 pt-2 pb-6">
          <h2 id={`sheet-${d.id}`} className="mx-3 mt-1 mb-2 truncate text-base font-semibold">
            {d.name}
          </h2>
          {state === "ready" && (
            <Link href={`/chat?doc=${d.id}`} className="press flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] active:bg-zinc-100">
              <IconChat size={18} /> Tanya dokumen ini
            </Link>
          )}
          <SheetItem icon={<IconEye size={18} />} onClick={run(() => void actions.openFile(d))}>
            Buka file asli
          </SheetItem>
          <SheetItem icon={<IconShare size={18} />} onClick={run(() => void actions.share(d))}>
            Bagikan
          </SheetItem>
          <SheetItem icon={<IconMove size={18} />} onClick={run(() => onMove(d))}>
            Pindahkan ke folder
          </SheetItem>
          {state === "failed" && (
            <SheetItem icon={<IconRefresh size={18} />} onClick={run(() => actions.retry.mutate({ id: d.id }))}>
              Coba baca ulang
            </SheetItem>
          )}
          <SheetItem icon={<IconTrash size={18} />} danger onClick={run(() => onDelete(d))}>
            Hapus
          </SheetItem>
        </div>
      </Modal>
    </>
  );
}

function SheetItem({ icon, children, onClick, danger }: { icon: ReactNode; children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx("press flex h-12 items-center gap-3 rounded-xl px-3 text-left text-[15px] active:bg-zinc-100", danger && "text-red-600")}
    >
      {icon}
      {children}
    </button>
  );
}
