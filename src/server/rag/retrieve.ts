import { and, cosineDistance, desc, eq, gt, sql } from "drizzle-orm";

import type { Db } from "@/server/db";
import { chunk, document, type MessageSource } from "@/server/db/schema";

import { embedQuery } from "./embed";

/** Skor cosine di bawah ini dianggap tidak relevan (jawab "tidak ditemukan"). */
export const MIN_SCORE = 0.45;
export const TOP_K = 6;

export async function retrieve(
  db: Db,
  opts: {
    userId: string;
    question: string;
    documentId?: string | null;
    folderId?: string | null;
  },
): Promise<{ sources: MessageSource[]; topScore: number }> {
  const queryEmbedding = await embedQuery(opts.question);
  const similarity = sql<number>`1 - (${cosineDistance(chunk.embedding, queryEmbedding)})`;

  const rows = await db
    .select({
      chunkId: chunk.id,
      documentId: chunk.documentId,
      documentName: document.name,
      pageStart: chunk.pageStart,
      pageEnd: chunk.pageEnd,
      content: chunk.content,
      score: similarity,
    })
    .from(chunk)
    .innerJoin(document, eq(document.id, chunk.documentId))
    .where(
      and(
        eq(chunk.userId, opts.userId), // isolasi per user
        opts.documentId ? eq(chunk.documentId, opts.documentId) : undefined,
        opts.folderId ? eq(document.folderId, opts.folderId) : undefined,
        gt(similarity, MIN_SCORE),
      ),
    )
    .orderBy(desc(similarity))
    .limit(TOP_K);

  return {
    topScore: rows[0]?.score ?? 0,
    sources: rows.map(({ score: _score, ...s }) => s),
  };
}
