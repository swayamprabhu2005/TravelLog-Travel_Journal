import { supabase, createAvatarHtml } from "./auth.js";
import { showCreateRoomModal, showConfirmModal } from "./modal.js";

const socket = io("http://localhost:5000");

let currentUser = null;
let currentRoom = null;

/* ================= INIT ================= */
async function init() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return;

  currentUser = data.user;

  socket.emit("registerUser", currentUser.id);
  socket.emit("getAllRooms");
}
init();

/* ================= ROOM LIST ================= */
socket.on("roomList", (rooms) => {
  const grid = document.getElementById("roomList");
  grid.innerHTML = "";

  const emptyState = document.getElementById("emptyState");

  if (rooms.length === 0) {
    if (emptyState) grid.appendChild(emptyState);
    return;
  }

  rooms.forEach((room, idx) => {
    const card = document.createElement("div");
    card.className = "room-card";
    card.innerHTML = `
      <div class="room-card-info">
        <span class="room-card-name">💬 ${room.name}</span>
        <span class="room-card-meta">Room #${idx + 1} · Public</span>
      </div>
      <button class="room-join-btn" onclick="requestJoin('${room.name}')">Join →</button>
    `;
    grid.appendChild(card);
  });
});

/* ================= CREATE ROOM ================= */
window.createRoom = () => {
  showCreateRoomModal((name) => {
    socket.emit("createRoom", {
      roomName: name,
      userId: currentUser.id
    });
  });
};

/* ================= REQUEST JOIN ================= */
window.requestJoin = (roomName) => {
  socket.emit("requestJoin", {
    roomName,
    userId: currentUser.id
  });
};

/* ================= JOIN REQUEST ================= */
socket.on("joinRequest", ({ roomName, requesterId }) => {
  showConfirmModal(
    `Someone wants to join <strong>"${roomName}"</strong>. Do you want to allow them in?`,
    "🚪",
    () => {
      socket.emit("approveJoin", { roomName, requesterId });
    }
  );
});

/* ================= ROOM JOINED ================= */
socket.on("roomJoined", (roomName) => {
  currentRoom = roomName;
  enterRoom();
});

/* ================= LOAD MESSAGES ================= */
socket.on("loadMessages", (messages) => {
  const box = document.getElementById("messages");
  box.innerHTML = "";
  messages.forEach(renderMessage);
});

/* ================= SEND MESSAGE ================= */
window.sendMessage = () => {
  const input = document.getElementById("messageInput");
  if (!input.value.trim()) return;

  socket.emit("roomMessage", {
    room: currentRoom,
    senderId: currentUser.id,
    senderName: currentUser.email.split("@")[0],
    message: input.value
  });

  input.value = "";
};

/* ─── Send on Enter key ─── */
document.getElementById("messageInput")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    window.sendMessage();
  }
});

/* ================= RECEIVE MESSAGE ================= */
socket.on("roomMessage", (msg) => {
  if (msg.receiver === currentRoom) {
    renderMessage(msg);
  }
});

/* ================= RENDER MESSAGE ================= */
function renderMessage(msg) {
  const box = document.getElementById("messages");
  const isSelf = msg.senderId === currentUser?.id;

  const wrapper = document.createElement("div");
  wrapper.className = `message ${isSelf ? "self" : "other"}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.innerHTML = createAvatarHtml(
    { email: msg.senderName + "@chat.app" },
    32
  );

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = msg.content;

  if (isSelf) {
    wrapper.appendChild(bubble);
    wrapper.appendChild(avatar);
  } else {
    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
  }

  box.appendChild(wrapper);
  box.scrollTop = box.scrollHeight;
}

/* ================= VIEW CONTROL ================= */
function enterRoom() {
  document.getElementById("chatRoomName").textContent = currentRoom;
  document.getElementById("roomView").style.display = "none";
  document.getElementById("chatView").style.display = "block";
}

window.exitRoom = () => {
  document.getElementById("chatView").style.display = "none";
  document.getElementById("roomView").style.display = "block";
  currentRoom = null;
};
