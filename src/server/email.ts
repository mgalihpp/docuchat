import "server-only";

import { env } from "@/env";

/**
 * Kirim email lewat Resend bila RESEND_API_KEY diisi.
 * Tanpa key (dev), isi email dicetak ke terminal supaya link tetap bisa dibuka.
 */
export async function sendEmail(opts: { to: string; subject: string; text: string }) {
  if (!env.RESEND_API_KEY) {
    console.log(`\n[email] ke ${opts.to}: ${opts.subject}\n${opts.text}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM ?? "DocuChat <onboarding@resend.dev>",
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
    }),
  });
  if (!res.ok) console.error("[email] gagal kirim", res.status, await res.text());
}
