const { chatNemotron } = require("../ai-services/nvidiaClient");

/**
 * Emotion & Theme Agent: Extracts travel personality, maps emotional waveforms, and detects overlooked quiet moments.
 */
async function analyzeEmotionalJourney(journals, visionChunks = []) {
  if (!journals || journals.length === 0) {
    return {
      travelPersonality: "Intrepid Explorer",
      personalityTraits: ["Curiosity", "Adaptability"],
      emotionalTimeline: [],
      hiddenMemories: [],
      thematicInsights: []
    };
  }

  // 1. Group narratives and photos for context
  const fullContext = journals.map(j => {
    return `Journal: "${j.title}" (${new Date(j.date).toLocaleDateString()})
Narrative snippet: "${j.narrative ? j.narrative.slice(0, 300) : "none"}"
Tags: ${j.tags ? j.tags.join(", ") : "none"}
Customs/culture note: "${j.customsLanguage || ""}"
Restaurants/hotel notes: "${j.restaurants || ""}"`;
  }).join("\n---\n");

  const prompt = `You are the Emotion & Theme Agent of an AI Travel Memory Reconstruction System.
Below are the travel logs and metadata logged by a traveler:
${fullContext}

Please analyze this text deeply and compile:
1. An overall **Travel Personality** (e.g. Explorer, Reflective Solitude Seeker, Culinary Wanderer, Adventure Enthusiast, Cultural Immersionist).
2. 3 to 4 distinct **Personality Traits**.
3. **Thematic Insights**: 3 key recurring conceptual themes observed across their travels (e.g., high-altitude solitude, a love for local interactions, rain-soaked explorations).
4. **Emotional Journey Timeline**: Map each journal entry to one of these emotions: Excitement, Curiosity, Reflection, Nostalgia, Solitude, with an intensity score between 0.0 and 1.0.
5. **Hidden Memories**: Identify 1 or 2 specific, overlooked, quiet, or low-energy moments (like a train ride, drinking coffee during rain, a blurry candid photo, peaceful walking in a silent valley) that represent deep introspective memory.

Output your findings strictly as a JSON object, in this exact format:
{
  "travelPersonality": "Personality title",
  "personalityTraits": ["Trait 1", "Trait 2"],
  "thematicInsights": ["Insight 1", "Insight 2"],
  "emotionalTimeline": [
    {
      "journalId": "id_of_journal_here",
      "title": "Title of journal",
      "date": "YYYY-MM-DD",
      "emotion": "EmotionName",
      "score": 0.85
    }
  ],
  "hiddenMemories": [
    {
      "journalId": "id_of_journal_here",
      "title": "Journal Title",
      "snippet": "Vivid snippet describing the quiet moment",
      "reason": "Why this represents an overlooked beautiful travel memory"
    }
  ]
}
Do not write any conversational text or markdown codeblocks outside the JSON object.`;

  try {
    console.info(`[Emotion Agent] Analyzing sentiment and personality dynamics using mistral-nemotron...`);
    const rawResponse = await chatNemotron([
      { role: "system", content: "You are an expert psychological travel and theme analyzer that outputs strictly valid JSON." },
      { role: "user", content: prompt }
    ], 1500, 0.4);

    const match = rawResponse.match(/\{[\s\S]*?\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      // map ID values
      parsed.emotionalTimeline = (parsed.emotionalTimeline || []).map((item, idx) => {
        const matchingJournal = journals.find(j => String(j.title).toLowerCase() === String(item.title).toLowerCase()) || journals[idx % journals.length];
        return {
          date: item.date ? new Date(item.date) : matchingJournal.date,
          locationName: matchingJournal.title,
          emotion: item.emotion || "Reflection",
          score: item.score || 0.75
        };
      });

      parsed.hiddenMemories = (parsed.hiddenMemories || []).map((item, idx) => {
        const matchingJournal = journals.find(j => String(j.title).toLowerCase() === String(item.title).toLowerCase()) || journals[idx % journals.length];
        return {
          journalId: matchingJournal._id,
          title: item.title || matchingJournal.title,
          snippet: item.snippet || "A quiet instant watching local patterns sweep by.",
          reason: item.reason || "Captures the quiet solitude of travel."
        };
      });

      return parsed;
    }
    throw new Error("Empty or invalid JSON match from Nemotron");

  } catch (err) {
    console.warn("[Emotion Agent] Fallback heuristic triggered for emotional theme analysis.", err.message);

    // Heuristic Fallback Analysis
    const personalityOptions = [
      "Reflective Solitude Explorer",
      "Intrepid Cultural Immersionist",
      "Scenic Adventure Seeker",
      "Gastronomic Foodie Explorer"
    ];
    
    // Simple tag matches
    let adventureCount = 0;
    let foodCount = 0;
    let solitudeCount = 0;

    journals.forEach(j => {
      const text = `${j.title} ${j.narrative} ${(j.tags || []).join(" ")}`.toLowerCase();
      if (text.includes("hike") || text.includes("climb") || text.includes("adventure") || text.includes("trek")) adventureCount++;
      if (text.includes("food") || text.includes("restaurant") || text.includes("eat") || text.includes("dinner")) foodCount++;
      if (text.includes("quiet") || text.includes("alone") || text.includes("solitude") || text.includes("rain") || text.includes("silent")) solitudeCount++;
    });

    let personality = personalityOptions[0];
    if (adventureCount > foodCount && adventureCount > solitudeCount) personality = personalityOptions[2];
    else if (foodCount > adventureCount && foodCount > solitudeCount) personality = personalityOptions[3];
    else if (solitudeCount > adventureCount) personality = personalityOptions[0];
    else personality = personalityOptions[1];

    // Compute emotional timeline with simple mapping
    const emotionalTimeline = journals.map((j, idx) => {
      const emotions = ["Excitement", "Curiosity", "Reflection", "Nostalgia", "Solitude"];
      const emotion = emotions[idx % emotions.length];
      return {
        date: j.date,
        locationName: j.title,
        emotion,
        score: parseFloat((0.6 + Math.random() * 0.4).toFixed(2))
      };
    });

    // Detect overlooked hidden memories via keyword search
    const hiddenMemories = [];
    journals.forEach(j => {
      const text = `${j.narrative} ${j.restaurants} ${j.transportTips}`.toLowerCase();
      const sentenceRegex = /[^.!?]*?(quiet|rain|morning|coffee|silent|night|train|window|sitting)[^.!?]*?[.!?]/gi;
      const match = sentenceRegex.exec(text);
      if (match && hiddenMemories.length < 2) {
        hiddenMemories.push({
          journalId: j._id,
          title: j.title,
          snippet: match[0].trim(),
          reason: "An overlooked atmospheric detail indicating moments of quiet observation and deep presence during the journey."
        });
      }
    });

    // Fallback if no matching keyword sentence is found
    if (hiddenMemories.length === 0 && journals.length > 0) {
      hiddenMemories.push({
        journalId: journals[0]._id,
        title: journals[0].title,
        snippet: "Sitting silently by a local transit window watching the sweeping countryside visual layers merge.",
        reason: "A quiet visual transition capturing the immersive solo reflective tempo of backpacking."
      });
    }

    return {
      travelPersonality: personality,
      personalityTraits: ["Observant", "Introspective", "Immersive"],
      thematicInsights: [
        "A strong affinity for atmospheric local transit segments.",
        "Deep emotional resonance when exploring solitary natural vistas.",
        "A prioritized appetite for local food stops and cultural culinary reviews."
      ],
      emotionalTimeline,
      hiddenMemories
    };
  }
}

module.exports = {
  analyzeEmotionalJourney
};
