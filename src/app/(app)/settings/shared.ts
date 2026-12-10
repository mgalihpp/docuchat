"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

export const TABS = [
  { id: "profil", label: "Profil" },
  { id: "keamanan", label: "Keamanan" },
  { id: "data", label: "Data dan privasi" },
  { id: "hapus", label: "Hapus akun" },
] as const;

export type TabId = (typeof TABS)[number]["id"];

export const parseTab = (v: string | null): TabId | null => TABS.find((t) => t.id === v)?.id ?? null;

export const LANGUAGES = [
  { value: "auto", label: "Ikuti bahasa pertanyaanku", short: "Ikuti pertanyaan" },
  { value: "id", label: "Selalu Bahasa Indonesia", short: "Indonesia" },
  { value: "en", label: "Selalu English", short: "English" },
] as const;

export type AnswerLanguage = (typeof LANGUAGES)[number]["value"];

export const asLanguage = (v: unknown): AnswerLanguage =>
  LANGUAGES.find((l) => l.value === v)?.value ?? "auto";

export const SESSIONS_KEY = ["auth", "sessions"] as const;

/** Dipakai bersama oleh tab Keamanan dan baris "N perangkat" di akun mobile. */
export function useSessions() {
  return useQuery({
    queryKey: SESSIONS_KEY,
    queryFn: async () => {
      const { data, error } = await authClient.listSessions();
      if (error) throw new Error(error.message ?? "Gagal memuat perangkat");
      return { sessions: data ?? [], fetchedAt: Date.now() };
    },
  });
}

const AUTH_ERRORS: Record<string, string> = {
  INVALID_PASSWORD: "Kata sandi sekarang salah.",
  PASSWORD_TOO_SHORT: "Kata sandi baru terlalu pendek. Minimal 8 karakter.",
  PASSWORD_TOO_LONG: "Kata sandi baru terlalu panjang.",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "Akunmu belum punya kata sandi.",
  SESSION_EXPIRED: "Demi keamanan, keluar lalu masuk lagi, kemudian ulangi.",
};

export function authErrorMessage(error: { code?: string; message?: string } | null | undefined) {
  if (!error) return "Terjadi kesalahan. Coba lagi.";
  return (error.code && AUTH_ERRORS[error.code]) || error.message || "Terjadi kesalahan. Coba lagi.";
}

const rtf = new Intl.RelativeTimeFormat("id", { numeric: "auto" });

export function ago(date: Date | string, now: number) {
  const s = Math.round((new Date(date).getTime() - now) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, sec] of steps) if (Math.abs(s) >= sec) return rtf.format(Math.round(s / sec), unit);
  return "baru saja";
}

/** "Chrome di Windows". Urutan cek penting: UA Edge memuat "Chrome", UA Chrome memuat "Safari". */
export function deviceLabel(ua: string | null | undefined) {
  const s = ua ?? "";
  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\//.test(s)
      ? "Opera"
      : /Firefox\//.test(s)
        ? "Firefox"
        : /Chrome\//.test(s) || /CriOS\//.test(s)
          ? "Chrome"
          : /Safari\//.test(s)
            ? "Safari"
            : null;
  const os = /iPhone/.test(s)
    ? "iPhone"
    : /iPad/.test(s)
      ? "iPad"
      : /Android/.test(s)
        ? "Android"
        : /Windows/.test(s)
          ? "Windows"
          : /Mac OS X|Macintosh/.test(s)
            ? "Mac"
            : /Linux/.test(s)
              ? "Linux"
              : null;
  const mobile = os === "iPhone" || os === "Android";
  if (!browser && !os) return { label: "Perangkat tidak dikenal", mobile };
  return { label: [browser ?? "Browser", os && `di ${os}`].filter(Boolean).join(" "), mobile };
}

export function useSignOut() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return {
    pending,
    signOut: async () => {
      setPending(true);
      await authClient.signOut();
      router.push("/sign-in");
      router.refresh();
    },
  };
}
