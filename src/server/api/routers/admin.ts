import { TRPCError } from "@trpc/server";
import { and, avg, count, countDistinct, desc, eq, gte, isNotNull, sql } from "drizzle-orm";

import { isAdmin } from "@/server/auth";
import { conversation, document, message, user } from "@/server/db/schema";

import { createTRPCRouter, protectedProcedure } from "../trpc";

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!isAdmin(ctx.user.email)) throw new TRPCError({ code: "FORBIDDEN" });
  return next();
});

const daysAgo = (n: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};

export const adminRouter = createTRPCRouter({
  overview: adminProcedure.query(async ({ ctx }) => {
    const since = daysAgo(6);
    const prevSince = daysAgo(13);
    const day = sql<string>`to_char(${message.createdAt}, 'YYYY-MM-DD')`;

    const [
      [active],
      [activePrev],
      [docs],
      [failedDocs],
      [questions],
      [latency],
      [rated],
      [helpful],
      perDay,
      badAnswers,
      failures,
    ] = await Promise.all([
      ctx.db
        .select({ n: countDistinct(conversation.userId) })
        .from(message)
        .innerJoin(conversation, eq(conversation.id, message.conversationId))
        .where(gte(message.createdAt, since)),
      ctx.db
        .select({ n: countDistinct(conversation.userId) })
        .from(message)
        .innerJoin(conversation, eq(conversation.id, message.conversationId))
        .where(and(gte(message.createdAt, prevSince), sql`${message.createdAt} < ${since}`)),
      ctx.db.select({ n: count() }).from(document).where(gte(document.createdAt, since)),
      ctx.db
        .select({ n: count() })
        .from(document)
        .where(and(gte(document.createdAt, since), eq(document.status, "failed"))),
      ctx.db
        .select({ n: count() })
        .from(message)
        .where(and(gte(message.createdAt, since), eq(message.role, "user"))),
      ctx.db
        .select({ ms: avg(message.latencyMs) })
        .from(message)
        .where(and(gte(message.createdAt, since), isNotNull(message.latencyMs))),
      ctx.db.select({ n: count() }).from(message).where(isNotNull(message.feedback)),
      ctx.db.select({ n: count() }).from(message).where(eq(message.feedback, 1)),
      ctx.db
        .select({ day, n: count() })
        .from(message)
        .where(and(gte(message.createdAt, since), eq(message.role, "user")))
        .groupBy(day),
      ctx.db
        .select({
          id: message.id,
          answer: message.content,
          createdAt: message.createdAt,
          conversationTitle: conversation.title,
          documentName: document.name,
        })
        .from(message)
        .innerJoin(conversation, eq(conversation.id, message.conversationId))
        .leftJoin(document, eq(document.id, conversation.documentId))
        .where(eq(message.feedback, -1))
        .orderBy(desc(message.createdAt))
        .limit(5),
      ctx.db
        .select({
          id: document.id,
          name: document.name,
          email: user.email,
          error: document.error,
          createdAt: document.updatedAt,
        })
        .from(document)
        .innerJoin(user, eq(user.id, document.userId))
        .where(eq(document.status, "failed"))
        .orderBy(desc(document.updatedAt))
        .limit(10),
    ]);

    const counts = new Map(perDay.map((r) => [r.day, r.n]));
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = daysAgo(6 - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return { date: d, questions: counts.get(key) ?? 0 };
    });

    return {
      activeUsers: active?.n ?? 0,
      activeUsersPrev: activePrev?.n ?? 0,
      documents: docs?.n ?? 0,
      failedDocuments: failedDocs?.n ?? 0,
      questions: questions?.n ?? 0,
      avgLatencyMs: latency?.ms ? Number(latency.ms) : null,
      rated: rated?.n ?? 0,
      helpful: helpful?.n ?? 0,
      days,
      badAnswers,
      failures,
    };
  }),
});
