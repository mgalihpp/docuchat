import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { UTApi } from "uploadthing/server";
import { z } from "zod";

import { inngest } from "@/inngest/client";
import { document } from "@/server/db/schema";

import { createTRPCRouter, protectedProcedure } from "../trpc";

const utapi = new UTApi();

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

  /** Dipanggil client setelah UploadThing selesai. Membuat record + memicu ingestion. */
  register: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        mimeType: z.string().min(1),
        sizeBytes: z.number().int().positive(),
        fileKey: z.string().min(1),
        fileUrl: z.string().url(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Cegah SSRF: ingestion mengunduh fileUrl, jadi hanya terima host UploadThing.
      const host = new URL(input.fileUrl).hostname;
      const trusted =
        host === "utfs.io" || host.endsWith(".ufs.sh") || host === "ufs.sh";
      if (!trusted) throw new TRPCError({ code: "BAD_REQUEST", message: "URL file tidak valid" });

      const [doc] = await ctx.db
        .insert(document)
        .values({ ...input, userId: ctx.user.id })
        .returning();
      await inngest.send({
        name: "document/uploaded",
        data: { documentId: doc!.id },
      });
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
      await inngest.send({ name: "document/uploaded", data: { documentId: doc.id } });
    }),

  /** Hard delete: file di UploadThing + baris DB (chunk ikut terhapus via cascade). */
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [doc] = await ctx.db
        .select()
        .from(document)
        .where(and(eq(document.id, input.id), eq(document.userId, ctx.user.id)));
      if (!doc) throw new TRPCError({ code: "NOT_FOUND" });
      await utapi.deleteFiles(doc.fileKey);
      await ctx.db.delete(document).where(eq(document.id, doc.id));
    }),
});
