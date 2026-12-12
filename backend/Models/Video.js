const mongoose = require("mongoose");

const videoSchema = new mongoose.Schema({
  prompt: {
    type: String,
    required: true,
  },
  videoUrl: {
    type: String,
  },
  replicateId: {
    type: String,
  },
  status: {
    type: String,
    enum: ["pending", "processing", "completed", "failed"],
    default: "pending",
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Video", videoSchema);
