import type { MessageSource } from "@/server/db/schema";

const CITATION = /\[(\d+(?:\s*,\s*\d+)*)\]/g;

/**
 * Sisakan hanya sumber yang benar-benar dikutip jawaban, dan nomori ulang
 * berurutan ([3] -> [1]) supaya nomor di teks selalu cocok dengan daftar sumber.
 * Nomor di luar jangkauan (halusinasi) dibuang dari teks.
 * Tanpa sitasi sama sekali (mis. "tidak ditemukan"): tidak ada sumber yang ditampilkan.
 */
export function keepCitedSources(
  answer: string,
  sources: MessageSource[],
): { answer: string; sources: MessageSource[] } {
  const order: number[] = []; // nomor lama (1-based), urut kemunculan
  for (const m of answer.matchAll(CITATION)) {
    for (const raw of m[1]!.split(",")) {
      const n = Number(raw.trim());
      if (n >= 1 && n <= sources.length && !order.includes(n)) order.push(n);
    }
  }
  if (order.length === 0) return { answer, sources: [] };

  const renumber = new Map(order.map((oldN, i) => [oldN, i + 1]));
  const rewritten = answer
    .replace(CITATION, (_, group: string) => {
      const mapped = group
        .split(",")
        .map((raw) => renumber.get(Number(raw.trim())))
        .filter((n): n is number => n !== undefined);
      return mapped.length ? `[${[...new Set(mapped)].join(", ")}]` : "";
    })
    .replace(/ +([.,;:])/g, "$1");

  return { answer: rewritten, sources: order.map((n) => sources[n - 1]!) };
}
