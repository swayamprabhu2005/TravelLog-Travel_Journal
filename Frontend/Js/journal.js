/**
 * journal.js — TravelLog Journal Page
 * Centrally handles:
 *  - Premium tab routing: Write Entry vs. Memory Archive
 *  - Multi-field image uploading & complete waypoint path persistence
 *  - Live database-level archives grid fetching with full keyword search
 *  - Custom tags/category filtering & toggle favorites bookmarking
 *  - Detailed Glassmorphic Viewer Modal:
 *    - Renders past travel route on a read-only Leaflet map
 *    - Accordion metadata drawers
 *    - Rich categorized photo carousels
 */

import { supabase } from "./auth.js";
import { initJournalMap, searchPlace } from "./map.js";

const API_BASE = "http://localhost:5000/api";

let userEmail = null;
let userToken = null;
let currentSearch = "";
let currentTagFilter = "";
let favoritesOnly = false;
let currentJournals = [];

/* =====================================================================
   ON DOM READY
   ===================================================================== */
document.addEventListener("DOMContentLoaded", async () => {
  // 1. Auth check
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    document.getElementById("authNotice").style.display = "block";
    console.warn("[journal] Guest explorer session.");
  } else {
    userEmail = user.email;
    const { data: sessionData } = await supabase.auth.getSession();
    userToken = sessionData?.session?.access_token;
    showEmailBadge(userEmail);
  }

  // 2. Initialize Creation Map
  let existingPath = [];
  try {
    const raw = document.getElementById("pathData")?.value;
    if (raw) existingPath = JSON.parse(raw);
  } catch (_) {}

  const journalMap = initJournalMap({
    existingPath,
    onPathChange: persistPath,
  });

  // 3. Search Address in creation form
  const searchBtn = document.getElementById("searchBtn");
  if (searchBtn && journalMap) {
    const doSearch = async () => {
      const query = document.getElementById("placeSearch")?.value.trim();
      if (!query) return;

      searchBtn.textContent = "Searching…";
      searchBtn.disabled = true;
      try {
        const { lat, lng } = await searchPlace(query);
        journalMap.setView([lat, lng], 12, { animate: true });
      } catch (err) {
        alert(err.message || "Location not found. Try another query.");
      } finally {
        searchBtn.textContent = "Search";
        searchBtn.disabled = false;
      }
    };
    searchBtn.addEventListener("click", doSearch);
    document.getElementById("placeSearch")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); doSearch(); }
    });
  }

  // 4. Tab Switches
  setupTabs();

  // 5. Accordion Triggers in Modal
  setupAccordions();

  // 6. Archive Search & Filter chips
  setupArchiveControls();

  // 7. Setup Live Thumbnail Previews for selected photos
  setupImagePreviews();
});

/* =====================================================================
   TABS ROUTING LAYOUT
   ===================================================================== */
function setupTabs() {
  const tabWriteBtn = document.getElementById("tabWriteBtn");
  const tabArchiveBtn = document.getElementById("tabArchiveBtn");
  const paneWrite = document.getElementById("paneWrite");
  const paneArchive = document.getElementById("paneArchive");

  if (!tabWriteBtn || !tabArchiveBtn) return;

  tabWriteBtn.addEventListener("click", () => {
    tabWriteBtn.classList.add("active");
    tabArchiveBtn.classList.remove("active");
    paneWrite.style.display = "block";
    paneArchive.style.display = "none";
  });

  tabArchiveBtn.addEventListener("click", () => {
    tabArchiveBtn.classList.add("active");
    tabWriteBtn.classList.remove("active");
    paneArchive.style.display = "block";
    paneWrite.style.display = "none";
    
    // Automatically load archives
    loadArchives();
  });
}

/* =====================================================================
   ARCHIVE FETCH & FILTER CONTROLS
   ===================================================================== */
function setupArchiveControls() {
  const searchInput = document.getElementById("archiveSearch");
  const filterChips = document.querySelectorAll(".filter-chip");

  // Search input debounce / listener
  searchInput?.addEventListener("input", (e) => {
    currentSearch = e.target.value.trim();
    loadArchives();
  });

  // Filter chips
  filterChips.forEach(chip => {
    chip.addEventListener("click", () => {
      // Toggle favorites specifically or tag categories
      if (chip.id === "btnFilterFavorites") {
        favoritesOnly = !favoritesOnly;
        chip.classList.toggle("active", favoritesOnly);
      } else {
        filterChips.forEach(c => {
          if (c.id !== "btnFilterFavorites") c.classList.remove("active");
        });
        chip.classList.add("active");
        currentTagFilter = chip.dataset.tag;
      }
      loadArchives();
    });
  });
}

async function loadArchives() {
  const grid = document.getElementById("archiveGrid");
  if (!grid) return;

  if (!userToken) {
    grid.innerHTML = `<div class="archive-empty">🔒 You must be logged in to view archives.</div>`;
    return;
  }

  grid.innerHTML = `<div class="archive-loading">⏳ Querying travel memory banks...</div>`;

  try {
    let url = `${API_BASE}/journals?`;
    if (currentSearch) url += `search=${encodeURIComponent(currentSearch)}&`;
    if (currentTagFilter) url += `tag=${encodeURIComponent(currentTagFilter)}&`;
    if (favoritesOnly) url += `favoritesOnly=true&`;

    const res = await fetch(url, {
      headers: {
        "Authorization": `Bearer ${userToken}`
      }
    });

    if (!res.ok) throw new Error("Could not fetch journals");
    
    const journals = await res.json();
    currentJournals = journals;
    renderArchiveGrid(journals);
  } catch (err) {
    grid.innerHTML = `<div class="archive-empty">❌ Failed to load journals: ${err.message}</div>`;
  }
}

function renderArchiveGrid(journals) {
  const grid = document.getElementById("archiveGrid");
  if (!grid) return;
  grid.innerHTML = "";

  if (journals.length === 0) {
    grid.innerHTML = `
      <div class="archive-empty">
        🗺️ No travel memories match your filters.<br>
        <small>Click "Write Journal" to add a new memory pin!</small>
      </div>
    `;
    return;
  }

  // Get user profile to check favorited list
  fetch(`${API_BASE}/users/profile?email=${encodeURIComponent(userEmail)}`)
    .then(r => r.json())
    .then(profile => {
      const favList = profile?.favorites || [];
      
      journals.forEach(journal => {
        const isFav = favList.includes(journal._id);
        const card = document.createElement("div");
        card.className = "archive-card";

        // Extract a thumbnail preview image
        let thumbUrl = "images/default-travel.jpg";
        const allImages = [
          ...(journal.images || []),
          ...(journal.narrativeImages || []),
          ...(journal.hotelImages || []),
          ...(journal.safetyImages || [])
        ];
        if (allImages.length > 0) {
          thumbUrl = `http://localhost:5000/images/${allImages[0].filename}`;
        }

        const dateStr = journal.date 
          ? new Date(journal.date).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })
          : "Recently";

        card.innerHTML = `
          <div class="ac-image" style="background-image: url('${thumbUrl}');">
            <button class="ac-bookmark ${isFav ? 'active' : ''}" onclick="window.toggleFavorite('${journal._id}', this)">★</button>
            <div class="ac-date">📅 ${dateStr}</div>
          </div>
          <div class="ac-info">
            <h3>${escapeHTML(journal.title)}</h3>
            <p>${escapeHTML(journal.narrative ? journal.narrative.slice(0, 100) + '...' : "No narrative text.")}</p>
            
            <div class="ac-tags">
              ${(journal.tags || []).map(t => `<span class="ac-tag-chip">#${escapeHTML(t)}</span>`).join("")}
            </div>

            <button class="ac-read-btn" onclick="window.viewJournalDetail('${journal._id}')">📖 Open Journal</button>
          </div>
        `;
        grid.appendChild(card);
      });
    })
    .catch(() => {
      // Fallback if user profile fails
      journals.forEach(journal => {
        const card = document.createElement("div");
        card.className = "archive-card";
        card.innerHTML = `
          <div class="ac-info">
            <h3>${escapeHTML(journal.title)}</h3>
            <button class="ac-read-btn" onclick="window.viewJournalDetail('${journal._id}')">📖 Open Journal</button>
          </div>
        `;
        grid.appendChild(card);
      });
    });
}

/* =====================================================================
   BOOKMARKS / FAVORITES API
   ===================================================================== */
window.toggleFavorite = async (journalId, btn) => {
  if (!userEmail) return;
  
  // Throttle visual
  btn.disabled = true;
  
  try {
    const res = await fetch(`${API_BASE}/users/favorites/toggle`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email: userEmail, journalId })
    });

    if (!res.ok) throw new Error("Toggle failed");
    
    const result = await res.json();
    btn.classList.toggle("active", result.isFavorite);
    
    if (favoritesOnly) {
      loadArchives(); // reload grid if strictly in bookmarks view
    }
  } catch (err) {
    alert("Bookmark failed: " + err.message);
  } finally {
    btn.disabled = false;
  }
};

/* =====================================================================
   DETAILED MODAL VIEW & ACCORDIONS
   ===================================================================== */
function setupAccordions() {
  const triggers = document.querySelectorAll(".accordion-trigger");
  triggers.forEach(trig => {
    trig.addEventListener("click", () => {
      const active = trig.classList.contains("active");
      
      // Close all
      triggers.forEach(t => {
        t.classList.remove("active");
        t.nextElementSibling.classList.remove("open");
      });

      if (!active) {
        trig.classList.add("active");
        trig.nextElementSibling.classList.add("open");
      }
    });
  });
}

window.viewJournalDetail = (journalId) => {
  const journal = currentJournals.find(j => j._id === journalId);
  if (!journal) return;

  const modal = document.getElementById("journalViewerModal");
  if (!modal) return;

  // Set text contents
  document.getElementById("viewTitle").textContent = journal.title || "Untitled Journal";
  document.getElementById("viewDate").textContent = journal.date 
    ? "📅 " + new Date(journal.date).toLocaleDateString("en-IN", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    : "📅 Recently";
  
  document.getElementById("viewNarrative").textContent = journal.narrative || "No narrative story written.";

  // Accordion details
  const setAccordionVal = (id, val, emptyMsg) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = val ? `<p>${escapeHTML(val).replace(/\n/g, "<br>")}</p>` : `<p class="empty-detail">${emptyMsg}</p>`;
  };

  setAccordionVal("viewTransport", journal.transportTips, "No transportation logs provided.");
  setAccordionVal("viewRestaurants", journal.restaurants, "No culinary or hotel highlights recorded.");
  setAccordionVal("viewBudget", journal.budgetTips, "No budgeting guidelines logged.");
  setAccordionVal("viewPacking", journal.packingChecklist, "No packing items cataloged.");
  setAccordionVal("viewSafety", journal.safetyTips, "No security alerts noted.");
  setAccordionVal("viewCustoms", journal.customsLanguage, "No cultural guidelines written.");

  // Render Tag chips
  const tagsWrap = document.getElementById("viewTags");
  if (tagsWrap) {
    tagsWrap.innerHTML = (journal.tags || []).map(t => `<span class="viewer-tag-chip">#${escapeHTML(t)}</span>`).join("");
  }

  // Check bookmarks status
  const favBtn = document.getElementById("btnViewFavorite");
  if (favBtn) {
    // Re-use favorite toggle logic
    favBtn.onclick = () => {
      window.toggleFavorite(journal._id, favBtn);
    };
    
    // Check state
    fetch(`${API_BASE}/users/profile?email=${encodeURIComponent(userEmail)}`)
      .then(r => r.json())
      .then(profile => {
        const isFav = (profile?.favorites || []).includes(journal._id);
        favBtn.classList.toggle("active", isFav);
        favBtn.innerHTML = isFav ? "⭐ Bookmarked" : "☆ Bookmark";
      });
  }

  // RENDER PHOTO CAROUSELS / SLIDES
  renderModalGalleries(journal);

  // SHOW MODAL DISPLAY
  modal.style.display = "block";
  document.body.style.overflow = "hidden";

  // PLOT ROUTE ON READ-ONLY MAP IN MODAL
  setTimeout(() => renderModalRouteMap(journal), 350);

  // Close handlers
  const closeModal = () => {
    modal.style.display = "none";
    document.body.style.overflow = "auto";
    if (window.viewerMapInstance) {
      window.viewerMapInstance.remove();
      window.viewerMapInstance = null;
    }
  };

  document.getElementById("viewerCloseBtn").onclick = closeModal;
  modal.querySelector(".viewer-backdrop").onclick = (e) => {
    if (e.target === e.currentTarget) closeModal();
  };
};

function renderModalGalleries(journal) {
  const wrap = document.getElementById("viewerGalleries");
  if (!wrap) return;
  wrap.innerHTML = "";

  const renderSection = (title, imagesList) => {
    if (!imagesList || imagesList.length === 0) return;
    
    const sec = document.createElement("div");
    sec.className = "gallery-section";
    sec.innerHTML = `
      <h5>${title}</h5>
      <div class="gallery-carousel-track">
        ${imagesList.map(img => `
          <div class="carousel-slide">
            <img src="http://localhost:5000/images/${img.filename}" alt="${title}" onclick="window.openFullImage(this.src)" />
          </div>
        `).join("")}
      </div>
    `;
    wrap.appendChild(sec);
  };

  renderSection("📖 Narrative Photos", journal.narrativeImages);
  renderSection("🍽️ Dining & Culinary Photos", journal.hotelImages);
  renderSection("🛡️ Safety & Travel Notes", journal.safetyImages);
  renderSection("📁 General Trip Gallery", journal.images);
}

window.openFullImage = (src) => {
  const win = window.open(src, "_blank");
  win.focus();
};

/* =====================================================================
   READ-ONLY PATH ROUTE MAP DRAWING
   ===================================================================== */
function renderModalRouteMap(journal) {
  // Destroy old instance
  if (window.viewerMapInstance) {
    window.viewerMapInstance.remove();
    window.viewerMapInstance = null;
  }

  const container = document.getElementById("viewerMap");
  if (!container) return;

  // Compile full waypoint path
  let path = [];
  if (journal.pathData && journal.pathData.length > 0) {
    path = journal.pathData.map(p => ({ lat: Number(p.lat), lng: Number(p.lng) }));
  } else if (journal.location?.coordinates?.lat) {
    path = [{ lat: Number(journal.location.coordinates.lat), lng: Number(journal.location.coordinates.lng) }];
  }

  if (path.length === 0) {
    container.innerHTML = `<div class="map-no-route">🗺️ No coordinates or paths recorded for this journey.</div>`;
    return;
  }

  container.innerHTML = ""; // clear loading text

  const map = L.map("viewerMap", {
    center: [path[0].lat, path[0].lng],
    zoom: 8,
    zoomControl: true,
  });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  window.viewerMapInstance = map;

  const makeDivIcon = (cssClass) => {
    return L.divIcon({
      className: "",
      html: `<div class="tl-marker-pin ${cssClass}"><span class="tl-marker-dot"></span></div>`,
      iconSize: [26, 36],
      iconAnchor: [13, 36],
      popupAnchor: [0, -38],
    });
  };

  const startIcon = makeDivIcon("start-pin");
  const endIcon = makeDivIcon("end-pin");
  const midIcon = makeDivIcon("mid-pin");

  path.forEach((pt, i) => {
    const isStart = i === 0;
    const isEnd = i === path.length - 1 && path.length > 1;
    const icon = isStart ? startIcon : isEnd ? endIcon : midIcon;

    const label = isStart 
      ? `🟢 Start Waypoint` 
      : isEnd 
      ? `🔴 Destination` 
      : `📍 Stop ${i + 1}`;

    L.marker([pt.lat, pt.lng], { icon })
      .addTo(map)
      .bindPopup(label);
  });

  if (path.length > 1) {
    const polyline = L.polyline(
      path.map(p => [p.lat, p.lng]),
      { color: "#38bdf8", weight: 3.5, opacity: 0.85, dashArray: "6 4" }
    ).addTo(map);

    map.fitBounds(polyline.getBounds(), { padding: [30, 30] });
  } else {
    map.setView([path[0].lat, path[0].lng], 12);
  }
}

/* =====================================================================
   FORM SUBMISSION
   ===================================================================== */
const form = document.getElementById("journalForm");
form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  setSubmitLoading(true);

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      alert("You must be logged in to save a journal.");
      window.location.href = "login.html";
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;

    const formData = new FormData();
    formData.append("title", document.getElementById("title").value.trim());
    formData.append("date", document.getElementById("date").value);
    formData.append("narrative", document.getElementById("narrative").value);
    formData.append("transport", document.getElementById("transport").value);
    formData.append("restaurants", document.getElementById("restaurants").value);
    formData.append("budget", document.getElementById("budget").value);
    formData.append("packing", document.getElementById("packing").value);
    formData.append("safety", document.getElementById("safety").value);
    formData.append("customs", document.getElementById("customs").value);
    formData.append("tags", document.getElementById("tags").value.trim());
    formData.append("user_email", user.email);
    formData.append("pathData", document.getElementById("pathData").value || "[]");
    formData.append("lat", document.getElementById("lat").value || "");
    formData.append("lng", document.getElementById("lng").value || "");

    // Multi-field files
    const appendFiles = (id, fieldName) => {
      const files = document.getElementById(id)?.files ?? [];
      for (const file of files) formData.append(fieldName, file);
    };

    appendFiles("narrativeImages", "narrativeImages");
    appendFiles("hotelImages", "hotelImages");
    appendFiles("safetyImages", "safetyImages");
    appendFiles("images", "images");

    const response = await fetch("http://localhost:5000/api/journals", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`
      },
      body: formData
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || `Server error: ${response.status}`);
    }

    alert("🎉 Journal saved successfully! Check it out in the archives.");
    form.reset();
    
    // Clear path mapping
    document.getElementById("pathData").value = "";
    document.getElementById("lat").value = "";
    document.getElementById("lng").value = "";
    updateCounter(0);

    // Switch to Archives tab to show the new entry!
    document.getElementById("tabArchiveBtn").click();
  } catch (err) {
    console.error("[journal] Submit failed:", err);
    alert(`❌ Failed to save journal: ${err.message}`);
  } finally {
    setSubmitLoading(false);
  }
});

/* =====================================================================
   FORM HELPERS
   ===================================================================== */
function showEmailBadge(email) {
  const badge = document.getElementById("userEmailBadge");
  const text = document.getElementById("userEmailText");
  if (badge && text) {
    text.textContent = `✈ Logged in as ${email}`;
    badge.style.display = "inline-flex";
  }
  const hiddenEl = document.getElementById("userEmail");
  if (hiddenEl) hiddenEl.value = email;
}

function updateCounter(count) {
  const el = document.getElementById("waypointCount");
  if (el) el.textContent = count;
}

function persistPath(path) {
  const pathInput = document.getElementById("pathData");
  if (pathInput) pathInput.value = JSON.stringify(path);

  if (path.length > 0) {
    const last = path[path.length - 1];
    const latEl = document.getElementById("lat");
    const lngEl = document.getElementById("lng");
    if (latEl) latEl.value = last.lat.toFixed(6);
    if (lngEl) lngEl.value = last.lng.toFixed(6);
  }
  updateCounter(path.length);
}

function setSubmitLoading(loading) {
  const btn = document.getElementById("submitBtn");
  const text = btn?.querySelector(".btn-text");
  const spinner = btn?.querySelector(".btn-spinner");
  if (!btn) return;
  btn.disabled = loading;
  if (text) text.style.display = loading ? "none" : "inline";
  if (spinner) spinner.style.display = loading ? "inline" : "none";
}

function escapeHTML(str) {
  if (!str) return "";
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

function setupImagePreviews() {
  const fileInputs = [
    { inputId: "narrativeImages" },
    { inputId: "hotelImages" },
    { inputId: "safetyImages" },
    { inputId: "images" }
  ];

  fileInputs.forEach(({ inputId }) => {
    const input = document.getElementById(inputId);
    if (!input) return;

    // The label is the closest .file-upload-label (works for both normal + large variants)
    const label = input.closest(".file-upload-label");
    if (!label) return;

    // Create a preview container directly beneath the upload label if it doesn't exist
    let previewContainer = label.nextElementSibling;
    if (!previewContainer || !previewContainer.classList.contains("upload-preview-container")) {
      previewContainer = document.createElement("div");
      previewContainer.className = "upload-preview-container";
      previewContainer.style.display = "none";
      label.parentNode.insertBefore(previewContainer, label.nextSibling);
    }

    input.addEventListener("change", (e) => {
      const files = e.target.files;
      previewContainer.innerHTML = "";

      if (!files || files.length === 0) {
        previewContainer.style.display = "none";
        return;
      }

      previewContainer.style.display = "flex";
      previewContainer.style.flexWrap = "wrap";

      // Count badge header
      const countBadge = document.createElement("div");
      countBadge.className = "preview-count-badge";
      countBadge.textContent = `${files.length} photo${files.length > 1 ? "s" : ""} selected`;
      previewContainer.appendChild(countBadge);

      Array.from(files).forEach((file, idx) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const imgWrap = document.createElement("div");
          imgWrap.className = "preview-img-wrap";
          imgWrap.title = file.name;
          imgWrap.innerHTML = `
            <img src="${event.target.result}" alt="Preview ${idx + 1}" class="preview-thumb" />
            <span class="preview-img-num">${idx + 1}</span>
          `;
          previewContainer.appendChild(imgWrap);
        };
        reader.readAsDataURL(file);
      });
    });
  });
}

