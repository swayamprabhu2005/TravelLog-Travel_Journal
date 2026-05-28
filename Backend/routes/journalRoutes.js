const express = require("express");
const Journal = require("../models/Journal");
const verifySupabaseUser = require("../middleware/verifySupabase");
const upload = require("../middleware/gridfsStorage");
const { indexNewJournalMemory } = require("../orchestration/orchestrator");

const router = express.Router();

/* CREATE JOURNAL */
router.post(
  "/",
  verifySupabaseUser,
  upload.fields([
    { name: "images", maxCount: 10 },
    { name: "narrativeImages", maxCount: 10 },
    { name: "hotelImages", maxCount: 10 },
    { name: "safetyImages", maxCount: 10 }
  ]),
  async (req, res) => {
    try {
      const mapFiles = (filesArray) => {
        if (!filesArray) return [];
        return filesArray.map(file => ({
          fileId: file.filename, // disk storage uses filename as unique ID
          filename: file.filename
        }));
      };

      const images = mapFiles(req.files["images"]);
      const narrativeImages = mapFiles(req.files["narrativeImages"]);
      const hotelImages = mapFiles(req.files["hotelImages"]);
      const safetyImages = mapFiles(req.files["safetyImages"]);

      // Parse multi-waypoint pathData
      let pathData = [];
      if (req.body.pathData) {
        try {
          pathData = JSON.parse(req.body.pathData);
        } catch (e) {
          console.error("Failed to parse pathData:", e);
        }
      }

      // Parse tags
      let tags = [];
      if (req.body.tags) {
        tags = req.body.tags
          .split(",")
          .map(t => t.trim().toLowerCase())
          .filter(Boolean);
      }

      const journal = new Journal({
        userId: req.user.id,
        email: req.user.email,
        title: req.body.title || "Untitled Journey",
        date: req.body.date ? new Date(req.body.date) : new Date(),
        narrative: req.body.narrative || "",
        transportTips: req.body.transport || "",
        restaurants: req.body.restaurants || "",
        budgetTips: req.body.budget || "",
        packingChecklist: req.body.packing || "",
        safetyTips: req.body.safety || "",
        customsLanguage: req.body.customs || "",
        images,
        narrativeImages,
        hotelImages,
        safetyImages,
        location: {
          coordinates: {
            lat: Number(req.body.lat) || 0,
            lng: Number(req.body.lng) || 0
          }
        },
        pathData,
        tags
      });

      await journal.save();

      // Trigger multi-agent visual and text semantic memory indexing asynchronously in the background
      indexNewJournalMemory(journal).catch(visErr => {
        console.error("[Auto-Index] Background AI indexing encountered an error:", visErr.message);
      });

      res.status(201).json(journal);
    } catch (err) {
      console.error("POST /journals error:", err);
      res.status(500).json({ error: err.message });
    }
  }
);

/* GET USER JOURNALS with rich search and filtering */
router.get("/", verifySupabaseUser, async (req, res) => {
  try {
    const query = { email: req.user.email };

    // Search filter
    if (req.query.search) {
      const searchRegex = new RegExp(String(req.query.search), "i");
      query.$or = [
        { title: searchRegex },
        { narrative: searchRegex },
        { restaurants: searchRegex },
        { transportTips: searchRegex },
        { safetyTips: searchRegex },
        { budgetTips: searchRegex },
        { tags: searchRegex }
      ];
    }

    // Tag filter
    if (req.query.tag) {
      query.tags = String(req.query.tag).toLowerCase();
    }

    // Favorites Only filter
    if (req.query.favoritesOnly === "true") {
      const User = require("../models/User");
      const userProfile = await User.findOne({ email: req.user.email });
      if (userProfile && userProfile.favorites && userProfile.favorites.length > 0) {
        query._id = { $in: userProfile.favorites };
      } else {
        return res.json([]); // Return empty if filtering favorites and user has none
      }
    }

    const journals = await Journal.find(query).sort({ date: -1, createdAt: -1 });
    res.json(journals);
  } catch (err) {
    console.error("GET /journals error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;