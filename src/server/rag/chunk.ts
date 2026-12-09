export type PageText = { page: number; text: string };
export type TextChunk = {
  content: string;
  pageStart: number;
  pageEnd: number;
};

const CHUNK_SIZE = 1200; // karakter
const CHUNK_OVERLAP = 200;

/**
 * Pecah teks per halaman menjadi chunk ±1200 karakter dengan overlap,
 * memotong di batas kalimat/paragraf bila memungkinkan. Menyimpan rentang halaman.
 */
export function chunkPages(pages: PageText[]): TextChunk[] {
  // Gabung semua halaman jadi satu stream, catat offset awal tiap halaman.
  let full = "";
  const starts: { page: number; offset: number }[] = [];
  for (const p of pages) {
    const text = p.text.replace(/\s+\n/g, "\n").trim();
    if (!text) continue;
    starts.push({ page: p.page, offset: full.length });
    full += text + "\n\n";
  }

  const pageAt = (offset: number) => {
    let current = starts[0]?.page ?? 1;
    for (const s of starts) {
      if (s.offset <= offset) current = s.page;
      else break;
    }
    return current;
  };

  const chunks: TextChunk[] = [];
  let pos = 0;
  while (pos < full.length) {
    let end = Math.min(pos + CHUNK_SIZE, full.length);
    if (end < full.length) {
      const window = full.slice(pos, end);
      const cut = Math.max(
        window.lastIndexOf("\n\n"),
        window.lastIndexOf(". "),
        window.lastIndexOf("\n"),
      );
      if (cut > CHUNK_SIZE * 0.5) end = pos + cut + 1;
    }
    const content = full.slice(pos, end).trim();
    if (content.length > 20) {
      chunks.push({
        content,
        pageStart: pageAt(pos),
        pageEnd: pageAt(Math.max(pos, end - 1)),
      });
    }
    if (end >= full.length) break;
    pos = Math.max(end - CHUNK_OVERLAP, pos + 1);
  }
  return chunks;
}
