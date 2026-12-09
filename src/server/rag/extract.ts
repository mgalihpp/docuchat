import { extractText, getDocumentProxy } from "unpdf";

import type { PageText } from "./chunk";

export const SUPPORTED_MIME = [
  "application/pdf",
  "text/plain",
  "text/markdown",
] as const;

export async function extractPages(
  data: ArrayBuffer,
  mimeType: string,
): Promise<PageText[]> {
  if (mimeType === "application/pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(data));
    const { text } = await extractText(pdf, { mergePages: false });
    return text.map((t, i) => ({ page: i + 1, text: t }));
  }
  if (mimeType === "text/plain" || mimeType === "text/markdown") {
    return [{ page: 1, text: new TextDecoder().decode(data) }];
  }
  throw new Error(`Tipe file tidak didukung: ${mimeType}`);
}
