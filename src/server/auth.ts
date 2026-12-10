import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { cache } from "react";

import { env } from "@/env";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { sendEmail } from "@/server/email";
import { storageAdmin } from "@/server/storage";

export const googleEnabled = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Buat kata sandi baru DocuChat",
        text: `Halo ${user.name},\n\nBuka link ini untuk membuat kata sandi baru (berlaku 1 jam):\n${url}\n\nAbaikan email ini kalau kamu tidak memintanya.`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Aktifkan akun DocuChat",
        text: `Halo ${user.name},\n\nKlik link ini untuk mengaktifkan akunmu (berlaku 1 jam):\n${url}`,
      });
    },
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID!,
          clientSecret: env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : undefined,
  user: {
    deleteUser: {
      enabled: true,
      // Baris DB terhapus lewat cascade; file di Storage harus dihapus manual.
      beforeDelete: async (u) => {
        const { data } = await storageAdmin().list(u.id, { limit: 1000 });
        const paths = (data ?? []).map((f) => `${u.id}/${f.name}`);
        if (paths.length) await storageAdmin().remove(paths);
      },
    },
    additionalFields: {
      answerLanguage: { type: "string", required: false, defaultValue: "auto" },
      notifyReady: { type: "boolean", required: false, defaultValue: true },
      notifyQuota: { type: "boolean", required: false, defaultValue: false },
      onboardedAt: { type: "date", required: false, input: false },
    },
  },
  plugins: [nextCookies()], // harus plugin terakhir
});

/** Session untuk Server Component / route handler. Di-cache per request. */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

export function isAdmin(email: string) {
  return (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .includes(email.toLowerCase());
}

export type Session = typeof auth.$Infer.Session;
