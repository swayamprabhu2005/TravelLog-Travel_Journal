const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  supabaseUserId: { type: String, unique: true },
  name: String,
  email: String,

  profilePhoto: String,
  dateOfBirth: Date,
  address: String,
  favouriteLocations: [String],
  bio: String,

  createdAt: { type: Date, default: Date.now },
  updatedAt: Date
});

module.exports = mongoose.model("User", userSchema);
