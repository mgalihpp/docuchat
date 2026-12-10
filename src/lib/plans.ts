/** Batas paket. Dipakai server (penegakan kuota) dan client (tampilan). */
export const PLANS = {
  free: { label: "Free", documents: 3, pages: 100, questionsPerMonth: 50 },
  pro: { label: "Pro", documents: 100, pages: 5000, questionsPerMonth: 1000 },
} as const;

export type PlanId = keyof typeof PLANS;

export const PRO_PRICE = { monthly: 79_000, yearly: 790_000 } as const;
export const TAX_RATE = 0.11;

export const totalWithTax = (base: number) => base + Math.round(base * TAX_RATE);

export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");

/** Tanggal 1 bulan ini, awal periode kuota pertanyaan. */
export function monthStart(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}
