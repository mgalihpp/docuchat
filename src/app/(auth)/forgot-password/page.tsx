import type { Metadata } from "next";

import { ForgotPassword } from "@/components/auth/forgot-password";

export const metadata: Metadata = { title: "Lupa kata sandi · DocuChat" };

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}
