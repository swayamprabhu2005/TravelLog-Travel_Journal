import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

/* ===================== SUPABASE ===================== */
const SUPABASE_URL = "https://fcsluskaefealubitbeq.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjc2x1c2thZWZlYWx1Yml0YmVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYyMjQ5NzUsImV4cCI6MjA4MTgwMDk3NX0.k9EWx5naoOqPlMzvUfFf6dqu31HFLa0xOnj79TZJJdA";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let isLoggedIn = false;
let currentUser = null;

/* ===================== STYLE INJECTION ===================== */
(function injectAuthStyles() {
  if (document.getElementById("auth-inline-styles")) return;

  const style = document.createElement("style");
  style.id = "auth-inline-styles";
  style.textContent = `
    .user-menu {
      position: relative;
      display: inline-block;
    }

    .user-trigger {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow:
        0 0 0 2px rgba(255,255,255,0.15),
        0 6px 20px rgba(0,0,0,0.25);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .user-trigger:hover {
      transform: scale(1.05);
      box-shadow:
        0 0 0 2px rgba(56,189,248,0.4),
        0 8px 24px rgba(0,0,0,0.35);
    }

    .avatar-fallback {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 700;
      font-size: 15px;
      letter-spacing: 0.5px;
    }

    /* ── Glassmorphism Dropdown ── */
    .user-dropdown {
      position: absolute;
      right: 0;
      top: calc(100% + 12px);
      background: rgba(15,23,42,0.88);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(56,189,248,0.2);
      min-width: 230px;
      padding: 14px;
      border-radius: 16px;
      box-shadow:
        0 16px 48px rgba(0,0,0,0.55),
        0 0 0 1px rgba(255,255,255,0.04),
        inset 0 1px 0 rgba(255,255,255,0.06);
      z-index: 2000;
      visibility: hidden;
      opacity: 0;
      pointer-events: none;
      transform: translateY(-6px) scale(0.97);
      transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s;
      font-family: "Poppins", "Segoe UI", sans-serif;
    }

    .user-dropdown.open {
      visibility: visible;
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }

    .dropdown-head {
      display: flex;
      gap: 12px;
      align-items: center;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      margin-bottom: 12px;
    }

    .dropdown-avatar {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      color: white;
      font-size: 18px;
      flex-shrink: 0;
    }

    .dropdown-info .dropdown-name {
      font-size: 14px;
      color: #e2e8f0;
      font-weight: 600;
    }

    .dropdown-info .dropdown-email {
      font-size: 12px;
      color: #64748b;
      margin-top: 3px;
    }

    .dropdown-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .logout-btn {
      background: rgba(248,113,113,0.12);
      color: #f87171;
      border: 1px solid rgba(248,113,113,0.25);
      padding: 9px 14px;
      border-radius: 10px;
      cursor: pointer;
      font-weight: 600;
      font-size: 13px;
      font-family: "Poppins", "Segoe UI", sans-serif;
      width: 100%;
      text-align: left;
      transition: background 0.2s, border-color 0.2s;
    }

    .logout-btn:hover {
      background: rgba(248,113,113,0.22);
      border-color: rgba(248,113,113,0.45);
    }

  `;
  document.head.appendChild(style);
})();

/* ===================== HELPERS ===================== */
function pickColorFromString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const group = Math.abs(hash) % 3;

  switch (group) {
    case 0:
      return `hsl(${20 + (hash % 20)}, 85%, 60%)`;
    case 1:
      return `hsl(${220 + (hash % 40)}, 60%, 55%)`;
    case 2:
      return `hsl(${40 + (hash % 10)}, 55%, 55%)`;
    default:
      return `hsl(200, 50%, 60%)`;
  }
}

function getDisplayName(user) {
  const meta = user?.user_metadata || {};
  return meta.full_name || meta.name || user.email?.split("@")[0] || "User";
}

function createAvatarHtml(user, size = 34) {
  const name = getDisplayName(user);
  const letter = name[0].toUpperCase();
  const bg = pickColorFromString(name);

  return `
    <div class="avatar-fallback" style="background:${bg}; width:${size}px; height:${size}px;">
      ${letter}
    </div>
  `;
}

/* ===================== NAV STATE ===================== */
function applyNavState(user) {
  const loginBtnEl = document.querySelector(".login-btn");
  const logoEl     = document.querySelector(".logo");
  const isDashboard = document.body.dataset.page === "dashboard";


  /* ── Login button / avatar ───────────────────────────────────── */
  if (!loginBtnEl) return;
  const navLinks = document.querySelectorAll(".nav-links a");

  navLinks.forEach((link) => {
    if (!link.dataset.guardAttached) {
      link.addEventListener("click", (e) => {
        if (!user) {
          e.preventDefault();
          window.location.href = "login.html";
        }
      });
      link.dataset.guardAttached = "true";
    }
  });

  const newBtn = loginBtnEl.cloneNode(false);
  loginBtnEl.parentNode.replaceChild(newBtn, loginBtnEl);

  if (user) {
    isLoggedIn  = true;
    currentUser = user;

    const name  = getDisplayName(user);
    const email = user.email;
    const dest  = "dashboard.html";
    const tip   = isDashboard ? "Account & Logout" : "Open Dashboard";

    // Strip the gradient-pill styling — avatar is its own element
    newBtn.removeAttribute("href");
    newBtn.style.cssText = "background:none;padding:0;box-shadow:none;border:none;display:inline-flex;align-items:center;cursor:pointer;";

    newBtn.innerHTML = `
      <div class="user-menu" id="avatarMenuWrap">
        <div class="user-trigger" id="avatarTrigger" title="${tip}">
          ${createAvatarHtml(user)}
        </div>
        
        <div class="user-dropdown" id="userDropdown">
          <div class="dropdown-head">
            <div class="dropdown-avatar" style="background:${pickColorFromString(name)}">
              ${name[0].toUpperCase()}
            </div>
            <div class="dropdown-info">
              <div class="dropdown-name">${name}</div>
              <div class="dropdown-email">${email}</div>
            </div>
          </div>
          <div class="dropdown-actions">
            <button class="logout-btn" id="avatarLogoutBtn">🚪 Logout</button>
          </div>
        </div>
      </div>
    `;

    const trigger  = newBtn.querySelector("#avatarTrigger");
    const dropdown = newBtn.querySelector("#userDropdown");
    const logoutBtn = newBtn.querySelector("#avatarLogoutBtn");

    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isDashboard) {
        dropdown.classList.toggle("open");
      } else {
        window.location.href = dest;
      }
    });

    // Logout
    logoutBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      logoutBtn.textContent = "Signing out…";
      logoutBtn.disabled = true;
      await supabase.auth.signOut();
      window.location.href = "index.html";
    });

    // Close on outside click
    dropdown.addEventListener("click", (e) => e.stopPropagation());
    
    // Deduplicate close listener across multiple applies
    if (window._tl_closeAvatarDropdown) {
      document.removeEventListener("click", window._tl_closeAvatarDropdown);
    }
    window._tl_closeAvatarDropdown = (e) => {
      // Don't close if clicking trigger itself
      if (!newBtn.contains(e.target)) {
        dropdown.classList.remove("open");
      }
    };
    document.addEventListener("click", window._tl_closeAvatarDropdown);

  } else {
    isLoggedIn  = false;
    currentUser = null;
    newBtn.textContent = "Login";
    newBtn.href = "login.html";
  }
}

/* ===================== AUTH STATE ===================== */
async function refreshAuthState() {
  const { data } = await supabase.auth.getUser();
  applyNavState(data?.user ?? null);
}

function subscribeAuthChanges() {
  supabase.auth.onAuthStateChange((_event, session) => {
    applyNavState(session?.user ?? null);
  });
}

/* ===================== INIT ===================== */
document.addEventListener("DOMContentLoaded", async () => {
  await refreshAuthState();
  subscribeAuthChanges();
});

export { supabase, createAvatarHtml };
