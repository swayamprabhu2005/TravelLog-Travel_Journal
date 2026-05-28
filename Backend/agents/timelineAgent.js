const { chatNemotron } = require("../ai-services/nvidiaClient");

/**
 * Timeline Agent: Builds the trip chronology, waypoint maps, and divides logs into life chapters
 */
async function reconstructTimeline(journals) {
  if (!journals || journals.length === 0) {
    return { timelineData: [], lifeChapters: [] };
  }

  // 1. Sort journals chronologically (oldest first)
  const sortedJournals = [...journals].sort((a, b) => new Date(a.date) - new Date(b.date));

  // 2. Build chronological waypoint sequence
  const timelineData = [];
  sortedJournals.forEach((journal) => {
    // If journal has full pathData, add each waypoint
    if (journal.pathData && journal.pathData.length > 0) {
      journal.pathData.forEach((pt, ptIdx) => {
        timelineData.push({
          date: journal.date,
          journalId: journal._id,
          title: journal.title,
          locationName: ptIdx === 0 ? "Start Point" : ptIdx === journal.pathData.length - 1 ? "Destination" : `Waypoint ${ptIdx + 1}`,
          coordinates: { lat: pt.lat, lng: pt.lng },
          phase: ptIdx === 0 ? "Departure" : ptIdx === journal.pathData.length - 1 ? "Arrival" : "En Route",
          summary: journal.narrative ? journal.narrative.slice(0, 100) + "..." : "Transit stop."
        });
      });
    } else if (journal.location?.coordinates?.lat) {
      // Fallback: single lat/lng
      timelineData.push({
        date: journal.date,
        journalId: journal._id,
        title: journal.title,
        locationName: journal.title,
        coordinates: { lat: journal.location.coordinates.lat, lng: journal.location.coordinates.lng },
        phase: "Main Stop",
        summary: journal.narrative ? journal.narrative.slice(0, 120) + "..." : "Travel log point."
      });
    }
  });

  // 3. Segment journals into "Life Chapters" using mistral-nemotron agent
  console.info(`[Timeline Agent] Grouping ${sortedJournals.length} journals into life chapters...`);
  
  const metadataSummary = sortedJournals.map(j => {
    return `Title: "${j.title}" | Date: ${new Date(j.date).toLocaleDateString()} | Tags: ${j.tags ? j.tags.join(",") : "none"}`;
  }).join("\n");

  const prompt = `You are the Timeline Agent of an AI Travel Memory Reconstruction System.
Below is a list of travel journals written by a user:
${metadataSummary}

Your task is to automatically group these journals into 2 to 4 structured chronological "Life Chapters" (e.g. "College Travels", "Solo Travel Era", "Adventure Phase", "Family Journeys", etc.).
Each chapter must group journals within a certain date range.

Output your categorization strictly as a JSON object, in this exact format:
{
  "chapters": [
    {
      "chapterName": "Name of the Chapter",
      "startDate": "YYYY-MM-DD",
      "endDate": "YYYY-MM-DD",
      "summary": "Introspective summary of this travel era and what it represented in their life.",
      "journalCount": 3
    }
  ]
}
Do not write any other conversational text or markdown blocks outside the JSON object.`;

  let lifeChapters = [];
  try {
    const rawResponse = await chatNemotron([
      { role: "system", content: "You are a professional timeline organizer that responds strictly in valid JSON." },
      { role: "user", content: prompt }
    ], 1024, 0.2);

    const match = rawResponse.match(/\{[\s\S]*?\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      lifeChapters = parsed.chapters || [];
    }
  } catch (err) {
    console.warn("[Timeline Agent] LLM chaptering failed or key missing. Generating rule-based chapters.", err.message);
    
    // Heuristic Fallback Chaptering
    if (sortedJournals.length > 0) {
      const firstYear = new Date(sortedJournals[0].date).getFullYear();
      const lastYear = new Date(sortedJournals[sortedJournals.length - 1].date).getFullYear();
      
      if (firstYear === lastYear) {
        lifeChapters = [{
          chapterName: "Current Travel Chronicles",
          startDate: sortedJournals[0].date,
          endDate: sortedJournals[sortedJournals.length - 1].date,
          summary: `The era of exploring destinations in ${firstYear}, compiling reflective journal memories and local experiences.`,
          journalCount: sortedJournals.length
        }];
      } else {
        const midPoint = Math.floor(sortedJournals.length / 2);
        lifeChapters = [
          {
            chapterName: "Early Journeys Era",
            startDate: sortedJournals[0].date,
            endDate: sortedJournals[midPoint].date,
            summary: "The initial phase of wanderlust, focusing on early path-charting and cataloging basic adventures.",
            journalCount: midPoint + 1
          },
          {
            chapterName: "Modern Adventure Phase",
            startDate: sortedJournals[midPoint + 1].date,
            endDate: sortedJournals[sortedJournals.length - 1].date,
            summary: "A more reflective, multi-waypoint travel epoch with deeper cultural immersions and atmospheric visual journaling.",
            journalCount: sortedJournals.length - (midPoint + 1)
          }
        ];
      }
    }
  }

  return {
    timelineData,
    lifeChapters
  };
}

module.exports = {
  reconstructTimeline
};
