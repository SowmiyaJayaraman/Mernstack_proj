const express = require("express");
const router = express.Router();
const {
  createVideo,
  getVideoStatus,
  getUserVideos,
  downloadVideo,
  deleteVideo,
} = require("../controllers/videoController");
const { protect } = require("../middlewares/authMiddleware");

router.post("/generate", protect, createVideo);
router.get("/history", protect, getUserVideos);
router.get("/:id", protect, getVideoStatus);
router.get("/download/:id", protect, downloadVideo);
router.delete("/:id", protect, deleteVideo);

module.exports = router;
