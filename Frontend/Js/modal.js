/**
 * modal.js — Reusable modal overlay component for TravelLog
 * Replaces browser-native prompt/alert with beautiful glassmorphism modals.
 *
 * Exports:
 *   showCreateRoomModal(onConfirm)   – Room-name input modal
 *   showConfirmModal(msg, onConfirm) – Confirmation modal (replaces confirm())
 *   closeModal()                     – Programmatically close active modal
 */

// ─── Inject modal styles once ────────────────────────────────────────────────
(function injectModalStyles() {
  if (document.getElementById("tl-modal-styles")) return;
  const style = document.createElement("style");
  style.id = "tl-modal-styles";
  style.textContent = `
    /* ── Modal Backdrop ─────────────────────────────────────────── */
    .tl-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      padding: 20px;
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    .tl-modal-backdrop.visible { opacity: 1; }

    /* ── Modal Card ─────────────────────────────────────────────── */
    .tl-modal-card {
      background: linear-gradient(145deg, rgba(15,23,42,0.95), rgba(2,6,23,0.98));
      border: 1px solid rgba(56,189,248,0.2);
      border-radius: 20px;
      padding: 36px 32px;
      width: 100%;
      max-width: 440px;
      box-shadow:
        0 24px 64px rgba(0,0,0,0.6),
        0 0 0 1px rgba(255,255,255,0.04),
        inset 0 1px 0 rgba(255,255,255,0.06);
      transform: scale(0.92) translateY(12px);
      transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1), opacity 0.25s ease;
      opacity: 0;
      font-family: "Poppins", "Segoe UI", sans-serif;
    }
    .tl-modal-backdrop.visible .tl-modal-card {
      transform: scale(1) translateY(0);
      opacity: 1;
    }

    /* ── Modal Header ───────────────────────────────────────────── */
    .tl-modal-icon {
      width: 52px; height: 52px;
      border-radius: 14px;
      background: linear-gradient(135deg, rgba(56,189,248,0.15), rgba(34,197,94,0.15));
      border: 1px solid rgba(56,189,248,0.25);
      display: flex; align-items: center; justify-content: center;
      font-size: 24px;
      margin-bottom: 18px;
    }
    .tl-modal-title {
      font-size: 20px;
      font-weight: 700;
      color: #e2e8f0;
      margin-bottom: 6px;
      letter-spacing: -0.3px;
    }
    .tl-modal-subtitle {
      font-size: 13px;
      color: #64748b;
      margin-bottom: 24px;
      line-height: 1.5;
    }

    /* ── Input ──────────────────────────────────────────────────── */
    .tl-modal-input-wrap { position: relative; margin-bottom: 8px; }
    .tl-modal-input {
      width: 100%;
      padding: 13px 18px;
      border-radius: 12px;
      border: 1.5px solid rgba(255,255,255,0.1);
      background: rgba(255,255,255,0.04);
      color: #e2e8f0;
      font-family: "Poppins", "Segoe UI", sans-serif;
      font-size: 14px;
      outline: none;
      transition: border-color 0.25s, box-shadow 0.25s;
    }
    .tl-modal-input::placeholder { color: #475569; }
    .tl-modal-input:focus {
      border-color: #38bdf8;
      box-shadow: 0 0 0 3px rgba(56,189,248,0.15);
    }
    .tl-modal-input.error {
      border-color: #f87171;
      box-shadow: 0 0 0 3px rgba(248,113,113,0.15);
    }

    /* ── Inline Error ───────────────────────────────────────────── */
    .tl-modal-error {
      font-size: 12px;
      color: #f87171;
      margin-bottom: 18px;
      min-height: 18px;
      display: flex;
      align-items: center;
      gap: 6px;
      opacity: 0;
      transform: translateY(-4px);
      transition: opacity 0.2s, transform 0.2s;
    }
    .tl-modal-error.show {
      opacity: 1;
      transform: translateY(0);
    }

    /* ── Buttons ────────────────────────────────────────────────── */
    .tl-modal-actions {
      display: flex;
      gap: 12px;
      margin-top: 4px;
    }
    .tl-modal-btn {
      flex: 1;
      padding: 12px;
      border-radius: 12px;
      border: none;
      font-family: "Poppins", "Segoe UI", sans-serif;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s, box-shadow 0.15s, background 0.2s;
    }
    .tl-modal-btn-primary {
      background: linear-gradient(135deg, #38bdf8, #22c55e);
      color: #020617;
      box-shadow: 0 4px 16px rgba(56,189,248,0.3);
    }
    .tl-modal-btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(34,197,94,0.4);
    }
    .tl-modal-btn-primary:active { transform: translateY(0); }
    .tl-modal-btn-secondary {
      background: rgba(255,255,255,0.06);
      color: #94a3b8;
      border: 1px solid rgba(255,255,255,0.1);
    }
    .tl-modal-btn-secondary:hover {
      background: rgba(255,255,255,0.10);
      color: #e2e8f0;
    }

    /* ── Confirm Modal Text ─────────────────────────────────────── */
    .tl-modal-confirm-msg {
      color: #94a3b8;
      font-size: 14px;
      line-height: 1.7;
      margin-bottom: 24px;
    }
  `;
  document.head.appendChild(style);
})();

// ─── Internal state ──────────────────────────────────────────────────────────
let _activeBackdrop = null;

/** Remove any currently open modal */
export function closeModal() {
  if (!_activeBackdrop) return;
  _activeBackdrop.classList.remove("visible");
  _activeBackdrop.addEventListener("transitionend", () => {
    _activeBackdrop?.remove();
    _activeBackdrop = null;
  }, { once: true });
}

/** Build and mount the backdrop/card DOM */
function _buildModal(contentHTML) {
  closeModal(); // close any existing one

  const backdrop = document.createElement("div");
  backdrop.className = "tl-modal-backdrop";
  backdrop.innerHTML = `<div class="tl-modal-card">${contentHTML}</div>`;

  // Click outside to close
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  // ESC to close
  const escHandler = (e) => { if (e.key === "Escape") { closeModal(); document.removeEventListener("keydown", escHandler); } };
  document.addEventListener("keydown", escHandler);

  document.body.appendChild(backdrop);
  _activeBackdrop = backdrop;

  // Animate in (rAF ensures paint before class add)
  requestAnimationFrame(() => requestAnimationFrame(() => backdrop.classList.add("visible")));

  return backdrop;
}

// ─── Create Room Modal ───────────────────────────────────────────────────────
/**
 * Shows a modal for creating a new chat room.
 * @param {(roomName: string) => void} onConfirm - Called with the room name
 */
export function showCreateRoomModal(onConfirm) {
  const html = `
    <div class="tl-modal-icon">🏕️</div>
    <div class="tl-modal-title">Create Room</div>
    <div class="tl-modal-subtitle">Start a new travel chat room and invite explorers.</div>
    <div class="tl-modal-input-wrap">
      <input
        id="tlModalRoomInput"
        class="tl-modal-input"
        type="text"
        placeholder="e.g. Goa Road Trip 2026"
        maxlength="60"
        autocomplete="off"
      />
    </div>
    <div class="tl-modal-error" id="tlModalError">⚠ Room name cannot be empty.</div>
    <div class="tl-modal-actions">
      <button class="tl-modal-btn tl-modal-btn-secondary" id="tlModalCancel">Cancel</button>
      <button class="tl-modal-btn tl-modal-btn-primary" id="tlModalCreate">Create Room</button>
    </div>
  `;

  const backdrop = _buildModal(html);

  // Focus input after animation
  setTimeout(() => document.getElementById("tlModalRoomInput")?.focus(), 280);

  // Cancel
  backdrop.querySelector("#tlModalCancel").addEventListener("click", closeModal);

  // Confirm
  const confirm = () => {
    const input = document.getElementById("tlModalRoomInput");
    const errorEl = document.getElementById("tlModalError");
    const val = input.value.trim();

    if (!val) {
      input.classList.add("error");
      errorEl.classList.add("show");
      input.focus();
      setTimeout(() => { input.classList.remove("error"); errorEl.classList.remove("show"); }, 2500);
      return;
    }

    closeModal();
    onConfirm(val);
  };

  backdrop.querySelector("#tlModalCreate").addEventListener("click", confirm);

  // Enter key submits
  document.getElementById("tlModalRoomInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") confirm();
  });
}

// ─── Confirm Modal (replaces window.confirm) ─────────────────────────────────
/**
 * @param {string} message
 * @param {string} icon
 * @param {() => void} onConfirm
 */
export function showConfirmModal(message, icon = "❓", onConfirm) {
  const html = `
    <div class="tl-modal-icon">${icon}</div>
    <div class="tl-modal-title">Confirm Action</div>
    <div class="tl-modal-confirm-msg">${message}</div>
    <div class="tl-modal-actions">
      <button class="tl-modal-btn tl-modal-btn-secondary" id="tlConfirmNo">Cancel</button>
      <button class="tl-modal-btn tl-modal-btn-primary" id="tlConfirmYes">Confirm</button>
    </div>
  `;

  const backdrop = _buildModal(html);

  backdrop.querySelector("#tlConfirmNo").addEventListener("click", closeModal);
  backdrop.querySelector("#tlConfirmYes").addEventListener("click", () => {
    closeModal();
    onConfirm();
  });
}
