import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  vector,
} from "drizzle-orm/pg-core";

/** Dimensi embedding. Harus sama dengan outputDimensionality di src/server/rag/embed.ts */
export const EMBEDDING_DIMENSIONS = 768;

/* ---------------------------- Better Auth tables --------------------------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** "auto" = ikuti bahasa pertanyaan, "id", atau "en" */
  answerLanguage: text("answer_language").notNull().default("auto"),
  notifyReady: boolean("notify_ready").notNull().default(true),
  notifyQuota: boolean("notify_quota").notNull().default(false),
  /** null = belum menyelesaikan sambutan pertama */
  onboardedAt: timestamp("onboarded_at"),
  useCases: jsonb("use_cases").$type<string[]>(),
  plan: text("plan", { enum: ["free", "pro"] }).notNull().default("free"),
  planRenewsAt: timestamp("plan_renews_at"),
  teamWaitlist: boolean("team_waitlist").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ------------------------------ Domain tables ------------------------------ */

export const documentStatus = pgEnum("document_status", [
  "uploaded",
  "processing",
  "ready",
  "failed",
]);

export const folderColor = pgEnum("folder_color", [
  "indigo",
  "amber",
  "emerald",
  "rose",
  "sky",
  "zinc",
]);

export const folder = pgTable(
  "folder",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: folderColor("color").notNull().default("indigo"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("folder_user_idx").on(t.userId)],
);

export const document = pgTable(
  "document",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => folder.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    /** path objek di bucket Supabase Storage: `<userId>/<uuid>-<nama>` */
    storagePath: text("storage_path").notNull(),
    status: documentStatus("status").notNull().default("uploaded"),
    error: text("error"),
    pageCount: integer("page_count"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("document_user_idx").on(t.userId)],
);

export const chunk = pgTable(
  "chunk",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    pageStart: integer("page_start"),
    pageEnd: integer("page_end"),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
  },
  (t) => [
    index("chunk_document_idx").on(t.documentId),
    index("chunk_user_idx").on(t.userId),
    index("chunk_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

export const conversation = pgTable(
  "conversation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Cakupan pertanyaan: satu dokumen, satu folder, atau (keduanya null) semua dokumen. */
    documentId: uuid("document_id").references(() => document.id, {
      onDelete: "cascade",
    }),
    folderId: uuid("folder_id").references(() => folder.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("conversation_user_idx").on(t.userId)],
);

export type MessageSource = {
  chunkId: string;
  documentId: string;
  documentName: string;
  pageStart: number | null;
  pageEnd: number | null;
  content: string;
};

export const message = pgTable(
  "message",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    sources: jsonb("sources").$type<MessageSource[]>(),
    /** Penilaian pengguna untuk jawaban asisten: 1 membantu, -1 kurang tepat. */
    feedback: integer("feedback"),
    /** Lama pembuatan jawaban asisten (ms). */
    latencyMs: integer("latency_ms"),
    /** Saran pertanyaan lanjutan dari asisten. */
    followups: jsonb("followups").$type<string[]>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("message_conversation_idx").on(t.conversationId)],
);

export const invoice = pgTable(
  "invoice",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    period: text("period", { enum: ["monthly", "yearly"] }).notNull(),
    method: text("method").notNull(),
    /** Rupiah, sudah termasuk PPN. */
    amount: integer("amount").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("invoice_user_idx").on(t.userId)],
);

export const documentRelations = relations(document, ({ many, one }) => ({
  chunks: many(chunk),
  folder: one(folder, { fields: [document.folderId], references: [folder.id] }),
}));

export const chunkRelations = relations(chunk, ({ one }) => ({
  document: one(document, {
    fields: [chunk.documentId],
    references: [document.id],
  }),
}));

export const conversationRelations = relations(conversation, ({ many }) => ({
  messages: many(message),
}));

export const messageRelations = relations(message, ({ one }) => ({
  conversation: one(conversation, {
    fields: [message.conversationId],
    references: [conversation.id],
  }),
}));
