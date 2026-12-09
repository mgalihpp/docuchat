import { google } from "@ai-sdk/google";
import { embed, embedMany } from "ai";

import { EMBEDDING_DIMENSIONS } from "@/server/db/schema";

const model = google.embedding("gemini-embedding-001");

const options = (taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY") => ({
  google: { outputDimensionality: EMBEDDING_DIMENSIONS, taskType },
});

export async function embedDocuments(values: string[]): Promise<number[][]> {
  const { embeddings } = await embedMany({
    model,
    values,
    providerOptions: options("RETRIEVAL_DOCUMENT"),
  });
  return embeddings;
}

export async function embedQuery(value: string): Promise<number[]> {
  const { embedding } = await embed({
    model,
    value,
    providerOptions: options("RETRIEVAL_QUERY"),
  });
  return embedding;
}
