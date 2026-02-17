import { supabase, createAvatarHtml } from "./auth.js";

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
  const list = document.getElementById("roomList");
  list.innerHTML = "";
  rooms.forEach(room => {
    const li = document.createElement("li");
    li.innerHTML = `
      <strong>${room.name}</strong>
      <button onclick="requestJoin('${room.name}')">Join</button>
    `;
    list.appendChild(li);
  });
});

/* ================= CREATE ROOM ================= */
window.createRoom = () => {
  const name = prompt("Room name:");
  if (!name) return;

  socket.emit("createRoom", {
    roomName: name,
    userId: currentUser.id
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
  if (confirm(`Someone wants to join "${roomName}". Allow?`)) {
    socket.emit("approveJoin", { roomName, requesterId });
  }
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
    senderName: currentUser.email.split("@")[0], // 👈 KEY FIX
    message: input.value
  });

  input.value = "";
};

/* ================= RECEIVE MESSAGE ================= */
socket.on("roomMessage", (msg) => {
  if (msg.receiver === currentRoom) {
    renderMessage(msg);
  }
});

/* ================= RENDER MESSAGE ================= */
function renderMessage(msg) {
  const box = document.getElementById("messages");
  const isSelf = msg.senderId === currentUser.id;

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
  document.getElementById("roomView").style.display = "none";
  document.getElementById("chatView").style.display = "block";
}

window.exitRoom = () => {
  document.getElementById("chatView").style.display = "none";
  document.getElementById("roomView").style.display = "block";
};
