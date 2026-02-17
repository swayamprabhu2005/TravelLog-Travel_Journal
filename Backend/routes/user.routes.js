const express = require("express");
const User = require("../models/User");
const router = express.Router();

/* CREATE DEFAULT PROFILE AFTER REGISTRATION */
router.post("/create", async (req, res) => {
  const { supabaseUserId, name, email } = req.body;

  const user = await User.create({
    supabaseUserId,
    name,
    email,
    bio: "Travel enthusiast 🌍"
  });

  res.json(user);
});

/* UPDATE PROFILE */
router.put("/update/:id", async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { ...req.body, updatedAt: new Date() },
    { new: true }
  );

  res.json(user);
});

module.exports = router;
