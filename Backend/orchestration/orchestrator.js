const Journal = require("../models/Journal");
const AIStoryOutput = require("../models/AIStoryOutput");
const JournalRelationship = require("../models/JournalRelationship");
const GeneratedInsight = require("../models/GeneratedInsight");
const AIMemoryChunk = require("../models/AIMemoryChunk");

// Import Cooperative Agents
const { analyzeImage } = require("../agents/visionAgent");
const { indexJournal, retrieveMemories } = require("../agents/memoryAgent");
const { reconstructTimeline } = require("../agents/timelineAgent");
const { analyzeEmotionalJourney } = require("../agents/emotionAgent");
const { generateTravelStory } = require("../agents/narrativeAgent");

/**
 * Helper to compute cosine similarity locally for relationships
 */
function computeSimilarity(vecA, vecB) {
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
 * Orchestrates the full AI Travel Memory Reconstruction Pipeline
 * @param {string} userId - Auth user ID
 * @param {string} email - Auth user email
 * @param {string} storyMode - Cinematic, Reflective Memoir, etc.
 */
async function reconstructMemoryPipeline(userId, email, storyMode = "Cinematic") {
  try {
    console.info(`[Orchestration] Initiating memory reconstruction pipeline for user ${email}...`);

    // 1. Fetch all user journals
    const journals = await Journal.find({ email }).sort({ date: 1 });
    if (journals.length === 0) {
      throw new Error("No journal records found. Please write a few travel entries first.");
    }

    // 2. Perform RAG Memory Retrieval
    // Use the latest journal title/narrative as a seed query to find emotionally connected memories!
    const seedQuery = journals[journals.length - 1].narrative || journals[journals.length - 1].title;
    console.info(`[Orchestration] Querying semantic memory vault with seed: "${seedQuery.slice(0, 50)}..."`);
    const retrievedMemories = await retrieveMemories(seedQuery, userId, 6);

    // 3. Timeline Reconstruction (Timeline Agent)
    console.info(`[Orchestration] Reconstructing chronological travel timelines and waypoint phases...`);
    const timelineData = await reconstructTimeline(journals);

    // 4. Emotional Tone & Travel Personality (Emotion & Theme Agent)
    console.info(`[Orchestration] Analysing emotional contours and mapping thematic insights...`);
    const emotionalJourney = await analyzeEmotionalJourney(journals);

    // 5. Cinematic Narrative Generation (Narrative Agent)
    console.info(`[Orchestration] Weaving comprehensive travel memoir story using Mistral-Nemotron in "${storyMode}" mode...`);
    const generatedStory = await generateTravelStory(
      journals,
      timelineData.timelineData,
      emotionalJourney,
      retrievedMemories,
      storyMode
    );

    // 6. Cross-Journal Memory Linking (Autonomously connect journals across trips/years)
    console.info(`[Orchestration] Performing cross-journal similarity scans...`);
    await buildCrossJournalRelationships(userId, journals);

    // 7. Store / Upsert the Generated Story Output
    const storyOutput = new AIStoryOutput({
      userId,
      title: `Memory Reconstruction: ${journals[0].title} ➔ ${journals[journals.length - 1].title}`,
      storyMode,
      content: generatedStory,
      timelineData: timelineData.timelineData,
      emotionalTimeline: emotionalJourney.emotionalTimeline,
      relatedJournals: journals.map(j => j._id)
    });
    await storyOutput.save();

    // 8. Store / Upsert User Insights (Personality, Chapters, Hidden Memories)
    await GeneratedInsight.findOneAndUpdate(
      { userId },
      {
        travelPersonality: emotionalJourney.travelPersonality,
        personalityTraits: emotionalJourney.personalityTraits,
        hiddenMemories: emotionalJourney.hiddenMemories,
        lifeChapters: timelineData.lifeChapters
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    console.info(`[Orchestration] Memory Reconstruction Pipeline successfully executed for user ${email}.`);
    
    return {
      success: true,
      storyId: storyOutput._id,
      story: generatedStory,
      travelPersonality: emotionalJourney.travelPersonality,
      personalityTraits: emotionalJourney.personalityTraits,
      hiddenMemories: emotionalJourney.hiddenMemories,
      lifeChapters: timelineData.lifeChapters,
      emotionalTimeline: emotionalJourney.emotionalTimeline,
      timelineData: timelineData.timelineData
    };

  } catch (err) {
    console.error("[Orchestration] Multi-agent memory pipeline crashed:", err.message);
    throw err;
  }
}

/**
 * Computes similarity between all user journals and saves links if similarity exceeds threshold
 */
async function buildCrossJournalRelationships(userId, journals) {
  try {
    if (journals.length < 2) return;

    // Fetch narrative chunks to find embeddings
    const chunks = await AIMemoryChunk.find({ userId, chunkType: "text", "metadata.field": "narrative" });
    if (chunks.length < 2) return;

    for (let i = 0; i < chunks.length; i++) {
      for (let j = i + 1; j < chunks.length; j++) {
        const chunkA = chunks[i];
        const chunkB = chunks[j];

        if (String(chunkA.journalId) === String(chunkB.journalId)) continue;

        const similarity = computeSimilarity(chunkA.embedding, chunkB.embedding);
        
        // Threshold: 0.62 similarity for dynamic memory linking
        if (similarity > 0.62) {
          const journalA = journals.find(x => String(x._id) === String(chunkA.journalId));
          const journalB = journals.find(x => String(x._id) === String(chunkB.journalId));

          if (!journalA || !journalB) continue;

          // Determine relationship type dynamically
          let relationshipType = "general";
          let reason = `Journals "${journalA.title}" and "${journalB.title}" share deep thematic and semantic similarities in their narrative styles.`;

          const textA = journalA.narrative.toLowerCase();
          const textB = journalB.narrative.toLowerCase();

          if ((journalA.tags || []).some(t => (journalB.tags || []).includes(t))) {
            relationshipType = "activity";
            reason = `Both trips share matching category tags (#${(journalA.tags || []).filter(t => (journalB.tags || []).includes(t))[0]}) and involve similar explore dynamics.`;
          } else if (
            (textA.includes("rain") && textB.includes("rain")) ||
            (textA.includes("quiet") && textB.includes("quiet")) ||
            (textA.includes("morning") && textB.includes("morning"))
          ) {
            relationshipType = "emotion";
            reason = `Linked by emotional tone: both logs capture atmospheric, introspective, quiet segments.`;
          }

          // Save link uniquely
          await JournalRelationship.findOneAndUpdate(
            {
              $or: [
                { sourceJournal: chunkA.journalId, targetJournal: chunkB.journalId },
                { sourceJournal: chunkB.journalId, targetJournal: chunkA.journalId }
              ]
            },
            {
              userId,
              sourceJournal: chunkA.journalId,
              targetJournal: chunkB.journalId,
              relationshipType,
              confidenceScore: parseFloat(similarity.toFixed(2)),
              reason
            },
            { upsert: true, new: true }
          );
        }
      }
    }
  } catch (err) {
    console.warn("[Orchestration] Relationship indexing encountered a warning:", err.message);
  }
}

/**
 * Hook to index a new journal (runs visual analysis on photos and creates memory embeddings)
 */
async function indexNewJournalMemory(journal) {
  try {
    const visionResults = [];
    
    // Gather all uploaded image names across fields
    const allImages = [
      ...(journal.images || []),
      ...(journal.narrativeImages || []),
      ...(journal.hotelImages || []),
      ...(journal.safetyImages || [])
    ];

    console.info(`[Orchestration Hook] Auto-indexing memory for "${journal.title}"...`);

    // Run Vision Agent sequentially on images
    for (const img of allImages) {
      try {
        const analysis = await analyzeImage(img.filename);
        visionResults.push(analysis);
      } catch (visErr) {
        console.error(`[Orchestration Hook] Visual analysis failed for ${img.filename}:`, visErr.message);
      }
    }

    // Embed and index memories (Memory Agent)
    await indexJournal(journal, visionResults);
    
    console.info(`[Orchestration Hook] Indexing completed for "${journal.title}".`);

  } catch (err) {
    console.error("[Orchestration Hook] Memory auto-indexing crash:", err.message);
  }
}

module.exports = {
  reconstructMemoryPipeline,
  indexNewJournalMemory
};
