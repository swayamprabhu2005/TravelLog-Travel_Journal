const { chatNemotron } = require("../ai-services/nvidiaClient");

/**
 * Narrative Agent: Generates deeply immersive, personal, and cinematic travel stories across 5 distinct modes
 */
async function generateTravelStory(journals, timelineData, emotionalData, retrievedMemories, storyMode = "Cinematic") {
  if (!journals || journals.length === 0) {
    return "Write a few travel journals to begin the AI memory reconstruction pipeline.";
  }

  // Group retrieved context chunks
  const ragContext = retrievedMemories.map((mem, idx) => {
    return `[Memory Chunk #${idx + 1}] (${mem.chunkType}): "${mem.content}" (Relevance: ${parseFloat(mem.relevanceScore).toFixed(3)})`;
  }).join("\n");

  // Group general chronological progression
  const journeyProgress = timelineData.map((pt, idx) => {
    return `${idx + 1}. Stop: "${pt.title}" | Phase: ${pt.phase} | Date: ${new Date(pt.date).toLocaleDateString()} | Summary: ${pt.summary}`;
  }).join("\n");

  const emotionalTone = `Travel Personality: "${emotionalData.travelPersonality}" | Recurring Themes: ${emotionalData.thematicInsights.join(" & ")}`;

  const prompt = `You are the Narrative Agent of an AI Travel Memory Reconstruction System.
Your job is to synthesize raw travel logs, coordinate paths, emotional trajectories, and retrieved semantic memories into a cohesive, premium, and deeply reflective travel story.

Here is the structured trip context:
- Journey Progression Chronology:
${journeyProgress}

- Emotional & Thematic Insights:
${emotionalTone}

- Retrieved Semantic Memory Chunks (incorporate these details naturally):
${ragContext}

Story Mode: "${storyMode}"

Format Requirements for Story Modes:
1. **Cinematic**: Highly vivid descriptions, sensory focus (sounds, lights, atmosphere, wind, tastes), rich transitions, and dramatic pacing.
2. **Reflective Memoir**: Introspective, philosophical, exploring inner changes, personal evolution, lessons learned from solitude and nature.
3. **Documentary**: Objective, highly detailed, focusing on coordinates, waypoints, historical or environmental facts, structured transit observations.
4. **Adventure Timeline**: High-energy, action-focused, capturing challenges, hikes, spontaneous discoveries, and physical achievements.
5. **Letter To Future Self**: Personal, nostalgic, addressed to "you", reminding yourself of visual details, specific restaurants, safety advice, and how you felt at that exact moment.

Write a long, highly personal, and visually beautiful story in the selected mode. Do not write standard summaries. Use markdown headers to structure the story, and weave in transitions naturally.
Do not write any standard greeting or meta-discourse. Start immediately with the story.`;

  try {
    console.info(`[Narrative Agent] Orchestrating story synthesis in "${storyMode}" mode using mistral-nemotron...`);
    const story = await chatNemotron([
      { role: "system", content: "You are a master travel memoir writer and experiential narrative architect." },
      { role: "user", content: prompt }
    ], 2048, 0.75);

    return story;

  } catch (err) {
    console.warn("[Narrative Agent] LLM story synthesis failed or key missing. Rendering premium structured fallback narrative.", err.message);

    // Dynamic, beautiful fallback template generation based on actual user data
    const firstTrip = journals[0];
    const lastTrip = journals[journals.length - 1];

    let fallbackStory = `# 🌟 The Chronological Reconstructed Arc: ${firstTrip.title} to ${lastTrip.title}\n\n`;

    if (storyMode === "Cinematic") {
      fallbackStory += `### Act I: The Atmosphere of Departure\n` +
        `Our journey breathed to life on the coordinates of **${firstTrip.title}**. The ambient air was charged with anticipation, a vibrant backdrop to the beginning of our path. ` +
        `As we cataloged our narrative, the visual landscape shifted from generic waypoints into an expansive tapestry of exploration.\n\n` +
        `*“${firstTrip.narrative ? firstTrip.narrative.slice(0, 150) + "..." : "We set off into the open horizons, tracing a line on the map."}”*\n\n` +
        `### Act II: The Rhythm of Transit & Texture\n` +
        `Traveling across different locations, we felt the physical pulse of transit. Whether it was navigating coordinates or documenting local hotspots, every milestone became a digital pin. ` +
        `We recalled specific culinary highlights: *${firstTrip.restaurants || "rustic local eateries, fresh ambient aromas, and cultural dining tables."}* It was here, in the texture of our surroundings, that the travel personality of a **${emotionalData.travelPersonality}** was truly forged.\n\n` +
        `### Act III: The Horizon of Reflection\n` +
        `The path ultimately led to the heights of **${lastTrip.title}**. Looking back across the chronological timeline, we see that these travel chapters were never separate steps; they were a continuous emotional wave. ` +
        `The quiet moments—what we now call the hidden memories—stayed with us: *${emotionalData.hiddenMemories?.[0]?.snippet || "watching the silent transitions of countryside from a passenger window."}* They remain as proof of a journey beautifully charted, reflecting the core themes of ${emotionalData.thematicInsights?.[0] || "solitude and exploration"}.`;
    
    } else if (storyMode === "Reflective Memoir") {
      fallbackStory += `### Introspective: The Geography of Self\n` +
        `Travel is rarely just about changing coordinates on a Leaflet map. As we look back at **${firstTrip.title}**, we see the early beginnings of a deeper, internal quest. ` +
        `We were searching for a specific feeling, a quiet solitude that only natural valleys and silent natural vistas could provide.\n\n` +
        `Through these travels, we evolved. The transitions described in **${lastTrip.title}** show a traveler who has moved from simple, fast-paced sightseeing into a thoughtful explorer. ` +
        `We learned to appreciate the slow travel chapters—the small, hidden moments like *${emotionalData.hiddenMemories?.[0]?.snippet || "quiet train rides and early morning tea."}* This memoir stands as an emotional record of our travel personality: a **${emotionalData.travelPersonality}** who finds meaning in the silent spaces between destinations.`;
    
    } else if (storyMode === "Letter To Future Self") {
      fallbackStory += `### Dearest Self,\n\n` +
        `I am writing this to you from the high-altitude coordinates of **${firstTrip.title}**, where the air is still crisp and the memory of the road is completely fresh. ` +
        `I want you to remember exactly how you felt when you arrived—the sudden rush of excitement, followed by a profound sense of curiosity as you looked out at the vistas.\n\n` +
        `When you read this years from now, remember the tastes: *${firstTrip.restaurants || "the rustic culinary tables and local spots."}* Remember the transportation guidelines that saved your day: *${firstTrip.transportTips || "the local bus routes and quiet pathways."}* And most of all, never forget that moment in **${lastTrip.title}** when you realized that the journey had changed you. ` +
        `You were no longer just sightseeing; you had become a true **${emotionalData.travelPersonality}**. Keep that spirit alive, and keep tracing new coordinates.\n\n` +
        `*Yours always, from the path.*`;
    
    } else {
      // General chronological narrative fallback
      fallbackStory += `### The Chronicle: Reconstructing the Journey\n` +
        `From the initial departure at **${firstTrip.title}** to the final milestones at **${lastTrip.title}**, the timeline connects our coordinates in a seamless chronology. ` +
        `Our path spanned across **${timelineData.length} distinct waypoints**, mapping out a journey that combined physical transportation with deep emotional reflection.\n\n` +
        `Throughout this timeline, the AI Memory Reconstruction System detected key recurring themes: *${emotionalData.thematicInsights.join(" and ")}*. ` +
        `We cataloged everything—from packing lists to safety tips—creating a comprehensive travel dossier that celebrates the immersive spirit of exploration.`;
    }

    return fallbackStory;
  }
}

module.exports = {
  generateTravelStory
};
