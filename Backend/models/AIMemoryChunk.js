const mongoose = require("mongoose");

const AIMemoryChunkSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  journalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Journal",
    required: true,
    index: true
  },
  chunkType: {
    type: String,
    enum: ["text", "image", "metadata"],
    default: "text"
  },
  content: {
    type: String,
    required: true
  },
  embedding: {
    type: [Number], // Store high-dimensional vector embeddings for NV-Embed
    default: []
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { timestamps: true });

// Add simple MongoDB indexes
AIMemoryChunkSchema.index({ userId: 1, chunkType: 1 });

module.exports = mongoose.model("AIMemoryChunk", AIMemoryChunkSchema);
