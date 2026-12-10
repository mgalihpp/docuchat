import { TRPCError } from "@trpc/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";

import { folder, folderColor } from "@/server/db/schema";

import { createTRPCRouter, protectedProcedure } from "../trpc";

const Name = z.string().trim().min(1).max(40);

export const folderRouter = createTRPCRouter({
  list: protectedProcedure.query(({ ctx }) =>
    ctx.db
      .select()
      .from(folder)
      .where(eq(folder.userId, ctx.user.id))
      .orderBy(asc(folder.createdAt)),
  ),

  create: protectedProcedure
    .input(z.object({ name: Name, color: z.enum(folderColor.enumValues).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .insert(folder)
        .values({ userId: ctx.user.id, name: input.name, color: input.color })
        .returning();
      return row!;
    }),

  rename: protectedProcedure
    .input(z.object({ id: z.string().uuid(), name: Name }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .update(folder)
        .set({ name: input.name })
        .where(and(eq(folder.id, input.id), eq(folder.userId, ctx.user.id)))
        .returning();
      if (!row) throw new TRPCError({ code: "NOT_FOUND" });
      return row;
    }),

  /** Dokumen di dalamnya tidak ikut terhapus, hanya keluar dari folder. */
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(({ ctx, input }) =>
      ctx.db
        .delete(folder)
        .where(and(eq(folder.id, input.id), eq(folder.userId, ctx.user.id))),
    ),
});
