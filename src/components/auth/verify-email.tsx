"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { IconMail } from "@/components/ui/icons";
import { ButtonLink, Logo, SuccessCheck } from "@/components/ui/primitives";
import { authClient, signOut } from "@/lib/auth-client";

const COOLDOWN = 60;

export function VerifyEmail({ email, verified }: { email: string | null; verified: boolean }) {
  const [done, setDone] = useState(verified);
  const [left, setLeft] = useState(45);
  const [note, setNote] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  // Link verifikasi bisa dibuka di tab lain; cek ulang saat tab ini kembali aktif.
  useEffect(() => {
    if (done) return;
    const check = async () => {
      const { data } = await authClient.getSession({ query: { disableCookieCache: true } });
      if (data?.user.emailVerified) setDone(true);
    };
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [done]);

  async function confirm() {
    setChecking(true);
    const { data } = await authClient.getSession({ query: { disableCookieCache: true } });
    setChecking(false);
    if (data?.user.emailVerified) setDone(true);
    else setNote("Akunmu belum aktif. Buka email terbaru dari kami, lalu klik link-nya.");
  }

  async function resend() {
    if (left > 0 || !email) return;
    setNote("");
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/onboarding" });
    if (error) setNote(error.message ?? "Gagal mengirim ulang. Coba sebentar lagi.");
    else setNote("Email baru sudah dikirim.");
    setLeft(COOLDOWN);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-stone-50 px-5 py-6 md:px-8 md:py-7">
      <Logo />
      {!done ? (
        <div className="a-in m-auto flex w-full max-w-[440px] flex-col items-center gap-5 rounded-[20px] border border-zinc-200 bg-white px-6 py-10 text-center shadow-[0_20px_50px_rgba(24,24,27,.06)] [--in-y:14px] md:p-10">
          <div className="relative grid size-[88px] place-items-center">
            <span className="a-ring absolute inset-0 rounded-full bg-indigo-50" />
            <span className="a-float relative grid size-16 place-items-center rounded-[18px] bg-indigo-50 text-indigo-600">
              <IconMail size={30} strokeWidth={1.8} />
            </span>
          </div>
          <h1 className="m-0 text-[26px] font-semibold tracking-[-0.02em]">Cek emailmu</h1>
          <p className="m-0 leading-[1.6] text-zinc-600">
            Kami sudah kirim link ke <b className="text-zinc-900">{email ?? "emailmu"}</b>. Klik link itu untuk mengaktifkan
            akunmu. Link-nya berlaku 1 jam.
          </p>
          <div className="grid w-full grid-cols-2 gap-2">
            <a
              href="https://mail.google.com"
              target="_blank"
              rel="noreferrer"
              className="press grid h-11 place-items-center rounded-[10px] border border-zinc-200 font-medium hover:bg-zinc-50"
            >
              Buka Gmail
            </a>
            <a
              href="https://outlook.live.com"
              target="_blank"
              rel="noreferrer"
              className="press grid h-11 place-items-center rounded-[10px] border border-zinc-200 font-medium hover:bg-zinc-50"
            >
              Buka Outlook
            </a>
          </div>
          <button
            type="button"
            onClick={confirm}
            disabled={checking}
            className="press h-[46px] w-full cursor-pointer rounded-[10px] bg-zinc-900 text-[15px] font-medium text-zinc-50 hover:bg-zinc-800"
          >
            {checking ? "Mengecek…" : "Aku sudah klik link-nya"}
          </button>
          {note && (
            <p role="status" className="a-in m-0 text-sm text-zinc-700">
              {note}
            </p>
          )}
          <p className="m-0 text-sm text-zinc-500">Tidak ada di kotak masuk? Cek folder Spam atau Promosi.</p>
          <button
            type="button"
            onClick={resend}
            disabled={left > 0 || !email}
            className={`h-11 cursor-pointer text-sm font-medium disabled:cursor-default ${left > 0 ? "text-zinc-400" : "text-indigo-600"}`}
          >
            {left > 0 ? `Kirim ulang dalam ${left} detik` : "Kirim ulang email"}
          </button>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              window.location.href = "/sign-up";
            }}
            className="cursor-pointer text-sm text-zinc-500 underline"
          >
            Salah email? Ganti alamat
          </button>
        </div>
      ) : (
        <div className="a-in m-auto flex w-full max-w-[440px] flex-col items-center gap-[18px] rounded-[20px] border border-zinc-200 bg-white px-6 py-10 text-center md:p-10">
          <SuccessCheck />
          <h1 className="m-0 text-[26px] font-semibold tracking-[-0.02em]">Akunmu sudah aktif</h1>
          <p className="m-0 leading-[1.6] text-zinc-600">Yuk, upload dokumen pertamamu.</p>
          <ButtonLink href={email ? "/onboarding" : "/sign-in"} size="lg" className="w-full">
            Lanjut
          </ButtonLink>
          {!email && (
            <Link href="/sign-in" className="text-sm text-zinc-500">
              Masuk dulu untuk lanjut
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
