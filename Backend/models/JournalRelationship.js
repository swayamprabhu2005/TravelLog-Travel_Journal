const mongoose = require("mongoose");

const JournalRelationshipSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  sourceJournal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Journal",
    required: true
  },
  targetJournal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Journal",
    required: true
  },
  relationshipType: {
    type: String,
    enum: ["scenery", "emotion", "activity", "general"],
    default: "general"
  },
  confidenceScore: {
    type: Number,
    min: 0,
    max: 1,
    default: 0.5
  },
  reason: {
    type: String,
    required: true
  }
}, { timestamps: true });

// Avoid duplicate relationships
JournalRelationshipSchema.index({ sourceJournal: 1, targetJournal: 1 }, { unique: true });

module.exports = mongoose.model("JournalRelationship", JournalRelationshipSchema);
