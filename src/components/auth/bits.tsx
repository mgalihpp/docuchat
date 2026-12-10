"use client";

import { useState } from "react";

import { cx } from "@/components/ui/cx";
import { IconEye, IconEyeOff, IconGoogle } from "@/components/ui/icons";
import { Spinner } from "@/components/ui/primitives";
import { signIn } from "@/lib/auth-client";

export function GoogleButton({ label, callbackURL, className }: { label: string; callbackURL: string; className?: string }) {
  const [loading, setLoading] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        setLoading(true);
        const { error } = await signIn.social({ provider: "google", callbackURL });
        if (error) setLoading(false);
      }}
      className={cx(
        "press flex cursor-pointer items-center justify-center gap-2.5 border border-zinc-200 bg-white font-medium hover:bg-zinc-50",
        className ?? "h-11 rounded-[10px] text-[15px]",
      )}
    >
      {loading ? <Spinner /> : <IconGoogle />}
      {label}
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-[13px] text-zinc-400">
      <span className="h-px flex-1 bg-zinc-200" />
      atau pakai email
      <span className="h-px flex-1 bg-zinc-200" />
    </div>
  );
}

export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  invalid,
  className,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  invalid?: boolean;
  className?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        className={cx("field w-full pr-12", className)}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        className="absolute top-0 right-0 grid h-full w-11 cursor-pointer place-items-center text-zinc-500"
      >
        {show ? <IconEyeOff size={18} /> : <IconEye size={18} />}
      </button>
    </div>
  );
}

export function passwordChecks(pw: string) {
  return {
    length: pw.length >= 8,
    mixed: /[A-Z]/.test(pw) && /[a-z]/.test(pw),
    digit: /\d/.test(pw),
  };
}

/** Pesan error better-auth ke Bahasa Indonesia. */
export function authErrorText(error: { code?: string; message?: string } | null | undefined) {
  const map: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: "Email atau kata sandi tidak cocok. Coba lagi, atau pakai Lupa kata sandi.",
    USER_ALREADY_EXISTS: "Email ini sudah terdaftar. Masuk saja, atau pakai Lupa kata sandi.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email ini sudah terdaftar. Masuk saja, atau pakai Lupa kata sandi.",
    INVALID_TOKEN: "Link-nya sudah tidak berlaku. Minta link baru.",
    PASSWORD_TOO_SHORT: "Kata sandi minimal 8 karakter.",
    INVALID_PASSWORD: "Kata sandi sekarang salah.",
    INVALID_EMAIL: "Format email belum benar.",
    TOO_MANY_REQUESTS: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  };
  return (error?.code && map[error.code]) || error?.message || "Terjadi kesalahan. Coba lagi.";
}
