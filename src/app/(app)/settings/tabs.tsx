"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent, type ReactNode } from "react";

import { useUser } from "@/components/app/session";
import { cx } from "@/components/ui/cx";
import { IconLock, IconMonitor, IconPhone } from "@/components/ui/icons";
import { Avatar, Button, buttonClass, Switch } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";
import { useTRPC } from "@/trpc/react";

import {
  ago,
  asLanguage,
  authErrorMessage,
  deviceLabel,
  LANGUAGES,
  SESSIONS_KEY,
  useSessions,
  type AnswerLanguage,
  type TabId,
} from "./shared";

export function TabContent({ tab }: { tab: TabId }) {
  switch (tab) {
    case "profil":
      return <ProfileTab />;
    case "keamanan":
      return <SecurityTab />;
    case "data":
      return <DataTab />;
    case "hapus":
      return <DeleteTab />;
  }
}

const H1 = ({ children }: { children: ReactNode }) => (
  <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em] max-md:hidden">{children}</h1>
);
const LABEL = "flex flex-col gap-1.5 text-sm font-medium";
const HINT = "text-[13px] font-normal text-zinc-500";
const ERROR = "text-[13px] font-normal text-red-700";

/* --------------------------------- Profil --------------------------------- */

function ProfileTab() {
  const { data } = authClient.useSession();
  if (!data)
    return (
      <div className="flex flex-col gap-6">
        <H1>Profil</H1>
        <div className="h-16 w-16 animate-pulse rounded-full bg-zinc-100" />
        <div className="h-[70px] animate-pulse rounded-[10px] bg-zinc-100" />
        <div className="h-[70px] animate-pulse rounded-[10px] bg-zinc-100" />
      </div>
    );
  return <ProfileForm initial={data.user} />;
}

function ProfileForm({
  initial,
}: {
  initial: { name: string; answerLanguage?: string | null; notifyReady?: boolean | null; notifyQuota?: boolean | null };
}) {
  const user = useUser();
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(initial.name);
  const [lang, setLang] = useState<AnswerLanguage>(asLanguage(initial.answerLanguage));
  const [notifyReady, setNotifyReady] = useState(initial.notifyReady ?? true);
  const [notifyQuota, setNotifyQuota] = useState(initial.notifyQuota ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Nama tidak boleh kosong.");
      return;
    }
    setError(null);
    setSaving(true);
    const res = await authClient.updateUser({ name: trimmed, answerLanguage: lang, notifyReady, notifyQuota });
    setSaving(false);
    if (res.error) {
      toast(authErrorMessage(res.error), "error");
      return;
    }
    toast("Tersimpan");
    router.refresh();
  }

  const toggles = [
    {
      t: "Email saat dokumen siap ditanya",
      d: "Berguna untuk file besar atau hasil scan.",
      on: notifyReady,
      set: setNotifyReady,
    },
    {
      t: "Email saat kuota hampir habis",
      d: "Kami kabari waktu tersisa 10 pertanyaan.",
      on: notifyQuota,
      set: setNotifyQuota,
    },
  ];

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <H1>Profil</H1>
      <Avatar name={name || user.name} size={64} />
      <label className={LABEL}>
        Nama
        <input
          className="field font-normal"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!error || undefined}
          autoComplete="name"
        />
        {error && <span className={ERROR}>{error}</span>}
      </label>
      <label className={LABEL}>
        Email
        <input className="field font-normal" value={user.email} disabled />
        {!user.hasPassword && <span className={HINT}>Kamu masuk pakai Google, jadi email mengikuti akun Google-mu.</span>}
      </label>
      <label className={LABEL}>
        Bahasa jawaban
        <select className="field px-2.5 font-normal" value={lang} onChange={(e) => setLang(asLanguage(e.target.value))}>
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-col gap-1 border-t border-zinc-100 pt-2">
        {toggles.map((t) => (
          <div key={t.t} className="flex items-center gap-4 py-3">
            <span className="flex-1">
              <b className="block text-[15px] font-medium">{t.t}</b>
              <span className="text-[13px] text-zinc-500">{t.d}</span>
            </span>
            <Switch checked={t.on} onChange={t.set} label={t.t} />
          </div>
        ))}
      </div>
      <Button type="submit" loading={saving} className="self-start max-md:h-11">
        Simpan
      </Button>
    </form>
  );
}

/* -------------------------------- Keamanan -------------------------------- */

function SecurityTab() {
  const user = useUser();
  return (
    <div className="flex flex-col gap-6">
      <H1>Keamanan</H1>
      {user.hasPassword ? (
        <PasswordSection />
      ) : (
        <section className="flex flex-col gap-1.5 rounded-[14px] border border-zinc-200 p-5">
          <h2 className="m-0 text-base font-semibold">Kata sandi</h2>
          <p className="m-0 text-sm text-zinc-500">
            Kamu masuk pakai Google, jadi tidak ada kata sandi DocuChat untuk diganti. Keamanan akunmu mengikuti akun Google.
          </p>
        </section>
      )}
      <DevicesSection />
    </div>
  );
}

const strongEnough = (p: string) => p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p);

function PasswordSection() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const id = useId();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<{ field: "current" | "next"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!current) return setError({ field: "current", text: "Isi kata sandi sekarang." });
    if (!strongEnough(next))
      return setError({ field: "next", text: "Belum memenuhi syarat: minimal 8 karakter, ada huruf besar, huruf kecil, dan angka." });
    if (next === current) return setError({ field: "next", text: "Kata sandi baru harus beda dari yang sekarang." });
    setError(null);
    setSaving(true);
    const res = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
    setSaving(false);
    if (res.error) {
      const code = res.error.code;
      setError({ field: code === "INVALID_PASSWORD" ? "current" : "next", text: authErrorMessage(res.error) });
      return;
    }
    setCurrent("");
    setNext("");
    toast("Kata sandi diganti. Perangkat lain sudah dikeluarkan.");
    void queryClient.invalidateQueries({ queryKey: SESSIONS_KEY });
  }

  return (
    <form
      onSubmit={submit}
      aria-labelledby={`${id}-h`}
      className="flex flex-col gap-3.5 rounded-[14px] border border-zinc-200 p-5"
    >
      <h2 id={`${id}-h`} className="m-0 text-base font-semibold">
        Kata sandi
      </h2>
      <label className={LABEL}>
        Kata sandi sekarang
        <input
          className="field font-normal"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          aria-invalid={error?.field === "current" || undefined}
        />
        {error?.field === "current" && <span className={ERROR}>{error.text}</span>}
      </label>
      <label className={LABEL}>
        Kata sandi baru
        <input
          className="field font-normal"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          aria-invalid={error?.field === "next" || undefined}
        />
        {error?.field === "next" ? (
          <span className={ERROR}>{error.text}</span>
        ) : (
          <span className={HINT}>Minimal 8 karakter, ada huruf besar, huruf kecil, dan angka.</span>
        )}
      </label>
      <Button type="submit" loading={saving} className="self-start max-md:h-11">
        Ganti kata sandi
      </Button>
    </form>
  );
}

function DevicesSection() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: auth } = authClient.useSession();
  const { data, isPending, isError } = useSessions();
  const [revoking, setRevoking] = useState<string | null>(null);
  const currentId = auth?.session.id;

  async function revoke(token: string) {
    setRevoking(token);
    const res = await authClient.revokeSession({ token });
    setRevoking(null);
    if (res.error) {
      toast(authErrorMessage(res.error), "error");
      return;
    }
    toast("Perangkat dikeluarkan");
    void queryClient.invalidateQueries({ queryKey: SESSIONS_KEY });
  }

  const rows = [...(data?.sessions ?? [])].sort(
    (a, b) =>
      Number(b.id === currentId) - Number(a.id === currentId) ||
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  return (
    <section className="flex flex-col gap-1 rounded-[14px] border border-zinc-200 p-5">
      <h2 className="m-0 mb-2 text-base font-semibold">Perangkat yang sedang masuk</h2>
      {isPending &&
        [0, 1].map((i) => <div key={i} className="my-2 h-11 animate-pulse rounded-lg bg-zinc-100" />)}
      {isError && <p className="m-0 text-sm text-red-700">Daftar perangkat gagal dimuat. Muat ulang halaman.</p>}
      {data &&
        rows.map((s) => {
          const { label, mobile } = deviceLabel(s.userAgent);
          const Icon = mobile ? IconPhone : IconMonitor;
          const isCurrent = s.id === currentId;
          return (
            <div key={s.id} className="flex items-center gap-3.5 border-t border-zinc-100 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-zinc-100 text-zinc-600">
                <Icon size={18} strokeWidth={1.8} />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm font-medium">{label}</b>
                <span className={cx("text-[13px]", isCurrent ? "text-green-700" : "text-zinc-500")}>
                  {isCurrent ? "Perangkat ini" : `Aktif ${ago(s.updatedAt, data.fetchedAt)}`}
                </span>
              </span>
              {!isCurrent && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-[34px] max-md:h-11"
                  loading={revoking === s.token}
                  onClick={() => revoke(s.token)}
                >
                  Keluarkan
                </Button>
              )}
            </div>
          );
        })}
    </section>
  );
}

/* ---------------------------- Data dan privasi ---------------------------- */

function DataTab() {
  const trpc = useTRPC();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const deleteAll = useMutation(
    trpc.chat.deleteAll.mutationOptions({
      onSuccess: async () => {
        setConfirming(false);
        toast("Riwayat chat dihapus");
        await queryClient.invalidateQueries(trpc.chat.conversations.queryFilter());
      },
      onError: () => toast("Riwayat gagal dihapus. Coba lagi.", "error"),
    }),
  );

  return (
    <div className="flex flex-col gap-6">
      <H1>Data dan privasi</H1>
      <section className="flex gap-3.5 rounded-[14px] border border-slate-200 bg-slate-50 p-5">
        <IconLock size={22} strokeWidth={1.8} className="shrink-0 text-indigo-600" />
        <p className="m-0 text-sm leading-relaxed text-slate-700">
          Dokumenmu hanya bisa dibuka dari akunmu dan tidak dipakai untuk melatih AI. File yang kamu hapus hilang permanen
          dari server kami paling lambat 24 jam kemudian.
        </p>
      </section>
      <section className="flex flex-wrap items-center gap-4 rounded-[14px] border border-zinc-200 p-5">
        <span className="flex-[1_1_280px]">
          <b className="block font-medium">Unduh semua data</b>
          <span className="text-sm text-zinc-500">
            Profil, daftar dokumen, dan riwayat chat dalam satu file JSON. File langsung terunduh.
          </span>
        </span>
        <a href="/api/export" download="docuchat-export.json" className={buttonClass("outline", "md", "max-md:h-11")}>
          Unduh data
        </a>
      </section>
      <section className="flex flex-wrap items-center gap-4 rounded-[14px] border border-zinc-200 p-5">
        <span className="flex-[1_1_280px]">
          <b className="block font-medium">Hapus riwayat chat</b>
          <span className="text-sm text-zinc-500">
            {confirming ? "Yakin? Semua percakapan hilang permanen." : "Semua percakapan dihapus. Dokumen tetap ada."}
          </span>
        </span>
        {confirming ? (
          <span className="a-fade flex gap-2">
            <Button variant="outline" className="max-md:h-11" onClick={() => setConfirming(false)} disabled={deleteAll.isPending}>
              Batal
            </Button>
            <Button variant="destructive" className="max-md:h-11" loading={deleteAll.isPending} onClick={() => deleteAll.mutate()}>
              Ya, hapus semua
            </Button>
          </span>
        ) : (
          <Button variant="danger-outline" className="max-md:h-11" onClick={() => setConfirming(true)}>
            Hapus riwayat
          </Button>
        )}
      </section>
    </div>
  );
}

/* ------------------------------- Hapus akun ------------------------------- */

const CONFIRM_PHRASE = "hapus akun saya";

function DeleteTab() {
  const user = useUser();
  const router = useRouter();
  const id = useId();
  const [text, setText] = useState("");
  const [password, setPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const ok = text.trim().toLowerCase() === CONFIRM_PHRASE && (!needsPassword || password.length > 0);

  async function remove(e: FormEvent) {
    e.preventDefault();
    if (!ok) return;
    setError(null);
    setDeleting(true);
    const res = await authClient.deleteUser(needsPassword ? { password } : {});
    if (res.error) {
      setDeleting(false);
      // better-auth menolak sesi yang lebih tua dari sehari tanpa kata sandi.
      if (res.error.code === "SESSION_EXPIRED" && user.hasPassword) {
        setNeedsPassword(true);
        setError("Demi keamanan, masukkan kata sandimu dulu.");
        return;
      }
      setError(authErrorMessage(res.error));
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <H1>Hapus akun</H1>
      <form
        onSubmit={remove}
        aria-labelledby={`${id}-h`}
        className="flex flex-col gap-3.5 rounded-[14px] border border-red-200 bg-[#FFFBFB] p-6 max-md:p-5"
      >
        <p id={`${id}-h`} className="m-0 leading-relaxed">
          Kalau akunmu dihapus:
        </p>
        <ul className="m-0 list-disc pl-5 leading-[1.9] text-zinc-600">
          <li>Semua dokumen dan riwayat chat hilang permanen.</li>
          <li>Langganan Pro berhenti, sisa masa aktif tidak dikembalikan.</li>
          <li>Email yang sama bisa dipakai daftar lagi, tapi mulai dari kosong.</li>
        </ul>
        <label className={LABEL}>
          <span>
            Ketik <code className="rounded bg-zinc-100 px-1.5 py-px">{CONFIRM_PHRASE}</code> untuk melanjutkan
          </span>
          <input
            className="field font-normal"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        {needsPassword && (
          <label className={cx(LABEL, "a-in")}>
            Kata sandi
            <input
              className="field font-normal"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </label>
        )}
        {error && (
          <p role="alert" className="m-0 text-sm text-red-700">
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="destructive"
          disabled={!ok}
          loading={deleting}
          className="self-start transition-opacity duration-200 disabled:opacity-40 max-md:h-11"
        >
          Hapus akun permanen
        </Button>
      </form>
    </div>
  );
}
