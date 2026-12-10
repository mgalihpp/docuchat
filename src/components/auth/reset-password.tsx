"use client";

import { useState } from "react";

import { IconClock } from "@/components/ui/icons";
import { ButtonLink, CheckRule, Logo, Spinner, SuccessCheck } from "@/components/ui/primitives";
import { authClient } from "@/lib/auth-client";

import { authErrorText, PasswordInput, passwordChecks } from "./bits";

export function ResetPassword({ token }: { token: string | null }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [state, setState] = useState<"form" | "done" | "expired">(token ? "form" : "expired");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const c = passwordChecks(pw);
  const rules = [
    { ok: c.length, t: "Minimal 8 karakter" },
    { ok: c.mixed && c.digit, t: "Ada huruf besar, huruf kecil, dan angka" },
    { ok: pw.length > 0 && pw === pw2, t: "Kedua kata sandi sama" },
  ];
  const ok = rules.every((r) => r.ok);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ok || !token) return;
    setLoading(true);
    const { error } = await authClient.resetPassword({ newPassword: pw, token });
    setLoading(false);
    if (error) {
      if (error.code === "INVALID_TOKEN") return setState("expired");
      return setError(authErrorText(error));
    }
    setState("done");
  }

  return (
    <div className="flex min-h-dvh flex-col bg-stone-50 px-5 py-6 md:px-8 md:py-7">
      <Logo />
      {state === "form" && (
        <form onSubmit={submit} className="a-in m-auto flex w-full max-w-[400px] flex-col gap-[18px] [--in-y:14px]">
          <div className="flex flex-col gap-2">
            <h1 className="m-0 text-[28px] font-semibold tracking-[-0.03em]">Buat kata sandi baru</h1>
            <p className="m-0 text-zinc-500">Pilih kata sandi yang belum pernah kamu pakai di DocuChat.</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-pw" className="text-sm font-medium">
              Kata sandi baru
            </label>
            <PasswordInput id="new-pw" value={pw} onChange={setPw} autoComplete="new-password" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-pw2" className="text-sm font-medium">
              Ketik ulang kata sandi
            </label>
            <PasswordInput
              id="new-pw2"
              value={pw2}
              onChange={setPw2}
              autoComplete="new-password"
              invalid={!!pw2 && pw !== pw2}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            {rules.map((r) => (
              <CheckRule key={r.t} ok={r.ok}>
                {r.t}
              </CheckRule>
            ))}
          </div>
          {error && (
            <p role="alert" className="a-in m-0 rounded-[10px] bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={!ok || loading}
            className="press flex h-[46px] cursor-pointer items-center justify-center gap-2.5 rounded-[10px] bg-zinc-900 text-[15px] font-medium text-zinc-50 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading && <Spinner className="border-zinc-50" />}
            Simpan kata sandi
          </button>
          <p className="m-0 text-[13px] leading-normal text-zinc-500">
            Setelah disimpan, kamu akan keluar dari semua perangkat lain.
          </p>
        </form>
      )}
      {state === "done" && (
        <div className="a-in m-auto flex w-full max-w-[400px] flex-col gap-[18px]">
          <SuccessCheck size={56} />
          <h1 className="m-0 text-[28px] font-semibold tracking-[-0.03em]">Kata sandimu sudah diganti</h1>
          <p className="m-0 leading-[1.6] text-zinc-600">Masuk lagi pakai kata sandi yang baru.</p>
          <ButtonLink href="/sign-in" size="lg">
            Masuk
          </ButtonLink>
        </div>
      )}
      {state === "expired" && (
        <div className="a-in m-auto flex w-full max-w-[400px] flex-col gap-[18px]">
          <span className="grid size-14 place-items-center rounded-full bg-amber-100 text-amber-700">
            <IconClock size={26} />
          </span>
          <h1 className="m-0 text-[28px] font-semibold tracking-[-0.03em]">Link-nya sudah kedaluwarsa</h1>
          <p className="m-0 leading-[1.6] text-zinc-600">
            Link untuk ganti kata sandi hanya berlaku 1 jam. Minta link baru, lalu buka dari email terbaru.
          </p>
          <ButtonLink href="/forgot-password" size="lg">
            Minta link baru
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
