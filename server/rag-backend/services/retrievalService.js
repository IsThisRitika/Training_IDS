
import KnowledgeChunk from "../models/KnowledgeChunk.js";
import { generateEmbedding } from "./embeddingService.js";

const cosineSimilarity = (vectorA, vectorB) => {
  if (
    !Array.isArray(vectorA) ||
    !Array.isArray(vectorB) ||
    vectorA.length !== vectorB.length ||
    vectorA.length === 0
  ) {
    return 0;
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];

    magnitudeA += vectorA[i] ** 2;
    magnitudeB += vectorB[i] ** 2;
  }

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return (
    dotProduct /
    (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB))
  );
};

export const retrieveRelevantChunks = async (
  query,
  limit = 5
) => {
  const totalChunks = await KnowledgeChunk.countDocuments();

  if (totalChunks === 0) {
    return [];
  }

  const queryEmbedding = await generateEmbedding(
    query,
    "RETRIEVAL_QUERY"
  );

  // Initial implementation: load a bounded corpus and
  // perform cosine similarity in the application.
  const storedChunks = await KnowledgeChunk.find({})
    .select("documentId chunkIndex content embedding")
    .limit(5000)
    .lean();

  const rankedChunks = storedChunks
    .map((chunk) => ({
      ...chunk,
      score: cosineSimilarity(
        queryEmbedding,
        chunk.embedding
      ),
    }))
    .filter((chunk) => chunk.score >= 0.30)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (rankedChunks.length === 0) {
    return [];
  }

  return rankedChunks.map((chunk) => ({
    content: chunk.content,
    score: Number(chunk.score.toFixed(4)),
    chunkIndex: chunk.chunkIndex,
    documentId: String(chunk.documentId),
  }));
};
