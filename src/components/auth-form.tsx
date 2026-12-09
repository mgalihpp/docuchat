"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { signIn, signUp } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isSignUp = mode === "sign-up";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    const { error } = isSignUp
      ? await signUp.email({ email, password, name: String(form.get("name")) })
      : await signIn.email({ email, password });

    setLoading(false);
    if (error) return setError(error.message ?? "Terjadi kesalahan");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-sm flex-col gap-3">
      <h1 className="text-2xl font-bold">{isSignUp ? "Daftar" : "Masuk"}</h1>
      {isSignUp && (
        <input name="name" required placeholder="Nama" className="rounded-md border p-2" />
      )}
      <input
        name="email"
        type="email"
        required
        placeholder="Email"
        className="rounded-md border p-2"
      />
      <input
        name="password"
        type="password"
        required
        minLength={8}
        placeholder="Kata sandi (min. 8 karakter)"
        className="rounded-md border p-2"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        disabled={loading}
        className="rounded-md bg-black p-2 text-white disabled:opacity-50"
      >
        {loading ? "Memproses..." : isSignUp ? "Daftar" : "Masuk"}
      </button>
      <p className="text-sm text-neutral-600">
        {isSignUp ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link href={isSignUp ? "/sign-in" : "/sign-up"} className="underline">
          {isSignUp ? "Masuk" : "Daftar"}
        </Link>
      </p>
    </form>
  );
}
