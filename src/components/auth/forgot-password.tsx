"use client";

import Link from "next/link";
import { useState } from "react";

import { IconChevronLeft, IconKey, IconSend } from "@/components/ui/icons";
import { Spinner } from "@/components/ui/primitives";
import { authClient } from "@/lib/auth-client";

import { authErrorText } from "./bits";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"form" | "sent">("form");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) return setError("Isi email yang kamu pakai waktu daftar.");
    setLoading(true);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setLoading(false);
    if (error) return setError(authErrorText(error));
    setStep("sent");
  }

  return (
    <div className="flex min-h-dvh flex-col bg-stone-50 px-5 py-6 md:px-8 md:py-7">
      <Link href="/sign-in" className="flex min-h-11 items-center gap-1.5 self-start text-sm text-zinc-600 hover:text-indigo-600">
        <IconChevronLeft size={16} />
        Kembali ke halaman masuk
      </Link>
      {step === "form" ? (
        <form onSubmit={submit} noValidate className="a-in m-auto flex w-full max-w-[400px] flex-col gap-5 [--in-y:14px]">
          <span className="grid size-[52px] place-items-center rounded-[14px] bg-zinc-100">
            <IconKey size={24} strokeWidth={1.8} />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="m-0 text-[28px] font-semibold tracking-[-0.03em]">Lupa kata sandi?</h1>
            <p className="m-0 leading-[1.6] text-zinc-500">
              Masukkan email akunmu. Kami kirim link untuk membuat kata sandi baru.
            </p>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              placeholder="nama@kantor.co.id"
              autoComplete="email"
              aria-invalid={!!error || undefined}
              className="field"
            />
          </label>
          {error && (
            <p role="alert" className="a-in -mt-2 mb-0 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="press flex h-[46px] cursor-pointer items-center justify-center gap-2.5 rounded-[10px] bg-zinc-900 text-[15px] font-medium text-zinc-50 hover:bg-zinc-800"
          >
            {loading && <Spinner className="border-zinc-50" />}
            {loading ? "Mengirim…" : "Kirim link"}
          </button>
        </form>
      ) : (
        <div className="a-in m-auto flex w-full max-w-[400px] flex-col gap-[18px] [--in-y:14px]">
          <span className="a-fly grid size-[52px] place-items-center rounded-[14px] bg-indigo-50 text-indigo-600">
            <IconSend size={24} strokeWidth={1.8} />
          </span>
          <h1 className="m-0 text-[28px] font-semibold tracking-[-0.03em]">Link sudah dikirim</h1>
          <p className="m-0 leading-[1.6] text-zinc-600">
            Kalau <b className="text-zinc-900">{email}</b> terdaftar, kamu akan menerima email berisi link untuk membuat kata
            sandi baru. Link-nya berlaku 1 jam.
          </p>
          <a
            href="https://mail.google.com"
            target="_blank"
            rel="noreferrer"
            className="press grid h-[46px] place-items-center rounded-[10px] bg-zinc-900 font-medium text-zinc-50 hover:bg-zinc-800"
          >
            Buka Gmail
          </a>
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setEmail("");
            }}
            className="h-11 cursor-pointer text-sm font-medium text-indigo-600"
          >
            Pakai email lain
          </button>
        </div>
      )}
    </div>
  );
}
