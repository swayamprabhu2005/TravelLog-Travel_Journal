const express = require("express");
const Journal = require("../models/Journal");
const verifySupabaseUser = require("../middleware/verifySupabase");

const router = express.Router();

/* CREATE JOURNAL */
router.post("/", verifySupabaseUser, async (req, res) => {
  try {
    const journal = new Journal({
      userId: req.user.id,
      ...req.body
    });

    await journal.save();
    res.status(201).json(journal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* GET USER JOURNALS */
router.get("/", verifySupabaseUser, async (req, res) => {
  try {
    const journals = await Journal.find({ userId: req.user.id })
      .sort({ createdAt: -1 });

    res.json(journals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
