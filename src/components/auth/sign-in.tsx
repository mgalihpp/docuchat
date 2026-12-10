"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { cx } from "@/components/ui/cx";
import { IconChevronLeft } from "@/components/ui/icons";
import { Logo, Spinner } from "@/components/ui/primitives";
import { signIn } from "@/lib/auth-client";

import { authErrorText, GoogleButton, OrDivider, PasswordInput } from "./bits";
import { AuthCarousel } from "./carousel";

function SignInForm({ big, next }: { big?: boolean; next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const [loading, setLoading] = useState(false);
  const field = big ? "h-[52px] rounded-[14px] px-4 text-base" : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !pw) {
      setError(!email ? "Isi email dulu ya." : "Kata sandinya belum diisi.");
      setTries((t) => t + 1);
      return;
    }
    setError("");
    setLoading(true);
    const { error } = await signIn.email({ email, password: pw, rememberMe: remember });
    if (error) {
      setLoading(false);
      setError(authErrorText(error));
      setTries((t) => t + 1);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <form key={tries} onSubmit={submit} noValidate className={cx("flex flex-col gap-4", error && "a-shake")}>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Email
        <input
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@kantor.co.id"
          autoComplete="email"
          aria-invalid={(!!error && !email) || undefined}
          className={cx("field", field)}
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-sm font-medium">
          <label htmlFor={big ? "pw-m" : "pw"}>Kata sandi</label>
          <Link href="/forgot-password" className="font-normal text-zinc-500 hover:text-indigo-600">
            Lupa kata sandi?
          </Link>
        </div>
        <PasswordInput
          id={big ? "pw-m" : "pw"}
          value={pw}
          onChange={setPw}
          autoComplete="current-password"
          invalid={!!error && !pw}
          className={field}
        />
      </div>
      {error && (
        <p role="alert" className="a-in m-0 rounded-[10px] bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}
      <label className="flex min-h-6 items-center gap-2.5 text-sm text-zinc-600">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="size-[18px] accent-zinc-900"
        />
        Ingat aku di perangkat ini
      </label>
      <button
        type="submit"
        disabled={loading}
        className={cx(
          "press flex cursor-pointer items-center justify-center gap-2.5 bg-zinc-900 font-medium text-zinc-50 hover:bg-zinc-800",
          big ? "h-[52px] rounded-[14px] text-base" : "h-[46px] rounded-[10px] text-[15px]",
        )}
      >
        {loading && <Spinner className="border-zinc-50" />}
        {loading ? "Sedang masuk…" : "Masuk"}
      </button>
    </form>
  );
}

export function SignIn({ google, next }: { google: boolean; next: string }) {
  const [step, setStep] = useState<"start" | "email">("start");
  return (
    <>
      {/* Desktop */}
      <div className="hidden min-h-dvh flex-wrap bg-white md:flex">
        <main className="flex min-w-0 flex-[1_1_480px] flex-col px-8 py-7">
          <Logo />
          <div className="a-in m-auto flex w-full max-w-[380px] flex-col gap-6 py-12">
            <div className="flex flex-col gap-2">
              <h1 className="m-0 text-[30px] font-semibold tracking-[-0.03em]">Selamat datang kembali</h1>
              <p className="m-0 text-zinc-500">Masuk untuk lanjut bertanya ke dokumenmu.</p>
            </div>
            {google && (
              <>
                <GoogleButton label="Lanjut dengan Google" callbackURL={next} />
                <OrDivider />
              </>
            )}
            <SignInForm next={next} />
            <p className="m-0 text-center text-sm text-zinc-500">
              Belum punya akun?{" "}
              <Link href="/sign-up" className="font-medium text-zinc-900 hover:text-indigo-600">
                Daftar gratis
              </Link>
            </p>
          </div>
          <p className="m-0 text-xs text-zinc-400">
            Dengan masuk, kamu setuju dengan{" "}
            <Link href="/#privasi" className="text-zinc-500 underline">
              Syarat layanan
            </Link>{" "}
            dan{" "}
            <Link href="/#privasi" className="text-zinc-500 underline">
              Kebijakan privasi
            </Link>
            .
          </p>
        </main>
        <aside className="relative m-3 flex min-h-[560px] min-w-0 flex-[1_1_480px] flex-col justify-center overflow-hidden rounded-3xl border border-indigo-100 bg-[linear-gradient(160deg,#EEF2FF_0%,#F5F3FF_60%,#FFFFFF_100%)] p-12">
          <div
            aria-hidden="true"
            className="absolute -top-[120px] -right-[120px] size-[360px] rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,.18),rgba(99,102,241,0))]"
          />
          <AuthCarousel />
        </aside>
      </div>

      {/* Mobile */}
      <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[linear-gradient(180deg,#EEF2FF_0%,#F8F8FF_55%,#FFFFFF_100%)] md:hidden">
        <header className="px-5 pt-[18px]">
          <Logo small />
        </header>
        <AuthCarousel small className="flex-1 px-6 pt-3 pb-5" />
        <div className="a-up relative flex flex-col gap-3.5 rounded-t-3xl bg-white px-5 pt-3 pb-[calc(28px+env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(79,70,229,.08)]">
          <span aria-hidden="true" className="mb-1.5 h-1 w-9 self-center rounded-sm bg-zinc-200" />
          {step === "start" ? (
            <div className="flex flex-col gap-3">
              {google && (
                <GoogleButton
                  label="Lanjut dengan Google"
                  callbackURL={next}
                  className="h-[52px] rounded-[14px] text-base"
                />
              )}
              <button
                type="button"
                onClick={() => setStep("email")}
                className="press h-[52px] cursor-pointer rounded-[14px] bg-zinc-900 text-base font-medium text-zinc-50"
              >
                Pakai email
              </button>
              <p className="m-0 mt-1 text-center text-sm text-zinc-500">
                Belum punya akun?{" "}
                <Link href="/sign-up" className="font-medium text-zinc-900">
                  Daftar gratis
                </Link>
              </p>
            </div>
          ) : (
            <div className="a-in flex flex-col gap-1">
              <button
                type="button"
                onClick={() => setStep("start")}
                className="flex h-11 cursor-pointer items-center gap-1 self-start text-sm font-medium text-zinc-600"
              >
                <IconChevronLeft size={18} />
                Kembali
              </button>
              <SignInForm big next={next} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
