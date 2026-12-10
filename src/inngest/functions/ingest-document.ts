import { eq } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { z } from "zod";

import { db } from "@/server/db";
import { env } from "@/env";
import { chunk, document, user } from "@/server/db/schema";
import { sendEmail } from "@/server/email";
import { chunkPages } from "@/server/rag/chunk";
import { embedDocuments } from "@/server/rag/embed";
import { extractPages } from "@/server/rag/extract";
import { storageAdmin } from "@/server/storage";

import { inngest } from "../client";

const EmbedBatch = 50;
const EventData = z.object({ documentId: z.string().uuid() });

const setStatus = (
  id: string,
  values: Partial<typeof document.$inferInsert>,
) =>
  db
    .update(document)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(document.id, id));

/**
 * Ingestion: ambil file -> ekstrak teks -> chunk -> embedding -> simpan.
 * Tiap step.run di-retry terpisah oleh Inngest.
 */
export const ingestDocument = inngest.createFunction(
  {
    id: "ingest-document",
    retries: 3,
    triggers: [{ event: "document/uploaded" }],
    onFailure: async ({ event, error }) => {
      const parsed = EventData.safeParse(event.data.event.data);
      if (parsed.success) {
        await setStatus(parsed.data.documentId, {
          status: "failed",
          error: error.message.slice(0, 500),
        });
      }
    },
  },
  async ({ event, step }) => {
    const { documentId } = EventData.parse(event.data);

    const doc = await step.run("load-document", async () => {
      const [row] = await db.select().from(document).where(eq(document.id, documentId));
      if (!row) throw new NonRetriableError("Dokumen tidak ditemukan");
      await setStatus(documentId, { status: "processing", error: null });
      return row;
    });

    const chunks = await step.run("extract-and-chunk", async () => {
      const { data: blob, error } = await storageAdmin().download(doc.storagePath);
      if (error || !blob) {
        throw new Error(`Gagal mengunduh file: ${error?.message ?? "kosong"}`);
      }
      const pages = await extractPages(await blob.arrayBuffer(), doc.mimeType);
      const result = chunkPages(pages);
      if (result.length === 0) {
        throw new NonRetriableError(
          "Tidak ada teks yang terbaca. Pastikan file tidak kosong dan hasil scan cukup jelas.",
        );
      }
      await setStatus(documentId, { pageCount: pages.length });
      return result;
    });

    await step.run("reset-chunks", () =>
      db.delete(chunk).where(eq(chunk.documentId, documentId)),
    );

    for (let i = 0; i < chunks.length; i += EmbedBatch) {
      const batch = chunks.slice(i, i + EmbedBatch);
      await step.run(`embed-${i}`, async () => {
        const embeddings = await embedDocuments(batch.map((c) => c.content));
        await db.insert(chunk).values(
          batch.map((c, j) => ({
            documentId,
            userId: doc.userId,
            chunkIndex: i + j,
            content: c.content,
            pageStart: c.pageStart,
            pageEnd: c.pageEnd,
            embedding: embeddings[j]!,
          })),
        );
      });
    }

    await step.run("mark-ready", () => setStatus(documentId, { status: "ready" }));

    await step.run("notify-ready", async () => {
      const [u] = await db
        .select({ email: user.email, name: user.name, notifyReady: user.notifyReady })
        .from(user)
        .where(eq(user.id, doc.userId));
      if (!u?.notifyReady) return;
      await sendEmail({
        to: u.email,
        subject: `${doc.name} siap ditanya`,
        text: `Halo ${u.name},

${doc.name} sudah selesai dibaca. Mulai bertanya di sini:
${env.NEXT_PUBLIC_APP_URL}/chat?doc=${doc.id}

DocuChat`,
      });
    });
    return { documentId, chunks: chunks.length };
  },
);

export const functions = [ingestDocument];
