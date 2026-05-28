const mongoose = require("mongoose");

const GeneratedInsightSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true,
    unique: true
  },
  travelPersonality: {
    type: String,
    default: "Eager Adventurer"
  },
  personalityTraits: {
    type: [String],
    default: []
  },
  hiddenMemories: [
    {
      journalId: { type: mongoose.Schema.Types.ObjectId, ref: "Journal" },
      title: String,
      snippet: String,
      reason: String
    }
  ],
  lifeChapters: [
    {
      chapterName: String,
      startDate: Date,
      endDate: Date,
      summary: String,
      journalCount: Number
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model("GeneratedInsight", GeneratedInsightSchema);
