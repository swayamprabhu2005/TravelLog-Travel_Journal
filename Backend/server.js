require("dotenv").config();
require("./db");

const express = require("express");
const cors = require("cors");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const userRoutes = require("./routes/user.routes");
const imageRoutes = require("./routes/imageRoutes");
const journalRoutes = require("./routes/journalRoutes");
const aiRoutes = require("./routes/aiRoutes");
const aiReconstructRoutes = require("./routes/aiReconstruction");
const chatSocket = require("./socket/chat.socket");

const app = express();
const server = http.createServer(app);

/* ---------------- SOCKET.IO SETUP ---------------- */
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

/* ---------------- MIDDLEWARE ---------------- */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* Serve uploaded images as static files */
app.use("/uploads", express.static(path.join(__dirname, "uploads")));


/* ---------------- API ROUTES ---------------- */
app.use("/api/users", userRoutes);
app.use("/images", imageRoutes);
app.use("/api/journals", journalRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/ai-reconstruct", aiReconstructRoutes);

/* ---------------- SOCKET HANDLERS ---------------- */
chatSocket(io);


app.use(express.static(path.join(__dirname, "../Frontend")));

/* Default route */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../Frontend/index.html"));
});

/* ---------------- START SERVER ---------------- */
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
