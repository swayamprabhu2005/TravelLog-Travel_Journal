/**
 * profile.js — TravelLog User Profile Handler
 * Fetches and updates profile data from MongoDB via the Backend API.
 * Linked to Supabase user via email.
 */

const API_BASE = "http://localhost:5000/api";

/* ═══════════════════════════════════════════════════════════
   FETCH PROFILE
   ═══════════════════════════════════════════════════════════ */
export async function fetchProfile(email) {
  try {
    const res = await fetch(`${API_BASE}/users/profile?email=${encodeURIComponent(email)}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/* ═══════════════════════════════════════════════════════════
   UPDATE PROFILE
   ═══════════════════════════════════════════════════════════ */
export async function updateProfile(email, data) {
  try {
    const res = await fetch(`${API_BASE}/users/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, ...data })
    });
    if (!res.ok) throw new Error("Update failed");
    return await res.json();
  } catch (err) {
    console.error("Profile update error:", err);
    return null;
  }
}

/* ═══════════════════════════════════════════════════════════
   UPLOAD PROFILE IMAGE  (base64 stored in MongoDB)
   ═══════════════════════════════════════════════════════════ */
export function readImageAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ═══════════════════════════════════════════════════════════
   RENDER PROFILE CARD
   ═══════════════════════════════════════════════════════════ */
export function renderProfileCard(profile, email) {
  const nameEl      = document.getElementById("profileName");
  const emailEl     = document.getElementById("profileEmail");
  const bioEl       = document.getElementById("profileBio");
  const locationEl  = document.getElementById("profileLocation");
  const joinedEl    = document.getElementById("profileJoined");
  const avatarEl    = document.getElementById("profileAvatar");
  const interestEl  = document.getElementById("profileInterests");
  const socialEl    = document.getElementById("profileSocial");

  const displayName = profile?.name || email?.split("@")[0] || "Traveller";

  if (nameEl)     nameEl.textContent     = displayName;
  if (emailEl)    emailEl.textContent    = email || "";
  if (bioEl)      bioEl.textContent      = profile?.bio || "Travel enthusiast 🌍";
  if (locationEl) locationEl.textContent = profile?.location || "Earth 🌐";
  if (joinedEl)   joinedEl.textContent   = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
    : "—";

  // Avatar
  if (avatarEl) {
    if (profile?.image) {
      avatarEl.innerHTML = `<img src="${profile.image}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
    } else {
      avatarEl.textContent = displayName[0].toUpperCase();
    }
  }

  // Travel interests (tags)
  if (interestEl) {
    const interests = profile?.interests || [];
    interestEl.innerHTML = interests.length
      ? interests.map(t => `<span class="interest-tag">${t}</span>`).join("")
      : `<span class="interest-tag-empty">No interests added yet</span>`;
  }

  // Social links
  if (socialEl) {
    const links = profile?.social_links || {};
    const entries = Object.entries(links).filter(([, v]) => v);
    socialEl.innerHTML = entries.length
      ? entries.map(([k, v]) => `<a href="${v}" target="_blank" class="social-link">🔗 ${k}</a>`).join("")
      : "";
  }
}

/* ═══════════════════════════════════════════════════════════
   EDIT PROFILE MODAL
   ═══════════════════════════════════════════════════════════ */
export function showEditProfileModal(currentProfile, email, onSave) {
  // Remove existing
  document.getElementById("tlProfileModal")?.remove();

  const interests = (currentProfile?.interests || []).join(", ");
  const socials   = currentProfile?.social_links || {};

  const modal = document.createElement("div");
  modal.id = "tlProfileModal";
  modal.innerHTML = `
    <div class="tl-profile-backdrop">
      <div class="tl-profile-modal-card">
        <div class="tl-profile-modal-header">
          <h2>✏️ Edit Profile</h2>
          <button class="tl-profile-modal-close" id="profileModalClose">✕</button>
        </div>

        <!-- Avatar Upload -->
        <div class="tl-profile-avatar-upload" id="avatarUploadArea">
          <div class="tl-profile-avatar-preview" id="avatarPreview">
            ${currentProfile?.image
              ? `<img src="${currentProfile.image}" alt="avatar" />`
              : `<span>${(currentProfile?.name || email || "T")[0].toUpperCase()}</span>`
            }
          </div>
          <label class="tl-profile-upload-btn" for="avatarInput">📷 Change Photo</label>
          <input type="file" id="avatarInput" accept="image/*" style="display:none" />
        </div>

        <div class="tl-profile-form">
          <div class="tl-profile-field">
            <label>Full Name</label>
            <input id="pf-name" type="text" value="${currentProfile?.name || ""}" placeholder="Your full name" />
          </div>
          <div class="tl-profile-field">
            <label>Bio / About Me</label>
            <textarea id="pf-bio" rows="3" placeholder="Tell the world about you…">${currentProfile?.bio || ""}</textarea>
          </div>
          <div class="tl-profile-field">
            <label>📍 Location</label>
            <input id="pf-location" type="text" value="${currentProfile?.location || ""}" placeholder="City, Country" />
          </div>
          <div class="tl-profile-field">
            <label>🏷 Travel Interests <small>(comma-separated)</small></label>
            <input id="pf-interests" type="text" value="${interests}" placeholder="Hiking, Beaches, Food Tours…" />
          </div>
          <div class="tl-profile-field">
            <label>🔗 Instagram</label>
            <input id="pf-instagram" type="url" value="${socials.instagram || ""}" placeholder="https://instagram.com/yourusername" />
          </div>
          <div class="tl-profile-field">
            <label>🔗 Twitter / X</label>
            <input id="pf-twitter" type="url" value="${socials.twitter || ""}" placeholder="https://twitter.com/yourusername" />
          </div>
        </div>

        <div class="tl-profile-modal-actions">
          <button class="tl-profile-btn-cancel" id="profileCancelBtn">Cancel</button>
          <button class="tl-profile-btn-save" id="profileSaveBtn">💾 Save Profile</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Animate in
  requestAnimationFrame(() => requestAnimationFrame(() => {
    modal.querySelector(".tl-profile-backdrop").classList.add("visible");
  }));

  // Avatar preview on file select
  let newImageBase64 = null;
  document.getElementById("avatarInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    newImageBase64 = await readImageAsBase64(file);  // already in module scope
    const preview = document.getElementById("avatarPreview");
    preview.innerHTML = `<img src="${newImageBase64}" alt="avatar" />`;
  });

  // Close handlers
  const closeModal = () => modal.remove();
  document.getElementById("profileModalClose").addEventListener("click", closeModal);
  document.getElementById("profileCancelBtn").addEventListener("click", closeModal);
  modal.querySelector(".tl-profile-backdrop").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.addEventListener("keydown", function esc(e) {
    if (e.key === "Escape") { closeModal(); document.removeEventListener("keydown", esc); }
  });

  // Save
  document.getElementById("profileSaveBtn").addEventListener("click", async () => {
    const btn = document.getElementById("profileSaveBtn");
    btn.disabled = true;
    btn.textContent = "Saving…";

    const interestRaw = document.getElementById("pf-interests").value;
    const interestArr = interestRaw
      .split(",")
      .map(s => s.trim())
      .filter(Boolean);

    const data = {
      name:      document.getElementById("pf-name").value.trim(),
      bio:       document.getElementById("pf-bio").value.trim(),
      location:  document.getElementById("pf-location").value.trim(),
      interests: interestArr,
      social_links: {
        instagram: document.getElementById("pf-instagram").value.trim(),
        twitter:   document.getElementById("pf-twitter").value.trim()
      }
    };
    if (newImageBase64) data.image = newImageBase64;

    const saved = await onSave(data);
    if (saved) {
      closeModal();
    } else {
      btn.disabled = false;
      btn.textContent = "💾 Save Profile";
    }
  });
}
