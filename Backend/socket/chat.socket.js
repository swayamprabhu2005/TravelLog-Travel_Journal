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
      const rooms = await Room.find().sort({ createdAt: -1 });
      socket.emit("roomList", rooms);
    });

    /* ---------------- CREATE ROOM ---------------- */
    socket.on("createRoom", async ({ roomName, userId }) => {
      if (await Room.findOne({ name: roomName })) return;

      const count = await Room.countDocuments();
      if (count >= 20) {
        const oldest = await Room.findOne().sort({ createdAt: 1 });
        await Message.deleteMany({ receiver: oldest.name });
        await Room.deleteOne({ _id: oldest._id });
      }

      const room = new Room({
        name: roomName,
        ownerId: userId,
        members: [userId]
      });

      await room.save();

      socket.join(roomName);
      socket.emit("roomJoined", roomName);
      io.emit("roomCreated");
    });

    /* ---------------- REQUEST JOIN (FIXED) ---------------- */
    socket.on("requestJoin", async ({ roomName, userId }) => {
      const room = await Room.findOne({ name: roomName });
      if (!room) return;

      /* ✅ CREATOR rejoining → auto-join */
      if (room.ownerId === userId) {
        socket.join(roomName);
        socket.emit("roomJoined", roomName);
        return;
      }

      /* ✅ EXISTING MEMBER rejoining → auto-join */
      if (room.members.includes(userId)) {
        socket.join(roomName);
        socket.emit("roomJoined", roomName);
        return;
      }

      /* ❌ NEW USER → request approval */
      const ownerSocketId = userSocketMap.get(room.ownerId);
      if (!ownerSocketId) return;

      io.to(ownerSocketId).emit("joinRequest", {
        roomName,
        requesterId: userId
      });
    });

    /* ---------------- APPROVE JOIN ---------------- */
    socket.on("approveJoin", async ({ roomName, requesterId }) => {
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

      const messages = await Message.find({ receiver: roomName })
        .sort({ createdAt: 1 });

      io.to(targetSocketId).emit("roomJoined", roomName);
      io.to(targetSocketId).emit("loadMessages", messages);
    });

    /* ---------------- ROOM MESSAGE ---------------- */
    socket.on("roomMessage", async ({ room, senderId, senderName, message }) => {
      const msg = new Message({
        senderId,
        senderName,
        receiver: room,
        content: message,
        type: "room"
      });

      await msg.save();
      io.to(room).emit("roomMessage", msg);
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
