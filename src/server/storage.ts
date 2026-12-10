import "server-only";

import { createClient } from "@supabase/supabase-js";

import { env } from "@/env";

export const BUCKET = "documents";
export const MAX_FILE_BYTES = 16 * 1024 * 1024;

let bucket: ReturnType<ReturnType<typeof createClient>["storage"]["from"]> | undefined;

/**
 * Client admin (service role). Hanya di server: melewati semua aturan akses storage.
 * Dibuat saat pertama dipakai, bukan saat import, supaya build tanpa env Supabase tetap jalan.
 */
export function storageAdmin() {
  bucket ??= createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from(BUCKET);
  return bucket;
}

export function safeFileName(name: string) {
  return name.replace(/[^\w.\-]+/g, "_").slice(-100) || "file";
}
