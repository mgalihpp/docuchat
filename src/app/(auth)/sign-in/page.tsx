import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignIn } from "@/components/auth/sign-in";
import { getSession, googleEnabled } from "@/server/auth";

export const metadata: Metadata = { title: "Masuk · DocuChat" };

/** Hanya izinkan redirect ke path internal. */
const safeNext = (next?: string) => (next?.startsWith("/") && !next.startsWith("//") ? next : "/documents");

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getSession()) redirect(safeNext(next));
  return <SignIn google={googleEnabled} next={safeNext(next)} />;
}
