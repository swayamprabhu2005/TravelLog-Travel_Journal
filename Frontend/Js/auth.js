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
        0 0 0 2px rgba(255,255,255,0.3),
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

    .user-dropdown {
      position: absolute;
      right: 0;
      top: calc(100% + 10px);
      background: #ffffff;
      color: #333;
      min-width: 220px;
      padding: 12px;
      border-radius: 12px;
      box-shadow: 0 10px 35px rgba(0,0,0,0.18);
      z-index: 2000;
      display: none;
    }

    .dropdown-head {
      display: flex;
      gap: 12px;
      align-items: center;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(0,0,0,0.08);
    }

    .dropdown-avatar {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      color: white;
    }

    .dropdown-info .dropdown-name {
      font-size: 0.95rem;
      color: #d81b60;
      font-weight: 600;
    }

    .dropdown-info .dropdown-email {
      font-size: 0.85rem;
      color: #666;
      margin-top: 4px;
    }

    .dropdown-actions {
      margin-top: 12px;
      display: flex;
      justify-content: flex-end;
    }

    .logout-btn {
      background: #d81b60;
      color: #fff;
      border: none;
      padding: 8px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
    }

    .logout-btn:hover {
      background: #ad1457;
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
  newBtn.className = loginBtnEl.className;
  loginBtnEl.parentNode.replaceChild(newBtn, loginBtnEl);

  if (user) {
    isLoggedIn = true;
    currentUser = user;

    const name = getDisplayName(user);
    const email = user.email;

    newBtn.href = "#";
    newBtn.innerHTML = `
      <div class="user-menu">
        <div class="user-trigger">
          ${createAvatarHtml(user)}
        </div>

        <div class="user-dropdown">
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
            <button class="logout-btn">Logout</button>
          </div>
        </div>
      </div>
    `;

    const trigger = newBtn.querySelector(".user-trigger");
    const dropdown = newBtn.querySelector(".user-dropdown");

    // LEFT CLICK → DASHBOARD
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = "dashboard.html";
    });

    // RIGHT CLICK → DROPDOWN
    trigger.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      dropdown.style.display =
        dropdown.style.display === "block" ? "none" : "block";
    });

    // LOGOUT
    dropdown
      .querySelector(".logout-btn")
      .addEventListener("click", async () => {
        await supabase.auth.signOut();
        window.location.href = "index.html";
      });

    // CLOSE DROPDOWN ON OUTSIDE CLICK
    document.addEventListener("click", (e) => {
      if (!newBtn.contains(e.target)) {
        dropdown.style.display = "none";
      }
    });
  } else {
    isLoggedIn = false;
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
