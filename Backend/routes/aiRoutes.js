const express = require("express");
const aiController = require("../controllers/aiController");
const verifySupabaseUser = require("../middleware/verifySupabase");

const router = express.Router();

// Prepare clean extensible architecture for future AI-agent modules
// Guarded with verifySupabaseUser to ensure user is logged in
router.post("/generate-story", verifySupabaseUser, aiController.generateStory);
router.post("/analyze-memory", verifySupabaseUser, aiController.analyzeMemory);
router.post("/understand-images", verifySupabaseUser, aiController.understandImages);
router.post("/chat-assistant", verifySupabaseUser, aiController.chatAssistant);

module.exports = router;
