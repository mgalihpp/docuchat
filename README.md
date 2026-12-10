# DocuChat

Chat dengan dokumen (RAG) dengan sitasi halaman.

**Stack:** Next.js 16 (App Router) · tRPC v11 + TanStack Query · Drizzle ORM · Supabase Postgres + pgvector · Better Auth · Inngest · Supabase Storage · Gemini (embedding + LLM) · Tailwind.

## Setup

1. Salin env dan isi nilainya:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   | Variabel | Dari mana |
   |---|---|
   | `DATABASE_URL` | Supabase > Project Settings > Database > Connection string (pooler, port 6543) |
   | `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase > Project Settings > API |
   | `GOOGLE_GENERATIVE_AI_API_KEY` | aistudio.google.com/apikey |
   | `INNGEST_*` | kosongkan saat dev |

2. Siapkan database:

   ```powershell
   bun run db:extensions   # CREATE EXTENSION vector
   bun run db:migrate      # jangan pakai db:push: drizzle-kit crash saat introspeksi Supabase
   bun run storage:setup   # buat bucket private "documents"
   ```

3. Jalankan, di dua terminal:

   ```powershell
   bun dev
   bun run inngest:dev     # Inngest Dev Server di http://localhost:8288
   ```

Buka http://localhost:3000, daftar, unggah PDF, tunggu status "Siap", lalu klik Chat.

## Alur

```
Upload (signed URL ke Supabase Storage) -> trpc document.register -> event document/uploaded
  -> Inngest ingest-document: fetch -> extract -> chunk -> embed -> simpan (pgvector)
Tanya (trpc chat.ask) -> embed query -> cosine search (per user) -> Gemini -> jawaban + sumber
```

## Struktur

```
src/
  env.ts                      validasi env (t3-env)
  server/
    db/{index,schema}.ts      Drizzle + tabel Better Auth + domain
    auth.ts                   Better Auth (email/password)
    api/{trpc,root}.ts        tRPC init, context, protectedProcedure
    api/routers/              document, chat
    rag/                      extract, chunk, embed, retrieve
    storage.ts                client admin Supabase Storage
  inngest/                    client + function ingest-document
  trpc/                       react provider, server caller
  app/                        halaman + route handler (/api/auth, /api/trpc, /api/inngest)
```

## Catatan

- Dimensi embedding 768 (`EMBEDDING_DIMENSIONS` di `schema.ts`). Ganti model embedding = ganti dimensi + re-ingest.
- `MIN_SCORE` di `rag/retrieve.ts` menentukan kapan jawaban "tidak ditemukan"; sesuaikan dengan data nyata.
- PDF hasil scan (tanpa teks) belum didukung (butuh OCR).
- Row Level Security Supabase tidak dipakai: akses DB lewat koneksi server, isolasi dijaga di query (`user_id`). Jangan expose tabel lewat Supabase Data API.
- Production: isi `INNGEST_EVENT_KEY` dan `INNGEST_SIGNING_KEY`, lalu sync app di dashboard Inngest.
