import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignUp } from "@/components/auth/sign-up";
import { getSession, googleEnabled } from "@/server/auth";

export const metadata: Metadata = { title: "Daftar · DocuChat" };

export default async function SignUpPage() {
  if (await getSession()) redirect("/documents");
  return <SignUp google={googleEnabled} />;
}
