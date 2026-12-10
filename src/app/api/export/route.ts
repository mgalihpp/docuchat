import { asc, eq, inArray } from "drizzle-orm";

import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { conversation, document, folder, invoice, message, user } from "@/server/db/schema";

export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return Response.json({ error: "Belum masuk" }, { status: 401 });
  const uid = session.user.id;

  const [[profile], documents, conversations, invoices] = await Promise.all([
    db
      .select({
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        plan: user.plan,
        planRenewsAt: user.planRenewsAt,
        answerLanguage: user.answerLanguage,
        notifyReady: user.notifyReady,
        notifyQuota: user.notifyQuota,
        useCases: user.useCases,
      })
      .from(user)
      .where(eq(user.id, uid)),
    db
      .select({
        name: document.name,
        status: document.status,
        pages: document.pageCount,
        sizeBytes: document.sizeBytes,
        createdAt: document.createdAt,
        folder: folder.name,
      })
      .from(document)
      .leftJoin(folder, eq(folder.id, document.folderId))
      .where(eq(document.userId, uid))
      .orderBy(asc(document.createdAt)),
    db
      .select({
        id: conversation.id,
        title: conversation.title,
        createdAt: conversation.createdAt,
        document: document.name,
        folder: folder.name,
      })
      .from(conversation)
      .leftJoin(document, eq(document.id, conversation.documentId))
      .leftJoin(folder, eq(folder.id, conversation.folderId))
      .where(eq(conversation.userId, uid))
      .orderBy(asc(conversation.createdAt)),
    db
      .select({ period: invoice.period, method: invoice.method, amount: invoice.amount, createdAt: invoice.createdAt })
      .from(invoice)
      .where(eq(invoice.userId, uid))
      .orderBy(asc(invoice.createdAt)),
  ]);

  const messages = conversations.length
    ? await db
        .select({
          conversationId: message.conversationId,
          role: message.role,
          content: message.content,
          sources: message.sources,
          createdAt: message.createdAt,
        })
        .from(message)
        .where(
          inArray(
            message.conversationId,
            conversations.map((c) => c.id),
          ),
        )
        .orderBy(asc(message.createdAt))
    : [];

  const byConversation = Map.groupBy(messages, (m) => m.conversationId);
  const body = {
    exportedAt: new Date(),
    profile,
    documents,
    conversations: conversations.map(({ id, ...c }) => ({
      ...c,
      messages: (byConversation.get(id) ?? []).map((m) => ({ role: m.role, content: m.content, sources: m.sources, createdAt: m.createdAt })),
    })),
    invoices,
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="docuchat-export.json"',
      "Cache-Control": "no-store",
    },
  });
}
