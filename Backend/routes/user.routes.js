const express = require("express");
const User    = require("../models/User");
const router  = express.Router();

/* ─── GET profile by email ──────────────────────────────────── */
router.get("/profile", async (req, res) => {
  try {
    const email = req.query.email ? String(req.query.email) : null;
    if (!email) return res.status(400).json({ error: "email required" });

    let user = await User.findOne({ email });
    if (!user) {
      // Auto-create a blank profile on first visit
      user = await User.create({ email, bio: "Travel enthusiast 🌍" });
    }
    res.json(user);
  } catch (err) {
    console.error("GET /profile error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ─── PUT (upsert) profile by email ────────────────────────── */
router.put("/profile", async (req, res) => {
  try {
    const { email, ...rest } = req.body;
    if (!email) return res.status(400).json({ error: "email required" });

    const castedEmail = String(email);
    const user = await User.findOneAndUpdate(
      { email: castedEmail },
      { ...rest, updatedAt: new Date() },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json(user);
  } catch (err) {
    console.error("PUT /profile error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ─── POST create (registration hook) ──────────────────────── */
router.post("/create", async (req, res) => {
  try {
    const { supabaseUserId, name, email } = req.body;
    if (!email) return res.status(400).json({ error: "email required" });

    const castedEmail = String(email);
    let user = await User.findOne({ email: castedEmail });
    if (user) {
      // Already exists — update supabase ID if missing
      if (!user.supabaseUserId) {
        user.supabaseUserId = supabaseUserId;
        if (name) user.name = name;
        await user.save();
      }
      return res.json(user);
    }
    user = await User.create({
      supabaseUserId,
      name: name || "",
      email: castedEmail,
      bio: "Travel enthusiast 🌍"
    });
    res.json(user);
  } catch (err) {
    console.error("POST /create error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ─── PUT update by MongoDB _id ─────────────────────────────── */
router.put("/update/:id", async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("PUT /update error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ─── POST toggle favorite ────────────────────────── */
router.post("/favorites/toggle", async (req, res) => {
  try {
    const { email, journalId } = req.body;
    if (!email || !journalId) {
      return res.status(400).json({ error: "email and journalId required" });
    }

    const castedEmail = String(email);
    let user = await User.findOne({ email: castedEmail });
    if (!user) {
      user = await User.create({ email: castedEmail, bio: "Travel enthusiast 🌍" });
    }

    const idx = user.favorites.indexOf(journalId);
    let isFavorite = false;
    if (idx > -1) {
      user.favorites.splice(idx, 1);
    } else {
      user.favorites.push(journalId);
      isFavorite = true;
    }

    await user.save();
    res.json({ favorites: user.favorites, isFavorite });
  } catch (err) {
    console.error("POST /favorites/toggle error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ─── GET favorites ───────────────────────────────── */
router.get("/favorites", async (req, res) => {
  try {
    const email = req.query.email ? String(req.query.email) : null;
    if (!email) return res.status(400).json({ error: "email required" });

    const user = await User.findOne({ email });
    if (!user) return res.json([]);

    const Journal = require("../models/Journal");
    const journals = await Journal.find({ _id: { $in: user.favorites } }).sort({ createdAt: -1 });
    res.json(journals);
  } catch (err) {
    console.error("GET /favorites error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
