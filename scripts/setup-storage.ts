import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });
config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);

const { error } = await supabase.storage.createBucket("documents", {
  public: false,
  fileSizeLimit: 16 * 1024 * 1024,
  allowedMimeTypes: ["application/pdf", "text/plain", "text/markdown"],
});

if (error && !/already exists/i.test(error.message)) {
  console.error("Gagal membuat bucket:", error.message);
  process.exit(1);
}
console.log('Bucket "documents" siap (private).');
