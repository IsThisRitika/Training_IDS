
import { GoogleGenAI } from "@google/genai";

let client;

const getClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  client ??= new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  return client;
};

const getEmbeddingModel = () =>
  process.env.GEMINI_EMBEDDING_MODEL ||
  "gemini-embedding-001";

export const generateEmbedding = async (
  text,
  taskType = "RETRIEVAL_DOCUMENT"
) => {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Cannot generate embedding for empty text.");
  }

  const response = await getClient().models.embedContent({
    model: getEmbeddingModel(),
    contents: text,
    config: {
      taskType,
      outputDimensionality: 768,
    },
  });

  const embedding =
    response.embeddings?.[0]?.values ||
    response.embedding?.values;

  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error("Gemini returned an invalid embedding.");
  }

  return embedding;
};
