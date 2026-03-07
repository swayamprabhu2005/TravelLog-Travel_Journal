import mongoose from "mongoose";

const JournalSchema = new mongoose.Schema({

  userId: {
    type: String,
    required: true
  },

  email: {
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

  images: [
    {
      fileId: String,
      filename: String
    }
  ],

  location: {
    coordinates: {
      lat: Number,
      lng: Number
    }
  }

}, { timestamps: true });

export default mongoose.model("Journal", JournalSchema);