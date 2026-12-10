import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { inngest } from "@/inngest/client";
import type { Db } from "@/server/db";
import { document } from "@/server/db/schema";
import { MAX_FILE_BYTES, safeFileName, storageAdmin } from "@/server/storage";

import { createTRPCRouter, protectedProcedure } from "../trpc";

const ALLOWED_MIME = ["application/pdf", "text/plain", "text/markdown"];

/**
 * Kirim event ingestion. Bila gagal (Inngest tidak terjangkau), tandai dokumen
 * "failed" supaya pengguna bisa menekan "Coba lagi", bukan macet di "Menunggu".
 */
async function startIngestion(db: Db, documentId: string) {
  try {
    await inngest.send({ name: "document/uploaded", data: { documentId } });
  } catch (e) {
    await db
      .update(document)
      .set({
        status: "failed",
        error: "Gagal memulai pemrosesan. Coba lagi sebentar.",
        updatedAt: new Date(),
      })
      .where(eq(document.id, documentId));
    console.error("[inngest.send]", e);
  }
}

export const documentRouter = createTRPCRouter({
  list: protectedProcedure.query(({ ctx }) =>
    ctx.db
      .select()
      .from(document)
      .where(eq(document.userId, ctx.user.id))
      .orderBy(desc(document.createdAt)),
  ),

  byId: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(document)
        .where(and(eq(document.id, input.id), eq(document.userId, ctx.user.id)));
      if (!row) throw new TRPCError({ code: "NOT_FOUND" });
      return row;
    }),

  /** Langkah 1: minta signed upload URL. Path selalu diawali `<userId>/`. */
  createUpload: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(255),
        mimeType: z.string(),
        sizeBytes: z.number().int().positive(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (!ALLOWED_MIME.includes(input.mimeType)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Hanya PDF, TXT, atau Markdown" });
      }
      if (input.sizeBytes > MAX_FILE_BYTES) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Ukuran file maksimal 16 MB" });
      }
      const path = `${ctx.user.id}/${crypto.randomUUID()}-${safeFileName(input.name)}`;
      const { data, error } = await storageAdmin.createSignedUploadUrl(path);
      if (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      }
      return { path: data.path, token: data.token };
    }),

  /** Langkah 3: setelah file terunggah, buat record dan picu ingestion. */
  register: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(255),
        mimeType: z.string(),
        sizeBytes: z.number().int().positive(),
        storagePath: z.string().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Path wajib milik user ini (cegah mendaftarkan file user lain).
      if (!input.storagePath.startsWith(`${ctx.user.id}/`)) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      const { data: exists } = await storageAdmin.exists(input.storagePath);
      if (!exists) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "File belum terunggah" });
      }

      const [doc] = await ctx.db
        .insert(document)
        .values({ ...input, userId: ctx.user.id })
        .returning();
      await startIngestion(ctx.db, doc!.id);
      return doc!;
    }),

  retry: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [doc] = await ctx.db
        .update(document)
        .set({ status: "uploaded", error: null, updatedAt: new Date() })
        .where(and(eq(document.id, input.id), eq(document.userId, ctx.user.id)))
        .returning();
      if (!doc) throw new TRPCError({ code: "NOT_FOUND" });
      await startIngestion(ctx.db, doc.id);
    }),

  /** Hard delete: objek di Storage + baris DB (chunk ikut terhapus via cascade). */
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [doc] = await ctx.db
        .select()
        .from(document)
        .where(and(eq(document.id, input.id), eq(document.userId, ctx.user.id)));
      if (!doc) throw new TRPCError({ code: "NOT_FOUND" });
      const { error } = await storageAdmin.remove([doc.storagePath]);
      if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      await ctx.db.delete(document).where(eq(document.id, doc.id));
    }),
});
