const mongoose = require("mongoose");

const AIStoryOutputSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    default: "My reconstructed travel memory story"
  },
  storyMode: {
    type: String,
    enum: ["Cinematic", "Reflective Memoir", "Documentary", "Adventure Timeline", "Letter To Future Self"],
    default: "Cinematic"
  },
  content: {
    type: String,
    required: true
  },
  timelineData: [
    {
      date: Date,
      locationName: String,
      coordinates: {
        lat: Number,
        lng: Number
      },
      phase: String, // e.g. Arrival, Adventure Stop, Introspective Break
      summary: String
    }
  ],
  emotionalTimeline: [
    {
      date: Date,
      locationName: String,
      emotion: String, // Excitement, Curiosity, Reflection, Nostalgia, Solitude
      score: Number // 0 to 1 intensity
    }
  ],
  relatedJournals: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Journal"
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model("AIStoryOutput", AIStoryOutputSchema);
