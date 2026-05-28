const express = require("express");
const verifySupabaseUser = require("../middleware/verifySupabase");
const { reconstructMemoryPipeline } = require("../orchestration/orchestrator");
const AIStoryOutput = require("../models/AIStoryOutput");
const GeneratedInsight = require("../models/GeneratedInsight");
const JournalRelationship = require("../models/JournalRelationship");

const router = express.Router();

/* ─── POST TRIGGER MEMORY RECONSTRUCTION ─────────────────── */
router.post("/reconstruct", verifySupabaseUser, async (req, res) => {
  try {
    const { storyMode } = req.body;
    const userId = req.user.id;
    const email = req.user.email;

    const result = await reconstructMemoryPipeline(userId, email, storyMode || "Cinematic");
    res.json(result);
  } catch (err) {
    console.error("POST /ai/reconstruct error:", err);
    res.status(500).json({ error: err.message || "Failed to reconstruct travel memories." });
  }
});

/* ─── GET LATEST RECONSTRUCTED STORY ──────────────────────── */
router.get("/reconstruction/latest", verifySupabaseUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const story = await AIStoryOutput.findOne({ userId })
      .sort({ createdAt: -1 })
      .populate("relatedJournals");
      
    if (!story) {
      return res.status(404).json({ error: "No reconstructed memory logs found yet. Press 'Generate' to start!" });
    }
    res.json(story);
  } catch (err) {
    console.error("GET /ai/reconstruction/latest error:", err);
    res.status(500).json({ error: "Failed to fetch reconstructed story logs." });
  }
});

/* ─── GET TRAVEL PERSONALITY & LIFE CHAPTERS ──────────────── */
router.get("/insights", verifySupabaseUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const insights = await GeneratedInsight.findOne({ userId }).populate("hiddenMemories.journalId");
    
    if (!insights) {
      // Return beautiful default indices if not index-orchestrated yet
      return res.json({
        travelPersonality: "Aspiring Explorer",
        personalityTraits: ["Curious", "Observant"],
        hiddenMemories: [],
        lifeChapters: []
      });
    }
    res.json(insights);
  } catch (err) {
    console.error("GET /ai/insights error:", err);
    res.status(500).json({ error: "Failed to fetch AI insights." });
  }
});

/* ─── GET CROSS-JOURNAL SEMANTIC CONNECTIONS ────────────── */
router.get("/relationships", verifySupabaseUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const links = await JournalRelationship.find({ userId })
      .populate("sourceJournal")
      .populate("targetJournal")
      .sort({ confidenceScore: -1 });
      
    res.json(links);
  } catch (err) {
    console.error("GET /ai/relationships error:", err);
    res.status(500).json({ error: "Failed to fetch semantic links." });
  }
});

module.exports = router;
