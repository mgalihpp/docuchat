import { createClient } from "@supabase/supabase-js";

import { env } from "@/env";

/**
 * Client publik (anon key). Bucket "documents" private tanpa policy,
 * jadi client ini hanya bisa upload lewat signed upload token dari server.
 */
export const supabaseBrowser = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
