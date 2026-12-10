"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { cx } from "@/components/ui/cx";
import { CheckRule, Logo, Spinner } from "@/components/ui/primitives";
import { signUp } from "@/lib/auth-client";
import { PLANS } from "@/lib/plans";

import { authErrorText, GoogleButton, OrDivider, PasswordInput, passwordChecks } from "./bits";

const SEG_COLOR = ["bg-zinc-200", "bg-red-500", "bg-amber-500", "bg-green-500", "bg-green-600"];

const STEPS = [
  { t: "Upload dokumen pertama", d: "PDF, TXT, atau Markdown sampai 16 MB." },
  { t: "Tanya apa saja", d: "Pakai bahasa sehari-hari, Indonesia atau Inggris." },
  { t: "Cek sumbernya", d: "Klik nomor di jawaban untuk melihat kalimat aslinya." },
];

export function SignUp({ google }: { google: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const checks = passwordChecks(pw);
  const okCount = Object.values(checks).filter(Boolean).length;
  const score = okCount + (pw.length >= 12 && okCount === 3 ? 1 : 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Isi nama panggilanmu dulu.");
    if (!email.includes("@")) return setError("Isi email yang aktif, kami kirim link aktivasi ke sana.");
    if (okCount < 3) return setError("Kata sandi belum memenuhi semua syarat di bawahnya.");
    if (!agree) return setError("Centang persetujuan Syarat layanan dulu ya.");
    setError("");
    setLoading(true);
    const { error } = await signUp.email({
      name: name.trim(),
      email,
      password: pw,
      callbackURL: "/onboarding",
    });
    if (error) {
      setLoading(false);
      return setError(authErrorText(error));
    }
    router.push("/verify-email");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh flex-wrap bg-white">
      <main className="flex min-w-0 flex-[1_1_480px] flex-col px-5 py-6 md:px-8 md:py-7">
        <Logo />
        <form onSubmit={submit} noValidate className="a-in m-auto flex w-full max-w-[400px] flex-col gap-5 py-10">
          <div className="flex flex-col gap-2">
            <h1 className="m-0 text-[30px] font-semibold tracking-[-0.03em]">Buat akun gratis</h1>
            <p className="m-0 text-zinc-500">
              {PLANS.free.documents} dokumen dan {PLANS.free.questionsPerMonth} pertanyaan per bulan, tanpa kartu kredit.
            </p>
          </div>
          {google && (
            <>
              <GoogleButton label="Daftar dengan Google" callbackURL="/onboarding" />
              <OrDivider />
            </>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Nama
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama panggilanmu"
              autoComplete="name"
              className="field"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@kantor.co.id"
              autoComplete="email"
              className="field"
            />
          </label>
          <div className="flex flex-col gap-2">
            <label htmlFor="npw" className="text-sm font-medium">
              Kata sandi
            </label>
            <PasswordInput id="npw" value={pw} onChange={setPw} autoComplete="new-password" />
            <div aria-hidden="true" className="grid grid-cols-4 gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={cx("h-1 rounded-sm transition-colors duration-300", i < score ? SEG_COLOR[score] : "bg-zinc-200")}
                />
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <CheckRule ok={checks.length}>Minimal 8 karakter</CheckRule>
              <CheckRule ok={checks.mixed}>Ada huruf besar dan kecil</CheckRule>
              <CheckRule ok={checks.digit}>Ada angka</CheckRule>
            </div>
          </div>
          <label className="flex items-start gap-2.5 text-sm leading-normal text-zinc-600">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-0.5 size-[18px] shrink-0 accent-zinc-900"
            />
            <span>
              Aku setuju dengan{" "}
              <Link href="/#privasi" className="text-zinc-900 underline">
                Syarat layanan
              </Link>{" "}
              dan{" "}
              <Link href="/#privasi" className="text-zinc-900 underline">
                Kebijakan privasi
              </Link>
            </span>
          </label>
          {error && (
            <p role="alert" className="a-in m-0 rounded-[10px] bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="press flex h-[46px] cursor-pointer items-center justify-center gap-2.5 rounded-[10px] bg-zinc-900 font-medium text-zinc-50 hover:bg-zinc-800"
          >
            {loading && <Spinner className="border-zinc-50" />}
            {loading ? "Membuat akun…" : "Buat akun"}
          </button>
          <p className="m-0 text-center text-sm text-zinc-500">
            Sudah punya akun?{" "}
            <Link href="/sign-in" className="font-medium text-zinc-900 hover:text-indigo-600">
              Masuk
            </Link>
          </p>
        </form>
      </main>
      <aside className="hidden min-h-[560px] min-w-0 flex-[1_1_480px] items-center justify-center bg-zinc-100 p-8 md:flex">
        <div className="flex max-w-[420px] flex-col gap-7">
          <h2 className="m-0 text-[28px] leading-[1.2] font-semibold tracking-[-0.03em]">Setelah daftar, kamu bisa langsung:</h2>
          {STEPS.map((s, i) => (
            <div key={s.t} className="a-slide-x flex gap-4 [--in-x:-12px]" style={{ animationDelay: `${0.2 + i * 0.15}s` }}>
              <span
                className={cx(
                  "grid size-9 shrink-0 place-items-center rounded-[10px] font-mono text-[13px] font-semibold",
                  i === 2 ? "bg-zinc-900 text-zinc-50" : "border border-zinc-200 bg-white",
                )}
              >
                {i + 1}
              </span>
              <div>
                <b>{s.t}</b>
                <p className="mt-1 mb-0 leading-[1.6] text-zinc-600">{s.d}</p>
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
