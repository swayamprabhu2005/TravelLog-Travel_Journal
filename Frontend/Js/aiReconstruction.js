import { supabase } from "./auth.js";

const API_BASE = "http://localhost:5000/api";

document.addEventListener("DOMContentLoaded", () => {
  initAiReconstruction();
});

async function initAiReconstruction() {
  const btnTrigger = document.getElementById("btnTriggerReconstruction");
  const storyModeSelect = document.getElementById("aiStoryMode");
  const emptyPrompt = document.getElementById("aiEmptyCanvas");
  const canvas = document.getElementById("aiReconstructionCanvas");
  const loadingOverlay = document.getElementById("aiLoadingOverlay");

  if (!btnTrigger) return;

  // Automatically attempt to fetch the latest generated story on load
  const session = await getSessionToken();
  if (session) {
    try {
      const response = await fetch(`${API_BASE}/ai-reconstruct/reconstruction/latest`, {
        headers: { "Authorization": `Bearer ${session}` }
      });
      if (response.ok) {
        const latestStory = await response.json();
        renderReconstructionData(latestStory);
        emptyPrompt.style.display = "none";
        canvas.style.display = "flex";
      }
    } catch (_) {
      // Gracefully ignore if no story generated yet on load
    }
  }

  // Trigger reconstruction on click
  btnTrigger.addEventListener("click", async () => {
    const token = await getSessionToken();
    if (!token) {
      alert("🔒 You must be logged in to access the AI Memory Reconstruction System.");
      window.location.href = "login.html";
      return;
    }

    const storyMode = storyModeSelect.value;

    // Show loading overlay, hide other screens
    emptyPrompt.style.display = "none";
    canvas.style.display = "none";
    loadingOverlay.style.display = "block";
    btnTrigger.disabled = true;

    // Run active loading step simulation to make it feel extremely alive & cinematic
    try {
      await animateSteps();
      
      const res = await fetch(`${API_BASE}/ai-reconstruct/reconstruct`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ storyMode })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Server error: ${res.status}`);
      }

      const data = await res.json();
      renderReconstructionData(data);
      
      loadingOverlay.style.display = "none";
      canvas.style.display = "flex";

    } catch (err) {
      console.error("[AI Reconstruct] Generation failed:", err);
      alert(`❌ AI Memory Reconstruction failed: ${err.message}`);
      loadingOverlay.style.display = "none";
      emptyPrompt.style.display = "block";
    } finally {
      btnTrigger.disabled = false;
    }
  });
}

/**
 * Gets Supabase JWT access token for authentication
 */
async function getSessionToken() {
  const { data: sessionData } = await supabase.auth.getSession();
  return sessionData?.session?.access_token || null;
}

/**
 * Animates visual progress steps for the multi-agent cognitive scan
 */
function animateSteps() {
  return new Promise((resolve) => {
    const steps = [
      { id: "stepVision", text: "📷 Vision Agent: Scanning uploaded scenery images...", delay: 800 },
      { id: "stepMemory", text: "🧠 Memory Agent: Indexing semantic narrative vectors...", delay: 800 },
      { id: "stepTimeline", text: "📅 Timeline Agent: Structuring chronological journey chapters...", delay: 800 },
      { id: "stepEmotion", text: "🛡️ Emotion Agent: Mapping travel sentiment curves...", delay: 800 },
      { id: "stepNarrative", text: "✍️ Narrative Agent: Orchestrating Mistral story synthesis...", delay: 800 }
    ];

    // Reset status steps
    steps.forEach(step => {
      const el = document.getElementById(step.id);
      if (el) {
        el.className = "ai-step-item";
        el.textContent = step.id === "stepVision" ? "📷 Vision Agent: Scene Interpretation" 
                        : step.id === "stepMemory" ? "🧠 Memory Agent: Vector Indexing"
                        : step.id === "stepTimeline" ? "📅 Timeline Agent: Chapter Segmenting"
                        : step.id === "stepEmotion" ? "🛡️ Emotion Agent: Mood Graphing"
                        : "✍️ Narrative Agent: Mistral Story Synthesis";
      }
    });

    let currentStep = 0;

    function runStep() {
      if (currentStep >= steps.length) {
        resolve();
        return;
      }

      const activeStep = steps[currentStep];
      const el = document.getElementById(activeStep.id);
      if (el) {
        el.classList.add("active");
        el.textContent = activeStep.text;
      }

      setTimeout(() => {
        if (el) {
          el.classList.remove("active");
          el.classList.add("done");
        }
        currentStep++;
        runStep();
      }, activeStep.delay);
    }

    runStep();
  });
}

/**
 * Renders the full multi-agent reconstruction response payload
 */
function renderReconstructionData(data) {
  const activeModeBadge = document.getElementById("aiActiveMode");
  const storyContentEl = document.getElementById("aiStoryContent");
  const personalityNameEl = document.getElementById("aiPersonalityName");
  const personalityTraitsEl = document.getElementById("aiPersonalityTraits");
  const thematicInsightsEl = document.getElementById("aiThematicInsights");
  const hiddenMemoriesEl = document.getElementById("aiHiddenMemories");
  const lifeChaptersEl = document.getElementById("aiLifeChapters");
  const waypointTimelineEl = document.getElementById("aiWaypointTimeline");
  const emotionWaveEl = document.getElementById("aiEmotionWave");
  const linkedRelationsEl = document.getElementById("aiLinkedRelations");

  // 1. Story Badge + narrative
  if (activeModeBadge) activeModeBadge.textContent = `${data.storyMode || "Cinematic"} Mode`;
  if (storyContentEl) storyContentEl.innerHTML = parseSimpleMarkdown(data.story || data.content);

  // 2. Travel Personality
  if (personalityNameEl) personalityNameEl.textContent = data.travelPersonality;
  
  if (personalityTraitsEl) {
    personalityTraitsEl.innerHTML = "";
    const traits = data.personalityTraits || ["Adventurous", "Reflective"];
    traits.forEach(trait => {
      const chip = document.createElement("span");
      chip.className = "ai-trait-chip";
      chip.textContent = trait;
      personalityTraitsEl.appendChild(chip);
    });
  }

  // 3. Recurrent Themes
  if (thematicInsightsEl) {
    thematicInsightsEl.innerHTML = "";
    const insights = data.thematicInsights || [
      "A deep resonance with high-altitude solitary passes.",
      "Vivid local interaction details documented seamlessly."
    ];
    insights.forEach(insight => {
      const li = document.createElement("li");
      li.textContent = insight;
      thematicInsightsEl.appendChild(li);
    });
  }

  // 4. Hidden Memories Expandable Quotes
  if (hiddenMemoriesEl) {
    hiddenMemoriesEl.innerHTML = "";
    const memories = data.hiddenMemories || [];
    if (memories.length === 0) {
      hiddenMemoriesEl.innerHTML = `<p class="section-hint">No overlooked moments detected yet. Keep writing more details!</p>`;
    } else {
      memories.forEach(mem => {
        const item = document.createElement("div");
        item.className = "ai-quote-item";
        item.innerHTML = `
          <div class="ai-quote-snippet">“${escapeHTML(mem.snippet)}”</div>
          <span class="ai-quote-reason">💡 Overlooked in: ${escapeHTML(mem.title)} · ${escapeHTML(mem.reason)}</span>
        `;
        hiddenMemoriesEl.appendChild(item);
      });
    }
  }

  // 5. Life Chapters Segment Grid
  if (lifeChaptersEl) {
    lifeChaptersEl.innerHTML = "";
    const chapters = data.lifeChapters || [];
    if (chapters.length === 0) {
      lifeChaptersEl.innerHTML = `<p class="section-hint">Not enough logs to categorize chapters yet.</p>`;
    } else {
      chapters.forEach(chap => {
        const startYear = new Date(chap.startDate).getFullYear();
        const endYear = new Date(chap.endDate).getFullYear();
        const rangeText = isNaN(startYear) ? "Current" : `${startYear} - ${endYear}`;
        
        const box = document.createElement("div");
        box.className = "chapter-segment-box";
        box.innerHTML = `
          <div class="chapter-seg-title">🌌 ${escapeHTML(chap.chapterName)}</div>
          <span class="chapter-seg-dates">📅 ${rangeText} · ${chap.journalCount} logs</span>
          <p class="chapter-seg-summary">${escapeHTML(chap.summary)}</p>
        `;
        lifeChaptersEl.appendChild(box);
      });
    }
  }

  // 6. Chronological Waypoints horizontal progression
  if (waypointTimelineEl) {
    waypointTimelineEl.innerHTML = "";
    const timeline = data.timelineData || [];
    if (timeline.length === 0) {
      waypointTimelineEl.innerHTML = `<p class="section-hint">No waypoints plotted yet.</p>`;
    } else {
      timeline.forEach((pt, idx) => {
        const isStart = idx === 0;
        const isEnd = idx === timeline.length - 1 && timeline.length > 1;
        const nodeClass = isStart ? "start" : isEnd ? "end" : "mid";
        
        const node = document.createElement("div");
        node.className = `timeline-step-node ${nodeClass}`;
        
        const dateStr = pt.date ? new Date(pt.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—";
        
        node.innerHTML = `
          <span class="timeline-step-date">${dateStr}</span>
          <div class="timeline-step-title" title="${escapeHTML(pt.title)}">${escapeHTML(pt.title)}</div>
          <span class="timeline-step-phase">${escapeHTML(pt.phase)}</span>
          <p class="timeline-step-summary">${escapeHTML(pt.summary ? pt.summary.slice(0, 50) + "..." : "Transit stop.")}</p>
        `;
        waypointTimelineEl.appendChild(node);
      });
    }
  }

  // 7. Emotional Journey wave curves
  if (emotionWaveEl) {
    emotionWaveEl.innerHTML = "";
    const wave = data.emotionalTimeline || [];
    if (wave.length === 0) {
      emotionWaveEl.innerHTML = `<p class="section-hint">Not enough narrative details to generate wave curve.</p>`;
    } else {
      wave.forEach(pt => {
        const node = document.createElement("div");
        node.className = "emotion-bar-node";
        
        const heightPct = Math.round((pt.score || 0.7) * 100);
        
        node.innerHTML = `
          <div class="emotion-tooltip-val">${pt.emotion} (${heightPct}%)</div>
          <div class="emotion-fill-pillar" style="height: ${heightPct}%"></div>
          <div class="emotion-node-label" title="${escapeHTML(pt.locationName)}">${escapeHTML(pt.locationName)}</div>
        `;
        emotionWaveEl.appendChild(node);
      });
    }
  }

  // 8. Cross-Journal connected card nodes
  if (linkedRelationsEl) {
    linkedRelationsEl.innerHTML = "";
    
    // Asynchronously retrieve journal relationships from the DB
    getSessionToken().then(token => {
      if (token) {
        fetch(`${API_BASE}/ai-reconstruct/relationships`, {
          headers: { "Authorization": `Bearer ${token}` }
        })
        .then(r => r.json())
        .then(links => {
          if (links.length === 0) {
            linkedRelationsEl.innerHTML = `<div class="archive-empty">🔗 Keep writing more journal entries. The AI will automatically connect similar trips across years!</div>`;
            return;
          }
          
          links.forEach(link => {
            const card = document.createElement("div");
            card.className = "relation-link-card";
            
            const tagClass = link.relationshipType || "general";
            const matchScorePct = Math.round(link.confidenceScore * 100);
            
            card.innerHTML = `
              <div class="rel-badge-row">
                <span class="rel-type-tag ${tagClass}">${tagClass}</span>
                <span class="rel-score-badge">⭐ ${matchScorePct}% Match</span>
              </div>
              <div class="rel-connected-trips">
                <span>${escapeHTML(link.sourceJournal?.title)}</span>
                <span class="rel-arrow">⇄</span>
                <span>${escapeHTML(link.targetJournal?.title)}</span>
              </div>
              <p class="rel-reason-text">${escapeHTML(link.reason)}</p>
            `;
            linkedRelationsEl.appendChild(card);
          });
        })
        .catch(err => {
          console.error("Relationships fetch error:", err);
          linkedRelationsEl.innerHTML = `<div class="archive-empty">Failed to query semantic links.</div>`;
        });
      }
    });
  }
}

/**
 * Very basic, lightweight markdown compiler converting headers/lists to HTML
 */
function parseSimpleMarkdown(md) {
  if (!md) return "";
  
  // Headers
  let html = md
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>");

  // Bold text
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  
  // Bullet points
  html = html.replace(/^\* (.*$)/gim, "<li>$1</li>");
  html = html.replace(/^• (.*$)/gim, "<li>$1</li>");
  
  // Paragraphs (split by double carriage return)
  html = html.split("\n\n").map(paragraph => {
    const trimmed = paragraph.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("<h") || trimmed.startsWith("<li")) return trimmed;
    return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
  }).join("\n");

  return html;
}

function escapeHTML(str) {
  if (!str) return "";
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
