import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, gte, sum } from "drizzle-orm";
import { z } from "zod";

import { monthStart, PLANS, PRO_PRICE, totalWithTax } from "@/lib/plans";
import { conversation, document, invoice, message, user } from "@/server/db/schema";

import { createTRPCRouter, protectedProcedure } from "../trpc";

export const PAY_METHODS = ["QRIS", "Virtual account BCA", "GoPay", "OVO atau DANA"] as const;

export const accountRouter = createTRPCRouter({
  /** Pemakaian kuota saat ini untuk sidebar, billing, dan akun mobile. */
  usage: protectedProcedure.query(async ({ ctx }) => {
    const uid = ctx.user.id;
    const [[u], [docs], [questions]] = await Promise.all([
      ctx.db
        .select({ plan: user.plan, planRenewsAt: user.planRenewsAt, teamWaitlist: user.teamWaitlist })
        .from(user)
        .where(eq(user.id, uid)),
      ctx.db
        .select({ n: count(), pages: sum(document.pageCount) })
        .from(document)
        .where(eq(document.userId, uid)),
      ctx.db
        .select({ n: count() })
        .from(message)
        .innerJoin(conversation, eq(conversation.id, message.conversationId))
        .where(
          and(eq(conversation.userId, uid), eq(message.role, "user"), gte(message.createdAt, monthStart())),
        ),
    ]);
    const plan = u?.plan ?? "free";
    const now = new Date();
    return {
      plan,
      limits: PLANS[plan],
      planRenewsAt: u?.planRenewsAt ?? null,
      teamWaitlist: u?.teamWaitlist ?? false,
      documents: docs?.n ?? 0,
      pages: Number(docs?.pages ?? 0),
      questions: questions?.n ?? 0,
      quotaResetsAt: new Date(now.getFullYear(), now.getMonth() + 1, 1),
    };
  }),

  completeOnboarding: protectedProcedure
    .input(z.object({ useCases: z.array(z.string().max(40)).max(10) }))
    .mutation(({ ctx, input }) =>
      ctx.db
        .update(user)
        .set({ useCases: input.useCases, onboardedAt: new Date(), updatedAt: new Date() })
        .where(eq(user.id, ctx.user.id)),
    ),

  invoices: protectedProcedure.query(({ ctx }) =>
    ctx.db
      .select()
      .from(invoice)
      .where(eq(invoice.userId, ctx.user.id))
      .orderBy(desc(invoice.createdAt)),
  ),

  /**
   * Pembayaran simulasi: belum ada payment gateway. Dipanggil setelah layar
   * menunggu pembayaran selesai; mencatat tagihan dan mengaktifkan Pro.
   */
  upgrade: protectedProcedure
    .input(z.object({ period: z.enum(["monthly", "yearly"]), method: z.enum(PAY_METHODS) }))
    .mutation(async ({ ctx, input }) => {
      const now = new Date();
      const renews = new Date(now);
      if (input.period === "monthly") renews.setMonth(renews.getMonth() + 1);
      else renews.setFullYear(renews.getFullYear() + 1);
      await ctx.db.transaction(async (tx) => {
        await tx.insert(invoice).values({
          userId: ctx.user.id,
          period: input.period,
          method: input.method,
          amount: totalWithTax(PRO_PRICE[input.period]),
        });
        await tx
          .update(user)
          .set({ plan: "pro", planRenewsAt: renews, updatedAt: now })
          .where(eq(user.id, ctx.user.id));
      });
    }),

  cancelPlan: protectedProcedure.mutation(async ({ ctx }) => {
    const [u] = await ctx.db.select({ plan: user.plan }).from(user).where(eq(user.id, ctx.user.id));
    if (u?.plan !== "pro") throw new TRPCError({ code: "BAD_REQUEST", message: "Kamu tidak sedang di paket Pro" });
    await ctx.db
      .update(user)
      .set({ plan: "free", planRenewsAt: null, updatedAt: new Date() })
      .where(eq(user.id, ctx.user.id));
  }),

  joinTeamWaitlist: protectedProcedure.mutation(({ ctx }) =>
    ctx.db.update(user).set({ teamWaitlist: true }).where(eq(user.id, ctx.user.id)),
  ),
});
