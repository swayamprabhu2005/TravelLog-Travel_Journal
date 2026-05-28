const mongoose = require("mongoose");

const JournalSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  title: {
    type: String,
    default: ""
  },
  date: {
    type: Date,
    required: true
  },
  narrative: {
    type: String,
    default: ""
  },
  transportTips: {
    type: String,
    default: ""
  },
  restaurants: {
    type: String,
    default: ""
  },
  budgetTips: {
    type: String,
    default: ""
  },
  packingChecklist: {
    type: String,
    default: ""
  },
  safetyTips: {
    type: String,
    default: ""
  },
  customsLanguage: {
    type: String,
    default: ""
  },
  images: [
    {
      fileId: String,
      filename: String
    }
  ],
  narrativeImages: [
    {
      fileId: String,
      filename: String
    }
  ],
  hotelImages: [
    {
      fileId: String,
      filename: String
    }
  ],
  safetyImages: [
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
  },
  pathData: [
    {
      lat: Number,
      lng: Number
    }
  ],
  tags: {
    type: [String],
    default: []
  }
}, { timestamps: true });

module.exports = mongoose.model("Journal", JournalSchema);