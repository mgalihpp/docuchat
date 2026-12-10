import type { Metadata } from "next";

import { VerifyEmail } from "@/components/auth/verify-email";
import { getSession } from "@/server/auth";

export const metadata: Metadata = { title: "Cek email · DocuChat" };

export default async function VerifyEmailPage() {
  const session = await getSession();
  return <VerifyEmail email={session?.user.email ?? null} verified={!!session?.user.emailVerified} />;
}
