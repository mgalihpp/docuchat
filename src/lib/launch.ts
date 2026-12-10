/**
 * Mode marketing-only: hanya landing page yang hidup, app dan API belum dibuka.
 * Aktif bila NEXT_PUBLIC_MARKETING_ONLY=1 (di-inline saat build).
 */
export const MARKETING_ONLY = process.env.NEXT_PUBLIC_MARKETING_ONLY === "1";
