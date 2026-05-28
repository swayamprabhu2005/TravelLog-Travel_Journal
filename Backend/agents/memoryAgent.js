const AIMemoryChunk = require("../models/AIMemoryChunk");
const { getEmbedding, rerank } = require("../ai-services/nvidiaClient");

/**
 * Computes Cosine Similarity between two numeric vectors
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0.0;
  let dotProduct = 0.0;
  let normA = 0.0;
  let normB = 0.0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0.0 || normB === 0.0) return 0.0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Memory Agent: Semantic chunking and indexing of a Journal entry
 * visionResults: Array of vision analysis objects for the uploaded images
 */
async function indexJournal(journal, visionResults = []) {
  try {
    const userId = journal.userId;
    const journalId = journal._id;

    // Delete any old chunks for this journal to ensure clean ups on updates
    await AIMemoryChunk.deleteMany({ journalId });

    const chunksToCreate = [];

    // Chunk 1: Narrative Story
    if (journal.narrative && journal.narrative.trim()) {
      chunksToCreate.push({
        content: `Journal entry titled "${journal.title}" narrative: ${journal.narrative}`,
        chunkType: "text",
        metadata: { field: "narrative" }
      });
    }

    // Chunk 2: Hotel & Dining Metadata
    if (journal.restaurants && journal.restaurants.trim()) {
      chunksToCreate.push({
        content: `Trip "${journal.title}" culinary/hotel insights: ${journal.restaurants}`,
        chunkType: "metadata",
        metadata: { field: "restaurants" }
      });
    }

    // Chunk 3: Transportation Metadata
    if (journal.transportTips && journal.transportTips.trim()) {
      chunksToCreate.push({
        content: `Trip "${journal.title}" transit & transport tips: ${journal.transportTips}`,
        chunkType: "metadata",
        metadata: { field: "transport" }
      });
    }

    // Chunk 4: Vision interpretations
    visionResults.forEach((vis, idx) => {
      chunksToCreate.push({
        content: `Image from trip "${journal.title}" visual atmosphere: ${vis.description}. Scenery elements: ${vis.elements.join(", ")}. Moods: ${vis.moods.join(", ")}.`,
        chunkType: "image",
        metadata: { filename: vis.filename, imageIndex: idx }
      });
    });

    console.info(`[Memory Agent] Generated ${chunksToCreate.length} semantic memory chunks for "${journal.title}". Generating embeddings...`);

    for (const chunk of chunksToCreate) {
      // Call NV-Embed-v1 to create passage embedding
      const vector = await getEmbedding(chunk.content, false);
      
      const doc = new AIMemoryChunk({
        userId,
        journalId,
        chunkType: chunk.chunkType,
        content: chunk.content,
        embedding: vector,
        metadata: chunk.metadata
      });

      await doc.save();
    }

    console.info(`[Memory Agent] Successfully indexed all memory chunks for "${journal.title}".`);
    return { success: true, chunksCount: chunksToCreate.length };

  } catch (err) {
    console.error(`[Memory Agent] Indexing journal failed:`, err);
    throw err;
  }
}

/**
 * Memory Agent: Semantic search and RAG retrieval pipeline
 * query: string query
 * userId: user ID to scope search
 * topN: number of final passages to return
 */
async function retrieveMemories(query, userId, topN = 6) {
  try {
    console.info(`[Memory Agent] Extracting query embedding for: "${query}"...`);
    const queryVector = await getEmbedding(query, true);

    console.info(`[Memory Agent] Querying candidate memory chunks from MongoDB...`);
    // Retrieve candidate memory chunks for this user
    const candidates = await AIMemoryChunk.find({ userId }).populate("journalId");

    if (candidates.length === 0) {
      return [];
    }

    // Compute local Cosine Similarity
    console.info(`[Memory Agent] Computing semantic similarity index over ${candidates.length} chunks...`);
    const scoredCandidates = candidates.map(chunk => {
      const score = cosineSimilarity(queryVector, chunk.embedding);
      return {
        chunk,
        score
      };
    });

    // Sort by cosine similarity and take top 15 candidates for reranking
    const topCandidates = scoredCandidates
      .sort((a, b) => b.score - a.score)
      .slice(0, 15)
      .map(item => item.chunk);

    console.info(`[Memory Agent] Selected top ${topCandidates.length} chunks for reranking. Invoking nvidia/rerank-qa-mistral-4b...`);

    // Extract text passages
    const passages = topCandidates.map(c => c.content);
    
    // Call reranker API
    const rerankedList = await rerank(query, passages);

    // Reconstruct sorted objects
    const finalResults = rerankedList.slice(0, topN).map(item => {
      const originalChunk = topCandidates[item.index];
      return {
        content: originalChunk.content,
        chunkType: originalChunk.chunkType,
        journal: originalChunk.journalId,
        relevanceScore: item.score,
        metadata: originalChunk.metadata
      };
    });

    console.info(`[Memory Agent] Successfully retrieved ${finalResults.length} reranked memory chunks.`);
    return finalResults;

  } catch (err) {
    console.error("[Memory Agent] Memory retrieval failed:", err);
    return [];
  }
}

module.exports = {
  indexJournal,
  retrieveMemories
};
