import mongoose from "mongoose";

const JournalSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true
  },

  title: String,
  date: Date,

  narrative: String,

  transportTips: String,
  restaurants: String,
  budgetTips: String,
  packingChecklist: String,
  safetyTips: String,
  customsLanguage: String,

  media: [String], // image URLs (for now)

}, { timestamps: true });

export default mongoose.model("Journal", JournalSchema);
