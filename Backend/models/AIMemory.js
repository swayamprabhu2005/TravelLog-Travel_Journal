const mongoose = require("mongoose");

const AIMemorySchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  journalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Journal"
  },
  memoryType: {
    type: String,
    enum: ["summary", "theme", "embedding", "conversation"],
    default: "summary"
  },
  content: {
    type: String,
    required: true
  },
  vectorEmbedding: {
    type: [Number],
    default: []
  },
  metadata: {
    type: Map,
    of: String,
    default: {}
  }
}, { timestamps: true });

module.exports = mongoose.model("AIMemory", AIMemorySchema);
