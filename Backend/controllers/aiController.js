const Journal = require("../models/Journal");
const AIMemory = require("../models/AIMemory");

// 1. Generate Story from travel logs and coordinates
exports.generateStory = async (req, res) => {
  try {
    const { title, date, waypoints, transport, restaurants, bulletPoints } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: "title is required" });
    }

    // Process and format input for LLM prompt payload
    const formattedDate = date ? new Date(date).toLocaleDateString("en-US", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "Recently";
    const mappedWaypoints = waypoints && waypoints.length > 0 
      ? waypoints.map((w, idx) => `Stop ${idx + 1}: [Lat ${Number(w.lat).toFixed(4)}, Lng ${Number(w.lng).toFixed(4)}]`).join(" ➔ ")
      : "No coordinates supplied";

    // Simulate high-quality narrative synthesis (placeholder for Gemini / LLM APIs)
    const mockNarrative = `### 🌟 Chronological Journey Log: ${title} (${formattedDate})\n\n` + 
      `Our journey kicked off in high spirits, charting a course along the coordinates: **${mappedWaypoints}**.\n\n` +
      `Traveling by **${transport || "local transit"}**, the landscape swept by in beautiful brushstrokes of color. ` +
      `A pivotal highlight was eating at **${restaurants || "rustic local eateries"}**, which provided a true gastronomic taste of the culture.\n\n` +
      `**Reflections & Milestones:**\n` +
      `${bulletPoints ? bulletPoints.split("\n").map(line => `• ${line.trim()}`).join("\n") : "• Immersed deeply in local sights and ambient sounds.\n• Forged unforgettable paths and collected physical and digital memory pins."}\n\n` +
      `*This travel narrative was auto-synthesized by TravelLog AI assistant. Ready to publish to your feed!*`;

    res.json({
      success: true,
      narrative: mockNarrative,
      modelUsed: "gemini-1.5-pro",
      promptTokensEstimated: 450,
      completionTokensEstimated: 290
    });
  } catch (err) {
    console.error("AI generateStory error:", err);
    res.status(500).json({ error: "AI Engine synthesis failed" });
  }
};

// 2. Deep Memory & Sentiment Analysis (aggregates logs)
exports.analyzeMemory = async (req, res) => {
  try {
    const email = req.body.email ? String(req.body.email) : null;
    if (!email) {
      return res.status(400).json({ error: "user email required for memory aggregation" });
    }

    // Fetch user journals to simulate a RAG retrieval step
    const userJournals = await Journal.find({ email }).sort({ date: -1 });

    if (userJournals.length === 0) {
      return res.json({
        success: true,
        summary: "No journal history found. Write a few travel entries to boot the AI memory analysis engine!",
        tagsSuggested: []
      });
    }

    const titlesList = userJournals.map(j => `"${j.title}"`).join(", ");
    
    // Simulate cognitive extraction of recurring themes and semantic patterns
    const mockCognitiveSummary = `### 🧠 Cognitive Memory Portrait for ${email}\n\n` +
      `Based on an aggregation of **${userJournals.length}** journal entries (including ${titlesList}), our memory engine has analyzed your travel tendencies:\n\n` +
      `*   **Core Persona**: You are an **Experiential Explorer** who prioritizes cultural immersion, culinary discoveries, and path tracking over simple landmarks.\n` +
      `*   **Frequent Elements**: Frequent mentions of local cuisines, transport routes, and safety consciousness. You value organized preparation and structural insights.\n` +
      `*   **Sentiment Trend**: Overall travel sentiment is **highly positive (88% optimism index)**. Narrative descriptions display high thermal emotional tone when exploring remote landscapes.\n\n` +
      `**Suggested Travel Destinations Next:** Himachal valleys, coastal paths in southern Europe, or bustling alleys in Kyoto.`;

    // Suggest tags
    const flatTags = userJournals.reduce((acc, curr) => acc.concat(curr.tags || []), []);
    const uniqueSuggested = [...new Set([...flatTags, "wanderlust", "culinary-tours", "slow-travel"])];

    res.json({
      success: true,
      cognitiveSummary: mockCognitiveSummary,
      frequentLocationsCount: userJournals.length,
      sentimentScore: 0.88,
      tagsSuggested: uniqueSuggested.slice(0, 8)
    });
  } catch (err) {
    console.error("AI analyzeMemory error:", err);
    res.status(500).json({ error: "AI Cognitive analyzer encountered an issue" });
  }
};

// 3. Image Understanding & Metadata Extraction
exports.understandImages = async (req, res) => {
  try {
    const { filename } = req.body;
    if (!filename) {
      return res.status(400).json({ error: "image filename is required" });
    }

    // Simulate multi-modal visual analysis (placeholder for Gemini 1.5 Flash Vision)
    res.json({
      success: true,
      description: "A breathtaking high-altitude mountain valley captured during golden hour. Dense pine forest lining the river banks with snow-capped alpine peaks reflecting soft yellow ambient rays in the background.",
      detectedObjects: ["mountains", "river", "conifers", "snow", "clouds"],
      locationInferred: {
        probableCountry: "India",
        probableRegion: "Himachal Pradesh / Kashmir",
        confidence: 0.82
      },
      colorPalette: ["#ebd3a2", "#48533c", "#cbd5e1"],
      exifExtracted: {
        camera: "Smartphone Dual Lens Wide",
        exposure: "1/240s at f/1.8",
        iso: 100
      }
    });
  } catch (err) {
    console.error("AI understandImages error:", err);
    res.status(500).json({ error: "AI Vision engine error" });
  }
};

// 4. Interactive RAG Chat Assistant
exports.chatAssistant = async (req, res) => {
  try {
    const { message, email, chatHistory } = req.body;
    if (!message || !email) {
      return res.status(400).json({ error: "message and email are required" });
    }

    // Simulating the Vector / RAG fetch step
    const userJournals = await Journal.find({ email: String(email) });
    const contextSnippet = userJournals.map(j => `Trip: ${j.title} on ${j.date?.toDateString()}. Narrative snippet: ${j.narrative?.slice(0, 100)}...`).join(" | ");

    // Simulate conversational RAG response answering questions about their own past travels
    let mockResponse = "";
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes("goa") || lowerMessage.includes("beach")) {
      mockResponse = `Based on your journal entry "Trip to Goa", you enjoyed sunsets, sandy beaches, and seafood. You visited around ${userJournals.length > 0 ? "your recorded dates" : "recent seasons"}. Would you like suggestions for similar coastal destinations?`;
    } else if (lowerMessage.includes("recommend") || lowerMessage.includes("where next")) {
      mockResponse = `Looking through your travel archive, you have an affinity for mountains and culture. I highly recommend checking out Dharamshala or Shimla if you haven't written about them, as they align with your interest tags!`;
    } else {
      mockResponse = `Hi there! I am your TravelLog AI assistant. I've analyzed your travel archive containing ${userJournals.length} journals. 

You can ask me questions about your past trips, like:
• "What transport did I use on my backpacking trip?"
• "Which restaurant did I like in Goa?"
• "Suggest my next mountain destination!"

How can I help you plan your next memory-plotted adventure today?`;
    }

    res.json({
      success: true,
      answer: mockResponse,
      ragContextPulled: contextSnippet ? contextSnippet.slice(0, 200) : "No user logs in database",
      chatHistoryLength: chatHistory ? chatHistory.length + 1 : 1
    });
  } catch (err) {
    console.error("AI chatAssistant error:", err);
    res.status(500).json({ error: "AI Chat Engine is currently unavailable" });
  }
};
