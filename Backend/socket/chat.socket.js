const Room = require("../models/Room");
const Message = require("../models/Message");

const userSocketMap = new Map(); // userId → socketId

module.exports = (io) => {
  io.on("connection", (socket) => {

    /* ---------------- REGISTER USER ---------------- */
    socket.on("registerUser", (userId) => {
      userSocketMap.set(userId, socket.id);
    });

    /* ---------------- GET ROOMS ---------------- */
    socket.on("getAllRooms", async () => {
      try {
        const rooms = await Room.find().sort({ createdAt: -1 });
        socket.emit("roomList", rooms);
      } catch (err) {
        console.error("Socket getAllRooms error:", err);
      }
    });

    /* ---------------- CREATE ROOM ---------------- */
    socket.on("createRoom", async ({ roomName, userId }) => {
      try {
        if (!roomName || !userId) return;
        const normalizedRoom = roomName.trim();
        if (await Room.findOne({ name: normalizedRoom })) return;

        const count = await Room.countDocuments();
        if (count >= 20) {
          const oldest = await Room.findOne().sort({ createdAt: 1 });
          if (oldest) {
            await Message.deleteMany({ receiver: oldest.name });
            await Room.deleteOne({ _id: oldest._id });
          }
        }

        const room = new Room({
          name: normalizedRoom,
          ownerId: userId,
          members: [userId]
        });

        await room.save();

        socket.join(normalizedRoom);
        socket.emit("roomJoined", normalizedRoom);
        
        const messages = await Message.find({ receiver: normalizedRoom }).sort({ createdAt: 1 });
        socket.emit("loadMessages", messages);

        // Dynamically notify all sockets that a room was created
        io.emit("roomCreated");
      } catch (err) {
        console.error("Socket createRoom error:", err);
      }
    });

    /* ---------------- REQUEST JOIN (FIXED) ---------------- */
    socket.on("requestJoin", async ({ roomName, userId }) => {
      try {
        if (!roomName || !userId) return;
        const room = await Room.findOne({ name: roomName });
        if (!room) return;

        /* ✅ CREATOR rejoining → auto-join & load message history */
        if (room.ownerId === userId) {
          socket.join(roomName);
          const messages = await Message.find({ receiver: roomName }).sort({ createdAt: 1 });
          socket.emit("roomJoined", roomName);
          socket.emit("loadMessages", messages);
          return;
        }

        /* ✅ EXISTING MEMBER rejoining → auto-join & load message history */
        if (room.members.includes(userId)) {
          socket.join(roomName);
          const messages = await Message.find({ receiver: roomName }).sort({ createdAt: 1 });
          socket.emit("roomJoined", roomName);
          socket.emit("loadMessages", messages);
          return;
        }

        /* ❌ NEW USER → request approval from room owner */
        const ownerSocketId = userSocketMap.get(room.ownerId);
        if (!ownerSocketId) {
          // If room owner is offline, auto-add user for better UX/interaction in a prototype
          room.members.push(userId);
          await room.save();
          socket.join(roomName);
          const messages = await Message.find({ receiver: roomName }).sort({ createdAt: 1 });
          socket.emit("roomJoined", roomName);
          socket.emit("loadMessages", messages);
          return;
        }

        io.to(ownerSocketId).emit("joinRequest", {
          roomName,
          requesterId: userId
        });
      } catch (err) {
        console.error("Socket requestJoin error:", err);
      }
    });

    /* ---------------- APPROVE JOIN ---------------- */
    socket.on("approveJoin", async ({ roomName, requesterId }) => {
      try {
        if (!roomName || !requesterId) return;
        const room = await Room.findOne({ name: roomName });
        if (!room) return;

        if (!room.members.includes(requesterId)) {
          room.members.push(requesterId);
          await room.save();
        }

        const targetSocketId = userSocketMap.get(requesterId);
        if (!targetSocketId) return;

        const targetSocket = io.sockets.sockets.get(targetSocketId);
        if (!targetSocket) return;

        targetSocket.join(roomName);

        const messages = await Message.find({ receiver: roomName }).sort({ createdAt: 1 });

        io.to(targetSocketId).emit("roomJoined", roomName);
        io.to(targetSocketId).emit("loadMessages", messages);
      } catch (err) {
        console.error("Socket approveJoin error:", err);
      }
    });

    /* ---------------- ROOM MESSAGE ---------------- */
    socket.on("roomMessage", async ({ room, senderId, senderName, message }) => {
      try {
        if (!room || !senderId || !senderName || !message) return;
        const msg = new Message({
          senderId,
          senderName,
          receiver: room,
          content: message,
          type: "room"
        });

        await msg.save();
        io.to(room).emit("roomMessage", msg);
      } catch (err) {
        console.error("Socket roomMessage error:", err);
      }
    });

    /* ---------------- LEAVE ROOM ---------------- */
    socket.on("leaveRoom", ({ roomName }) => {
      if (roomName) {
        socket.leave(roomName);
      }
    });

    /* ---------------- DISCONNECT ---------------- */
    socket.on("disconnect", () => {
      for (const [uid, sid] of userSocketMap.entries()) {
        if (sid === socket.id) {
          userSocketMap.delete(uid);
        }
      }
    });
  });
};
