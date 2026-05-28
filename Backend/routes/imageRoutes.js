const express = require("express");
const path = require("path");
const fs = require("fs");

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, "../uploads");

/**
 * GET /images/:filename
 * Serves uploaded images from the local disk uploads folder.
 */
router.get("/:filename", (req, res) => {
  const filename = req.params.filename;

  // Basic path-traversal protection
  if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const filePath = path.join(UPLOAD_DIR, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "Image not found" });
  }

  // Stream the file with proper content-type detection
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) {
      console.error("[images] Failed to send file:", err.message);
      res.status(500).json({ error: "Image service error" });
    }
  });
});

module.exports = router;