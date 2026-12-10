import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { extractText, getDocumentProxy } from "unpdf";

import type { PageText } from "./chunk";

export const SUPPORTED_MIME = [
  "application/pdf",
  "text/plain",
  "text/markdown",
] as const;

const OCR_MODEL = "gemini-3.5-flash-lite";
/** Rata-rata karakter per halaman di bawah ini dianggap PDF hasil scan. */
const MIN_CHARS_PER_PAGE = 40;
const PAGE_MARK = /^=== HALAMAN (\d+) ===$/m;

/** Baca PDF hasil scan/foto dengan Gemini, dipecah per halaman. */
async function ocrPdf(data: Uint8Array, pageCount: number): Promise<PageText[]> {
  const { text } = await generateText({
    model: google(OCR_MODEL),
    messages: [
      {
        role: "user",
        content: [
          { type: "file", data, mediaType: "application/pdf" },
          {
            type: "text",
            text: `Salin semua teks pada dokumen ini apa adanya, termasuk tulisan tangan dan tanda tangan bernama. Jangan meringkas. Sebelum isi setiap halaman tulis baris "=== HALAMAN n ===" (n = nomor halaman, 1 sampai ${pageCount}).`,
          },
        ],
      },
    ],
  });
  const parts = text.split(PAGE_MARK);
  if (parts.length < 3) return [{ page: 1, text: text.trim() }];
  const pages: PageText[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    pages.push({ page: Number(parts[i]), text: (parts[i + 1] ?? "").trim() });
  }
  return pages;
}

export async function extractPages(
  data: ArrayBuffer,
  mimeType: string,
): Promise<PageText[]> {
  if (mimeType === "application/pdf") {
    const bytes = new Uint8Array(data);
    // unpdf memindahkan buffer ke worker; beri salinan supaya bytes tetap bisa dipakai OCR.
    const pdf = await getDocumentProxy(bytes.slice()).catch((e: unknown) => {
      if (e instanceof Error && /password/i.test(e.name + e.message)) {
        throw new Error("File ini dikunci kata sandi. Buka kuncinya dulu, lalu upload lagi.");
      }
      throw e;
    });
    const { text } = await extractText(pdf, { mergePages: false });
    const chars = text.reduce((n, t) => n + t.trim().length, 0);
    if (text.length > 0 && chars / text.length >= MIN_CHARS_PER_PAGE) {
      return text.map((t, i) => ({ page: i + 1, text: t }));
    }
    return ocrPdf(bytes, text.length);
  }
  if (mimeType === "text/plain" || mimeType === "text/markdown") {
    return [{ page: 1, text: new TextDecoder().decode(data) }];
  }
  throw new Error(`Tipe file tidak didukung: ${mimeType}`);
}
