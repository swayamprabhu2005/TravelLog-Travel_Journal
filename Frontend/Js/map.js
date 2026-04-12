/**
 * map.js — Shared Leaflet.js map utilities for TravelLog
 * Uses free OpenStreetMap tiles. No paid API keys required.
 *
 * Exports:
 *   initHomeMap()         – Home page: geolocation marker + scroll fix
 *   initJournalMap(opts)  – Journal page: path-tracking system
 *   searchPlace(query)    – Nominatim geocoder (free, no key)
 */

// ─────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────

const DEFAULT_LAT  = 15.2993;
const DEFAULT_LNG  = 74.124;
const DEFAULT_ZOOM = 5;

const OSM_TILE_URL    = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const _initialisedMaps = new Set();

// ─────────────────────────────────────────────────────────────────────
// INTERNAL HELPERS
// ─────────────────────────────────────────────────────────────────────

function buildTileLayer() {
  return L.tileLayer(OSM_TILE_URL, { attribution: OSM_ATTRIBUTION, maxZoom: 19 });
}

function makeIcon(cssClass) {
  return L.divIcon({
    className: "",
    html: `<div class="tl-marker-pin ${cssClass}"><span class="tl-marker-dot"></span></div>`,
    iconSize:    [30, 42],
    iconAnchor:  [15, 42],
    popupAnchor: [0, -44],
  });
}

// ─────────────────────────────────────────────────────────────────────
// HOME MAP  (#homeMap)
// ─────────────────────────────────────────────────────────────────────

export function initHomeMap() {
  const containerId = "homeMap";
  if (_initialisedMaps.has(containerId)) return;
  _initialisedMaps.add(containerId);

  const container = document.getElementById(containerId);
  if (!container) return;

  // ── Create map with scrollWheelZoom DISABLED by default ──────────
  const map = L.map(containerId, {
    center:          [DEFAULT_LAT, DEFAULT_LNG],
    zoom:            5,
    zoomControl:     true,
    scrollWheelZoom: false,   // 🔒 disabled until user clicks map
  });
  buildTileLayer().addTo(map);

  // ── Scroll-wheel interaction hint overlay ─────────────────────────
  // Append to .map-card (parent) so overflow:hidden on map-card doesn't clip it
  const mapCard = container.closest(".map-card") || container.parentElement;
  const hintEl = document.createElement("div");
  hintEl.className = "map-scroll-hint";
  hintEl.textContent = "🖱️ Click to interact with map";
  mapCard.style.position = "relative"; // ensure positioning context
  mapCard.appendChild(hintEl);

  // ── Enable zoom on click, disable on mouse-leave ──────────────────
  map.on("click", () => {
    map.scrollWheelZoom.enable();
    hintEl.classList.add("hidden");
  });

  map.on("mouseout", () => {
    map.scrollWheelZoom.disable();
    hintEl.classList.remove("hidden");
  });

  // ── Geolocation ───────────────────────────────────────────────────
  const homeIcon = makeIcon("home-pin");
  let locationMarker = null;

  function placeHomeMarker(lat, lng, label = "📍 You are here") {
    if (locationMarker) {
      locationMarker.setLatLng([lat, lng]);
    } else {
      locationMarker = L.marker([lat, lng], { icon: homeIcon })
        .addTo(map)
        .bindPopup(label)
        .openPopup();
    }
    map.setView([lat, lng], 13, { animate: true });
  }

  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => placeHomeMarker(pos.coords.latitude, pos.coords.longitude),
      ()    => placeHomeMarker(DEFAULT_LAT, DEFAULT_LNG, "📍 Default: Goa, India"),
      { timeout: 8000 }
    );
  } else {
    placeHomeMarker(DEFAULT_LAT, DEFAULT_LNG, "📍 Default: Goa, India");
  }

  return map;
}

// ─────────────────────────────────────────────────────────────────────
// JOURNAL MAP  (#journalMap)
// ─────────────────────────────────────────────────────────────────────

export function initJournalMap({ existingPath = [], onPathChange = null } = {}) {
  const containerId = "journalMap";
  if (_initialisedMaps.has(containerId)) return;
  _initialisedMaps.add(containerId);

  const container = document.getElementById(containerId);
  if (!container) return;

  const map = L.map(containerId, {
    center:      [DEFAULT_LAT, DEFAULT_LNG],
    zoom:        DEFAULT_ZOOM,
    zoomControl: true,
  });
  buildTileLayer().addTo(map);

  const startIcon = makeIcon("start-pin");
  const endIcon   = makeIcon("end-pin");
  const midIcon   = makeIcon("mid-pin");

  let path     = [];
  let markers  = [];
  let polyline = null;

  // ── Instruction overlay ──────────────────────────────────────────
  const overlayEl = document.createElement("div");
  overlayEl.className = "map-instruction-overlay";
  overlayEl.innerHTML = `<span>🗺️ Click on the map to add travel waypoints</span>`;
  container.appendChild(overlayEl);

  map.once("click", () => {
    overlayEl.style.opacity = "0";
    setTimeout(() => overlayEl.remove(), 400);
  });

  // ── Redraw ───────────────────────────────────────────────────────
  function redraw() {
    markers.forEach((m) => map.removeLayer(m));
    markers = [];
    if (polyline) { map.removeLayer(polyline); polyline = null; }

    if (path.length === 0) return;

    path.forEach((pt, i) => {
      const isStart = i === 0;
      const isEnd   = i === path.length - 1 && path.length > 1;
      const icon    = isStart ? startIcon : isEnd ? endIcon : midIcon;

      const label = isStart
        ? `🟢 Start — Lat: ${pt.lat.toFixed(5)}, Lng: ${pt.lng.toFixed(5)}`
        : isEnd
        ? `🔴 End — Lat: ${pt.lat.toFixed(5)}, Lng: ${pt.lng.toFixed(5)}`
        : `📍 Stop ${i + 1} — Lat: ${pt.lat.toFixed(5)}, Lng: ${pt.lng.toFixed(5)}`;

      const m = L.marker([pt.lat, pt.lng], { icon })
        .addTo(map)
        .bindPopup(label);

      m.on("mouseover", () => m.openPopup());
      markers.push(m);
    });

    if (path.length > 1) {
      polyline = L.polyline(
        path.map((p) => [p.lat, p.lng]),
        { color: "#38bdf8", weight: 3.5, opacity: 0.85, dashArray: "6 4" }
      ).addTo(map);

      map.fitBounds(polyline.getBounds(), { padding: [40, 40], animate: true });
    }

    if (onPathChange) onPathChange([...path]);
  }

  function addPoint(lat, lng) {
    path.push({ lat, lng });
    redraw();
    writeLastCoords(lat, lng);
  }

  function undoLast() {
    if (path.length === 0) return;
    path.pop();
    redraw();
    if (path.length > 0) {
      const last = path[path.length - 1];
      writeLastCoords(last.lat, last.lng);
    } else {
      writeLastCoords("", "");
    }
  }

  function clearPath() {
    path = [];
    redraw();
    writeLastCoords("", "");
  }

  function writeLastCoords(lat, lng) {
    const latEl = document.getElementById("latInput");
    const lngEl = document.getElementById("lngInput");
    if (latEl) latEl.value = lat !== "" ? Number(lat).toFixed(6) : "";
    if (lngEl) lngEl.value = lng !== "" ? Number(lng).toFixed(6) : "";
  }

  map.on("click", (e) => addPoint(e.latlng.lat, e.latlng.lng));

  const goBtn = document.getElementById("goToCoords");
  if (goBtn) {
    goBtn.addEventListener("click", () => {
      const lat = parseFloat(document.getElementById("latInput")?.value);
      const lng = parseFloat(document.getElementById("lngInput")?.value);
      if (isNaN(lat) || isNaN(lng)) return;
      addPoint(lat, lng);
      map.setView([lat, lng], 12, { animate: true });
    });
  }

  const undoBtn = document.getElementById("undoPoint");
  if (undoBtn) undoBtn.addEventListener("click", undoLast);

  const resetBtn = document.getElementById("resetPath");
  if (resetBtn) resetBtn.addEventListener("click", clearPath);

  if (existingPath.length > 0) {
    path = existingPath.map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) }));
    redraw();
    if (path.length > 0) {
      const last = path[path.length - 1];
      writeLastCoords(last.lat, last.lng);
    }
  }

  return map;
}

// ─────────────────────────────────────────────────────────────────────
// PLACE SEARCH — free Nominatim geocoding
// ─────────────────────────────────────────────────────────────────────

export async function searchPlace(query) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("Geocoding request failed");
  const results = await res.json();
  if (!results.length) throw new Error("Location not found");
  return { lat: parseFloat(results[0].lat), lng: parseFloat(results[0].lon) };
}
