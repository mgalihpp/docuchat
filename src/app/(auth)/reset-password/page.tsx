import type { Metadata } from "next";

import { ResetPassword } from "@/components/auth/reset-password";

export const metadata: Metadata = { title: "Buat kata sandi baru · DocuChat" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  return <ResetPassword token={error ? null : (token ?? null)} />;
}
