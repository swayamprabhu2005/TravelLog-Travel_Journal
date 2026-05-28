const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  supabaseUserId: { type: String, unique: true, sparse: true },
  email:          { type: String, required: true, unique: true },
  name:           { type: String, default: "" },

  // ── Extended Profile Fields ──────────────────────────────────────
  bio:            { type: String, default: "Travel enthusiast 🌍" },
  location:       { type: String, default: "" },
  image:          { type: String, default: "" },   // base64 or URL

  interests:      { type: [String], default: [] }, // ["Hiking","Beaches",…]

  social_links: {
    instagram:    { type: String, default: "" },
    twitter:      { type: String, default: "" },
    website:      { type: String, default: "" }
  },

  // ── Legacy / Extra fields ────────────────────────────────────────
  profilePhoto:         String,
  dateOfBirth:          Date,
  address:              String,
  favouriteLocations:   [String],

  favorites:            { type: [String], default: [] },

  createdAt:  { type: Date, default: Date.now },
  updatedAt:  { type: Date }
});

module.exports = mongoose.model("User", userSchema);
