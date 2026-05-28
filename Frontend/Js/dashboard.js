/**
 * dashboard.js — TravelLog Dashboard
 * Handles:
 *   - Travel Mind Map  (force-directed location graph)
 *   - Improved Journal Calendar (heat-map style)
 *   - Profile Card (fetch + edit via profile.js)
 */

import { supabase } from "./auth.js";
import { fetchProfile, updateProfile, renderProfileCard, showEditProfileModal } from "./profile.js";

const API_BASE = "http://localhost:5000/api";

let currentUser = null;
let userProfile  = null;
let allJournals  = [];

/* ═══════════════════════════════════════════════════════════
   INIT
   ═══════════════════════════════════════════════════════════ */
async function init() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return;
  currentUser = data.user;

  // Fetch profile + journals in parallel
  const [profile, journals] = await Promise.all([
    fetchProfile(currentUser.email),
    fetchJournals(currentUser.id)
  ]);

  userProfile = profile;
  allJournals = journals;

  renderProfileCard(userProfile, currentUser.email);
  renderCalendar(allJournals);
  renderMindMap(allJournals);

  // Update stats
  const journalCountEl = document.getElementById("journalCount");
  const citiesCountEl  = document.getElementById("citiesCount");
  if (journalCountEl) journalCountEl.textContent = allJournals.length;
  if (citiesCountEl) {
    const unique = new Set(allJournals
      .filter(j => j.location?.coordinates?.lat)
      .map(j => `${Math.round(j.location.coordinates.lat)},${Math.round(j.location.coordinates.lng)}`));
    citiesCountEl.textContent = unique.size;
  }

  // Edit Profile button
  document.getElementById("editProfileBtn")?.addEventListener("click", () => {
    showEditProfileModal(userProfile, currentUser.email, async (data) => {
      const saved = await updateProfile(currentUser.email, data);
      if (saved) {
        userProfile = saved;
        renderProfileCard(userProfile, currentUser.email);
        return true;
      }
      return false;
    });
  });

  // Create Blog button
  document.getElementById("createBlogBtn")?.addEventListener("click", () => {
    window.location.href = "journal.html";
  });
}



/* ═══════════════════════════════════════════════════════════
   FETCH JOURNALS
   ═══════════════════════════════════════════════════════════ */
async function fetchJournals() {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) {
      console.warn("fetchJournals: No auth session token found.");
      return [];
    }

    const res = await fetch(`${API_BASE}/journals`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });
    if (!res.ok) {
      console.error(`fetchJournals failed with status: ${res.status}`);
      return [];
    }
    return await res.json();
  } catch (err) {
    console.error("fetchJournals error:", err);
    return [];
  }
}

/* ╔═══════════════════════════════════════════════════════════╗
   ║  PART A — TRAVEL MIND MAP                                ║
   ╚═══════════════════════════════════════════════════════════╝ */

function renderMindMap(journals) {
  const canvas = document.getElementById("mindMapCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  // Group journals by rounded coordinate (location node)
  const nodeMap = new Map();

  journals.forEach(j => {
    const coords = j.location?.coordinates;
    if (!coords?.lat || !coords?.lng) return;

    const key = `${coords.lat.toFixed(2)},${coords.lng.toFixed(2)}`;
    if (!nodeMap.has(key)) {
      nodeMap.set(key, {
        lat: coords.lat,
        lng: coords.lng,
        label: j.title?.split(" ").slice(0, 2).join(" ") || "Location",
        dates: []
      });
    }
    nodeMap.get(key).dates.push(
      j.date ? new Date(j.date).toLocaleDateString("en-IN") : (j.createdAt ? new Date(j.createdAt).toLocaleDateString("en-IN") : "—")
    );
  });

  const nodes = Array.from(nodeMap.values());

  if (nodes.length === 0) {
    drawEmptyMindMap(ctx, canvas);
    return;
  }

  // Resize canvas
  const W = canvas.parentElement.clientWidth || 700;
  const H = 320;
  canvas.width  = W;
  canvas.height = H;

  // Project lat/lng → canvas coords
  const lats = nodes.map(n => n.lat);
  const lngs = nodes.map(n => n.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const PAD = 60;

  function project(lat, lng) {
    const latRange = maxLat - minLat || 1;
    const lngRange = maxLng - minLng || 1;
    return {
      x: PAD + ((lng - minLng) / lngRange) * (W - PAD * 2),
      y: H - PAD - ((lat - minLat) / latRange) * (H - PAD * 2)
    };
  }

  // Assign positions
  nodes.forEach(n => {
    const p = project(n.lat, n.lng);
    n.x = p.x;
    n.y = p.y;
    n.r = 14 + Math.min(n.dates.length * 3, 14);
  });

  // ── Animated draw ─────────────────────────────────────────────
  let frame = 0;
  const FRAMES = 40;

  function draw(progress) {
    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = "rgba(2,6,23,0)";
    ctx.fillRect(0, 0, W, H);

    // Edges (chronological connections)
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i], b = nodes[i + 1];
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, "rgba(56,189,248,0.4)");
      grad.addColorStop(1, "rgba(34,197,94,0.4)");
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);

      // Bezier curve for smooth path
      const cpx = (a.x + b.x) / 2;
      const cpy = Math.min(a.y, b.y) - 30;
      ctx.quadraticCurveTo(cpx, cpy, b.x * progress + a.x * (1 - progress), b.y * progress + a.y * (1 - progress));

      ctx.strokeStyle = grad;
      ctx.lineWidth   = 2;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Nodes
    nodes.forEach((n, i) => {
      const alpha = Math.min(progress * nodes.length - i, 1);
      if (alpha <= 0) return;

      // Glow
      const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 2.5);
      glow.addColorStop(0, `rgba(56,189,248,${0.18 * alpha})`);
      glow.addColorStop(1, "transparent");
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Node circle
      const nodeGrad = ctx.createRadialGradient(n.x - 3, n.y - 3, 0, n.x, n.y, n.r);
      nodeGrad.addColorStop(0, `rgba(56,189,248,${alpha})`);
      nodeGrad.addColorStop(1, `rgba(34,197,94,${alpha})`);
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * alpha, 0, Math.PI * 2);
      ctx.fillStyle = nodeGrad;
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${0.3 * alpha})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      ctx.font = "bold 11px Poppins, sans-serif";
      ctx.fillStyle = `rgba(226,232,240,${alpha})`;
      ctx.textAlign = "center";
      ctx.fillText(n.label, n.x, n.y + n.r + 16);

      // Entry count badge
      if (n.dates.length > 1) {
        ctx.font = "bold 10px Poppins, sans-serif";
        ctx.fillStyle = `rgba(34,197,94,${alpha})`;
        ctx.fillText(`×${n.dates.length}`, n.x, n.y + 4);
      }
    });
  }

  function animate() {
    frame++;
    const progress = Math.min(frame / FRAMES, 1);
    draw(progress);
    if (frame < FRAMES) requestAnimationFrame(animate);
    else {
      // Setup hover tooltips after animation
      setupMindMapHover(canvas, nodes);
    }
  }

  animate();
}

function drawEmptyMindMap(ctx, canvas) {
  const W = canvas.parentElement.clientWidth || 700;
  const H = 320;
  canvas.width  = W;
  canvas.height = H;

  ctx.font = "16px Poppins, sans-serif";
  ctx.fillStyle = "#475569";
  ctx.textAlign = "center";
  ctx.fillText("🗺️ Add journal entries with locations to see your travel mind map!", W / 2, H / 2);
}

function setupMindMapHover(canvas, nodes) {
  let tooltipEl = document.getElementById("mindMapTooltip");
  if (!tooltipEl) {
    tooltipEl = document.createElement("div");
    tooltipEl.id = "mindMapTooltip";
    tooltipEl.className = "mindmap-tooltip";
    canvas.parentElement.style.position = "relative";
    canvas.parentElement.appendChild(tooltipEl);
  }

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx   = e.clientX - rect.left;
    const my   = e.clientY - rect.top;

    let found = false;
    for (const n of nodes) {
      const dx = mx - n.x, dy = my - n.y;
      if (Math.sqrt(dx * dx + dy * dy) <= n.r + 6) {
        tooltipEl.innerHTML = `
          <strong>${n.label}</strong>
          <div class="tt-dates">${n.dates.map(d => `📅 ${d}`).join("<br>")}</div>
        `;
        tooltipEl.style.left = `${n.x + 16}px`;
        tooltipEl.style.top  = `${n.y - 20}px`;
        tooltipEl.classList.add("visible");
        canvas.style.cursor = "pointer";
        found = true;
        break;
      }
    }
    if (!found) {
      tooltipEl.classList.remove("visible");
      canvas.style.cursor = "default";
    }
  });

  canvas.addEventListener("mouseleave", () => {
    tooltipEl.classList.remove("visible");
  });
}

/* ╔═══════════════════════════════════════════════════════════╗
   ║  PART B — GITHUB-STYLE CONTRIBUTION GRAPH                ║
   ║  52 weeks × 7 days, last 365 days, month labels          ║
   ╚═══════════════════════════════════════════════════════════╝ */

function renderCalendar(journals) {
  const wrapper = document.getElementById("calendarGraph");
  if (!wrapper) return;

  // ── Build a map: "YYYY-MM-DD" → count ────────────────────────
  const dayCounts = {};
  const dayTitles = {};
  journals.forEach(j => {
    const d = j.date ? new Date(j.date) : (j.createdAt ? new Date(j.createdAt) : null);
    if (!d || isNaN(d)) return;
    const key = d.toISOString().slice(0, 10);
    dayCounts[key] = (dayCounts[key] || 0) + 1;
    if (!dayTitles[key]) dayTitles[key] = [];
    dayTitles[key].push(j.title || "Untitled");
  });

  // ── Build last 53 weeks of dates ──────────────────────────────
  const today     = new Date();
  today.setHours(0, 0, 0, 0);
  const WEEKS     = 53;
  const DAYS      = 7;

  // Start from Sunday that is (WEEKS*7) days before today
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - (WEEKS * DAYS - 1));
  // Roll back to Sunday
  startDate.setDate(startDate.getDate() - startDate.getDay());

  // Build column data: weeks[col][row] = {date, count}
  const weeks = [];
  let cursor  = new Date(startDate);
  while (cursor <= today || weeks.length < WEEKS) {
    const week = [];
    for (let d = 0; d < DAYS; d++) {
      const key = cursor.toISOString().slice(0, 10);
      week.push({
        date:  new Date(cursor),
        key,
        count: dayCounts[key] || 0,
        titles: dayTitles[key] || []
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
    if (weeks.length >= WEEKS && cursor > today) break;
  }

  // ── Render ────────────────────────────────────────────────────
  wrapper.innerHTML = "";

  const totalEntries = Object.values(dayCounts).reduce((a, b) => a + b, 0);
  const summary = document.getElementById("calSummary");
  if (summary) {
    summary.textContent = `${totalEntries} journal entr${totalEntries === 1 ? "y" : "ies"} in the last year`;
  }

  // ── Outer scroll container ───────────────────────────────────
  const scroll = document.createElement("div");
  scroll.className = "gh-cal-scroll";

  const table = document.createElement("div");
  table.className = "gh-cal-table";

  // ── Month labels row ─────────────────────────────────────────
  const monthRow  = document.createElement("div");
  monthRow.className = "gh-month-row";

  // Spacer for day-label column
  const spacer = document.createElement("div");
  spacer.className = "gh-day-spacer";
  monthRow.appendChild(spacer);

  const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const m = week[0].date.getMonth();
    const label = document.createElement("div");
    label.className = "gh-month-label";
    label.textContent = (m !== lastMonth) ? MONTH_NAMES[m] : "";
    if (m !== lastMonth) lastMonth = m;
    monthRow.appendChild(label);
  });
  table.appendChild(monthRow);

  // ── Body: day-labels + week columns ──────────────────────────
  const body = document.createElement("div");
  body.className = "gh-cal-body";

  // Day labels column (Mon, Wed, Fri only shown)
  const dayLabels = document.createElement("div");
  dayLabels.className = "gh-day-labels";
  ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach((name, i) => {
    const lbl = document.createElement("div");
    lbl.className = "gh-day-label";
    lbl.textContent = (i === 1 || i === 3 || i === 5) ? name : "";
    dayLabels.appendChild(lbl);
  });
  body.appendChild(dayLabels);

  // Week columns
  weeks.forEach(week => {
    const col = document.createElement("div");
    col.className = "gh-week-col";

    week.forEach(cell => {
      const sq = document.createElement("div");
      sq.className = "gh-cell";

      const isFuture = cell.date > today;
      if (!isFuture) {
        const c = cell.count;
        if      (c === 0) sq.classList.add("gh-l0");
        else if (c === 1) sq.classList.add("gh-l1");
        else if (c === 2) sq.classList.add("gh-l2");
        else if (c === 3) sq.classList.add("gh-l3");
        else              sq.classList.add("gh-l4");
      } else {
        sq.classList.add("gh-future");
      }

      // Tooltip
      const dateStr = cell.date.toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
      const tip = cell.count
        ? `${cell.count} entr${cell.count === 1 ? "y" : "ies"} on ${dateStr}: ${cell.titles.slice(0,2).join(", ")}${cell.titles.length > 2 ? "…" : ""}`
        : `No entries on ${dateStr}`;
      sq.setAttribute("data-tip", tip);

      sq.addEventListener("mouseenter", showCalTooltip);
      sq.addEventListener("mouseleave", hideCalTooltip);

      col.appendChild(sq);
    });

    body.appendChild(col);
  });

  table.appendChild(body);
  scroll.appendChild(table);
  wrapper.appendChild(scroll);

  // ── Floating tooltip element ──────────────────────────────────
  if (!document.getElementById("ghCalTip")) {
    const tip = document.createElement("div");
    tip.id = "ghCalTip";
    tip.className = "gh-cal-tooltip";
    document.body.appendChild(tip);
  }
}

function showCalTooltip(e) {
  const tip = document.getElementById("ghCalTip");
  if (!tip) return;
  tip.textContent = e.currentTarget.getAttribute("data-tip");
  tip.classList.add("visible");
  positionCalTooltip(e);
}

function hideCalTooltip() {
  document.getElementById("ghCalTip")?.classList.remove("visible");
}

function positionCalTooltip(e) {
  const tip  = document.getElementById("ghCalTip");
  if (!tip) return;
  const rect = e.currentTarget.getBoundingClientRect();
  tip.style.left = `${rect.left + rect.width / 2 + window.scrollX}px`;
  tip.style.top  = `${rect.top  - 36  + window.scrollY}px`;
}


/* ════════════════════════ BOOT ════════════════════════ */
init();
