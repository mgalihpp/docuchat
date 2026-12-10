"use client";

import { skipToken, useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent } from "react";

import { useUser } from "@/components/app/session";
import { cx } from "@/components/ui/cx";
import { IconArrowRight, IconCheck, IconUpload } from "@/components/ui/icons";
import { Button, FileTile, fileType, Logo, Spinner } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { ACCEPT, useUpload } from "@/lib/use-upload";
import { useTRPC } from "@/trpc/react";

const USE_CASES = [
  {
    label: "Urusan HR",
    desc: "Peraturan perusahaan, PKB, SOP",
    icon: "M16 20v-2a4 4 0 0 0-8 0v2M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 20v-1a3 3 0 0 0-2-3M4 20v-1a3 3 0 0 1 2-3",
    questions: [
      "Berapa lama masa percobaan karyawan baru?",
      "Cuti tahunan dapat berapa hari?",
      "Bagaimana aturan lembur di hari libur?",
    ],
  },
  {
    label: "Kontrak dan legal",
    desc: "Perjanjian kerja sama, sewa, NDA",
    icon: "M12 3v18M5 21h14M6 7h12M6 7l-3 7h6zM18 7l-3 7h6z",
    questions: [
      "Kapan perjanjian ini berakhir?",
      "Apa sanksinya kalau salah satu pihak wanprestasi?",
      "Bagaimana cara memutus kontrak lebih awal?",
    ],
  },
  {
    label: "Kuliah dan riset",
    desc: "Jurnal, skripsi, modul",
    icon: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5",
    questions: [
      "Apa kesimpulan utama dokumen ini?",
      "Metode penelitian apa yang dipakai?",
      "Apa keterbatasan yang disebutkan penulis?",
    ],
  },
  {
    label: "Usaha sendiri",
    desc: "Syarat kredit, izin usaha, pajak",
    icon: "M3 9l2-5h14l2 5M4 9v11h16V9M9 20v-6h6v6",
    questions: [
      "Apa saja syarat yang harus dipenuhi?",
      "Berapa biaya dan tenggat yang disebutkan?",
      "Dokumen apa saja yang perlu disiapkan?",
    ],
  },
  {
    label: "Keuangan",
    desc: "Laporan tahunan, peraturan OJK",
    icon: "M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18",
    questions: [
      "Berapa total pendapatan tahun ini?",
      "Apa risiko utama yang disebutkan?",
      "Bagaimana laba dibanding tahun lalu?",
    ],
  },
  {
    label: "Lainnya",
    desc: "Dokumen apa pun yang panjang",
    icon: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
    questions: [
      "Ringkas isi dokumen ini dalam 5 poin.",
      "Apa hal terpenting yang perlu aku tahu?",
      "Ada tenggat atau tanggal penting apa saja?",
    ],
  },
] as const;

type UseCase = (typeof USE_CASES)[number]["label"];

/** Ambil pertanyaan bergiliran dari tiap pilihan supaya contohnya beragam. */
function suggestions(picked: UseCase[]) {
  const pools = (picked.length ? picked : ["Lainnya" as const]).map(
    (l) => USE_CASES.find((u) => u.label === l)!.questions,
  );
  const out: string[] = [];
  for (let i = 0; out.length < 3 && i < 3; i++) for (const p of pools) if (out.length < 3) out.push(p[i]!);
  return out;
}

export function OnboardingScreen() {
  const user = useUser();
  const router = useRouter();
  const trpc = useTRPC();
  const toast = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [picked, setPicked] = useState<UseCase[]>([]);
  const complete = useMutation(trpc.account.completeOnboarding.mutationOptions());

  async function finish(href: string) {
    try {
      await complete.mutateAsync({ useCases: picked });
      router.push(href);
    } catch {
      toast("Gagal menyimpan. Coba lagi.", "error");
    }
  }

  const toggle = (l: UseCase) => setPicked((xs) => (xs.includes(l) ? xs.filter((x) => x !== l) : [...xs, l]));
  const firstName = user.name.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="flex min-h-dvh flex-col bg-stone-50">
      <header className="flex items-center gap-4 px-4 py-3 md:px-8 md:py-5">
        <Logo href="/documents" />
        <div
          role="progressbar"
          aria-label="Langkah perkenalan"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={2}
          className="mx-auto h-1 max-w-[240px] flex-1 overflow-hidden rounded-sm bg-zinc-200"
        >
          <div
            className="h-full rounded-sm bg-zinc-900 transition-[width] duration-[400ms] ease-[var(--ease-out-soft)]"
            style={{ width: step === 1 ? "50%" : "100%" }}
          />
        </div>
        <button
          type="button"
          onClick={() => finish("/documents")}
          disabled={complete.isPending}
          className="flex min-h-11 cursor-pointer items-center text-sm text-zinc-500 hover:text-zinc-900 disabled:opacity-50"
        >
          Lewati
        </button>
      </header>

      {step === 1 ? (
        <main key="s1" className="a-slide-x m-auto flex w-full max-w-[640px] flex-col gap-7 px-4 pt-6 pb-16 md:px-8">
          <div>
            <span className="font-mono text-xs font-medium text-zinc-500">1 DARI 2</span>
            <h1 className="mt-2 mb-2 text-[26px] font-semibold tracking-[-0.03em] md:text-[32px]">
              Halo {firstName}, mau pakai DocuChat untuk apa?
            </h1>
            <p className="m-0 text-zinc-500">
              Kami pakai jawabanmu untuk memberi contoh pertanyaan yang pas. Boleh pilih lebih dari satu.
            </p>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-2.5">
            {USE_CASES.map((u) => {
              const on = picked.includes(u.label);
              return (
                <button
                  key={u.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(u.label)}
                  className={cx(
                    "flex cursor-pointer items-start gap-3.5 rounded-[14px] border-[1.5px] p-4 text-left transition-[border-color,background-color,transform] duration-200 hover:border-zinc-400 active:scale-[.98]",
                    on ? "border-zinc-900 bg-zinc-100" : "border-zinc-200 bg-white",
                  )}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-zinc-100">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={u.icon} />
                    </svg>
                  </span>
                  <span className="flex-1">
                    <b className="block text-[15px] font-medium">{u.label}</b>
                    <span className="text-[13px] text-zinc-500">{u.desc}</span>
                  </span>
                  <span
                    className={cx(
                      "grid size-5 shrink-0 place-items-center rounded-md border-[1.5px]",
                      on ? "border-zinc-900 bg-zinc-900" : "border-zinc-200 bg-white",
                    )}
                  >
                    {on && <IconCheck size={12} strokeWidth={3.5} className="a-pop text-white" />}
                  </span>
                </button>
              );
            })}
          </div>
          <Button size="lg" className="self-end px-6" disabled={!picked.length} onClick={() => setStep(2)}>
            Lanjut
          </Button>
        </main>
      ) : (
        <main key="s2" className="a-slide-x m-auto flex w-full max-w-[640px] flex-col gap-6 px-4 pt-6 pb-16 md:px-8">
          <div>
            <span className="font-mono text-xs font-medium text-zinc-500">2 DARI 2</span>
            <h1 className="mt-2 mb-2 text-[26px] font-semibold tracking-[-0.03em] md:text-[32px]">
              Upload dokumen pertamamu
            </h1>
            <p className="m-0 text-zinc-500">Pilih dokumen yang sering kamu buka untuk mencari sesuatu.</p>
          </div>
          <UploadStep questions={suggestions(picked)} onFinish={finish} finishing={complete.isPending} />
          <button
            type="button"
            onClick={() => setStep(1)}
            className="h-11 cursor-pointer self-start text-sm font-medium text-zinc-500 hover:text-zinc-900"
          >
            Kembali
          </button>
        </main>
      )}
    </div>
  );
}

function UploadStep({
  questions,
  onFinish,
  finishing,
}: {
  questions: string[];
  onFinish: (href: string) => void;
  finishing: boolean;
}) {
  const trpc = useTRPC();
  const { items, add, reset } = useUpload();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const item = items[0];
  const docId = item?.documentId;

  const { data: doc } = useQuery({
    ...trpc.document.byId.queryOptions(docId ? { id: docId } : skipToken),
    refetchInterval: (q) => {
      const s = q.state.data?.status;
      return s === "ready" || s === "failed" ? false : 2000;
    },
  });

  const pick = (files: FileList | null | undefined) => {
    const f = files?.[0];
    if (f) void add([f]);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files);
  };

  if (!item)
    return (
      <>
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cx(
            "flex h-[240px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[18px] border-2 border-dashed px-4 text-center transition-colors",
            dragging ? "border-zinc-900 bg-zinc-50" : "border-zinc-300 bg-white",
          )}
        >
          <span className="a-bob grid size-14 place-items-center rounded-2xl bg-zinc-100">
            <IconUpload size={26} strokeWidth={1.8} />
          </span>
          <b className="font-medium">
            <span className="max-md:hidden">Tarik file ke sini, atau klik untuk memilih</span>
            <span className="md:hidden">Ketuk untuk memilih file</span>
          </b>
          <span className="text-[13px] text-zinc-500">PDF, TXT, Markdown · maksimal 16 MB</span>
        </button>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = "";
          }}
        />
      </>
    );

  const failed = item.state === "error" || doc?.status === "failed";
  const ready = doc?.status === "ready";
  const text =
    item.state === "error"
      ? (item.error ?? "Upload gagal.")
      : item.state === "uploading"
        ? `Mengupload... ${item.pct}%`
        : doc?.status === "failed"
          ? (doc.error ?? "Dokumen gagal dibaca.")
          : ready
            ? `Siap ditanya${doc.pageCount ? ` · ${doc.pageCount} halaman` : ""}`
            : "Membaca isi dokumen...";

  return (
    <>
      <div className="a-pop flex flex-col gap-3.5 rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center gap-3.5">
          <FileTile type={fileType(item.name)} className="h-12 w-10" />
          <div className="min-w-0 flex-1">
            <b className="block truncate font-medium">{item.name}</b>
            <p aria-live="polite" className={cx("m-0 mt-0.5 text-[13px]", failed ? "text-red-700" : "text-zinc-500")}>
              {text}
            </p>
          </div>
          {ready ? (
            <span className="a-pop grid size-6 place-items-center rounded-full bg-green-600">
              <IconCheck size={14} strokeWidth={3.5} className="text-white" />
            </span>
          ) : (
            !failed && <Spinner size={18} />
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
          <div
            className={cx("h-full rounded-full transition-[width] duration-500", failed ? "bg-red-500" : "bg-zinc-900")}
            style={{ width: `${item.state === "uploading" ? item.pct : 100}%` }}
          />
        </div>
        {failed && (
          <Button variant="outline" className="self-start max-md:h-11" onClick={reset}>
            Coba file lain
          </Button>
        )}
      </div>

      {ready && (
        <div className="a-in flex flex-col gap-2.5">
          <span className="text-sm text-zinc-500">Coba tanya salah satu ini:</span>
          {questions.map((q) => {
            const href = `/chat?doc=${doc.id}&q=${encodeURIComponent(q)}`;
            return (
              <a
                key={q}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onFinish(href);
                }}
                className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3.5 transition-colors hover:border-zinc-400"
              >
                {q}
                <IconArrowRight size={16} className="shrink-0 text-zinc-400" />
              </a>
            );
          })}
          <Button size="lg" className="mt-2 self-end px-6" loading={finishing} onClick={() => onFinish("/documents")}>
            Selesai
          </Button>
        </div>
      )}
    </>
  );
}
