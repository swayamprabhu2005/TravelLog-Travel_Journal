/**
 * journal.js — TravelLog Journal Page
 *
 * Features:
 *  ✅ Supabase auth: get current user + email
 *  ✅ Auth guard: redirects to login if not signed in
 *  ✅ Shows logged-in email in the page header badge
 *  ✅ Attaches user_email to every journal submission
 *  ✅ Path-tracking map via map.js (Leaflet + OSM, no paid API)
 *  ✅ Place search via Nominatim (free geocoder)
 *  ✅ Loading state on submit button
 *  ✅ Clean error handling
 */

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";
import { initJournalMap, searchPlace } from "./map.js";

/* ══════════════════════════ SUPABASE CLIENT ══════════════════════════ */

const SUPABASE_URL = "https://fcsluskaefealubitbeq.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjc2x1c2thZWZlYWx1Yml0YmVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYyMjQ5NzUsImV4cCI6MjA4MTgwMDk3NX0.k9EWx5naoOqPlMzvUfFf6dqu31HFLa0xOnj79TZJJdA";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ══════════════════════════ HELPERS ══════════════════════════════════ */

/** Show or hide the inline auth-notice banner */
function showAuthNotice(show) {
  const el = document.getElementById("authNotice");
  if (el) el.style.display = show ? "block" : "none";
}

/** Show the email badge in the page header */
function showEmailBadge(email) {
  const badge = document.getElementById("userEmailBadge");
  const text  = document.getElementById("userEmailText");
  if (badge && text) {
    text.textContent = `✈ Logged in as ${email}`;
    badge.style.display = "inline-flex";
  }
  // Also write to the hidden form field so it's submitted
  const hiddenEl = document.getElementById("userEmail");
  if (hiddenEl) hiddenEl.value = email;
}

/** Update the waypoint counter badge */
function updateCounter(count) {
  const el = document.getElementById("waypointCount");
  if (el) el.textContent = count;
}

/** Persist path array to #pathData (JSON) + update legacy lat/lng + counter */
function persistPath(path) {
  const pathInput = document.getElementById("pathData");
  if (pathInput) pathInput.value = JSON.stringify(path);

  // Legacy backend compat: last waypoint coords
  if (path.length > 0) {
    const last = path[path.length - 1];
    const latEl = document.getElementById("lat");
    const lngEl = document.getElementById("lng");
    if (latEl) latEl.value = last.lat.toFixed(6);
    if (lngEl) lngEl.value = last.lng.toFixed(6);
  }

  updateCounter(path.length);
}

/** Toggle the submit button loading state */
function setSubmitLoading(loading) {
  const btn     = document.getElementById("submitBtn");
  const text    = btn?.querySelector(".btn-text");
  const spinner = btn?.querySelector(".btn-spinner");
  if (!btn) return;
  btn.disabled = loading;
  if (text)    text.style.display    = loading ? "none"         : "inline";
  if (spinner) spinner.style.display = loading ? "inline"       : "none";
}

/* ══════════════════════════ INIT ON DOM READY ════════════════════════ */

document.addEventListener("DOMContentLoaded", async () => {

  /* ── 1. Auth check ─────────────────────────────────────────────────
     Get the currently logged-in user. If none → show notice but still
     render the map (so guests can explore, just can't save).         */

  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    // Not logged in — show banner, but keep form usable for exploration
    showAuthNotice(true);
    console.warn("[journal] No authenticated user — save will be blocked.");
  } else {
    // Logged in
    showEmailBadge(user.email);
    console.info(`[journal] Logged in as: ${user.email}`);
  }

  /* ── 2. Pre-load existing path (edit mode) ──────────────────────── */
  let existingPath = [];
  try {
    const raw = document.getElementById("pathData")?.value;
    if (raw) existingPath = JSON.parse(raw);
  } catch (_) { /* first-time creation — no stored path */ }

  /* ── 3. Initialise journal map ──────────────────────────────────── */
  const journalMap = initJournalMap({
    existingPath,
    onPathChange: persistPath,
  });

  // Seed counter for pre-loaded paths
  updateCounter(existingPath.length);

  /* ── 4. Search button (Nominatim — free, no key needed) ─────────── */
  const searchBtn = document.getElementById("searchBtn");
  if (searchBtn && journalMap) {

    const doSearch = async () => {
      const query = document.getElementById("placeSearch")?.value.trim();
      if (!query) return;

      searchBtn.textContent = "Searching…";
      searchBtn.disabled    = true;

      try {
        const { lat, lng } = await searchPlace(query);
        // Pan to the result — user then clicks to drop waypoints there
        journalMap.setView([lat, lng], 12, { animate: true });
      } catch (err) {
        alert(err.message || "Location not found. Try a different search.");
      } finally {
        searchBtn.textContent = "Search";
        searchBtn.disabled    = false;
      }
    };

    searchBtn.addEventListener("click", doSearch);

    document.getElementById("placeSearch")
      ?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); doSearch(); }
      });
  }
});

/* ══════════════════════════ FORM SUBMISSION ══════════════════════════ */

const form = document.getElementById("journalForm");

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  setSubmitLoading(true);

  try {
    /* ── Re-verify auth before submitting ─────────────────────────── */
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      alert("You must be logged in to save a journal.");
      window.location.href = "login.html";
      return;
    }

    /* ── Get Supabase session token for backend auth header ──────── */
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;

    /* ── Build FormData ───────────────────────────────────────────── */
    const formData = new FormData();

    // Core fields
    formData.append("title",       document.getElementById("title").value.trim());
    formData.append("date",        document.getElementById("date").value);
    formData.append("narrative",   document.getElementById("narrative").value);
    formData.append("transport",   document.getElementById("transport").value);
    formData.append("restaurants", document.getElementById("restaurants").value);
    formData.append("budget",      document.getElementById("budget").value);
    formData.append("packing",     document.getElementById("packing").value);
    formData.append("safety",      document.getElementById("safety").value);
    formData.append("customs",     document.getElementById("customs").value);

    // ── USER EMAIL (Part 3: Supabase email integration) ────────────
    // Attach the authenticated user's email to the journal entry.
    // This is set both from the hidden input (set by showEmailBadge)
    // and directly from the Supabase user object as a fallback.
    formData.append("user_email", user.email);

    // Path coordinates (JSON array of {lat, lng} objects)
    formData.append("pathData", document.getElementById("pathData").value || "[]");

    // Legacy single-point coords (last waypoint)
    formData.append("lat", document.getElementById("lat").value || "");
    formData.append("lng", document.getElementById("lng").value || "");

    // ── Image file uploads ─────────────────────────────────────────
    const narrativeFiles = document.getElementById("narrativeImages")?.files ?? [];
    for (const file of narrativeFiles) formData.append("narrativeImages", file);

    const hotelFiles = document.getElementById("hotelImages")?.files ?? [];
    for (const file of hotelFiles) formData.append("hotelImages", file);

    const safetyFiles = document.getElementById("safetyImages")?.files ?? [];
    for (const file of safetyFiles) formData.append("safetyImages", file);

    const generalFiles = document.getElementById("images")?.files ?? [];
    for (const file of generalFiles) formData.append("images", file);

    /* ── POST to backend ──────────────────────────────────────────── */
    const response = await fetch("http://localhost:5000/api/journals", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        // Note: do NOT set Content-Type manually with FormData —
        // the browser sets it correctly with the boundary.
      },
      body: formData,
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.message || `Server error: ${response.status}`);
    }

    /* ── Success ──────────────────────────────────────────────────── */
    alert("✅ Journal saved successfully!");
    form.reset();

    // Reset path counter and hidden fields
    document.getElementById("pathData").value = "";
    document.getElementById("lat").value      = "";
    document.getElementById("lng").value      = "";
    updateCounter(0);

  } catch (err) {
    console.error("[journal] Submit failed:", err);
    alert(`❌ Failed to save journal: ${err.message}`);
  } finally {
    setSubmitLoading(false);
  }
});
