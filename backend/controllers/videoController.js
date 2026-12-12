const Video = require("../Models/Video");
const Replicate = require("replicate");

// Initialize Replicate client
const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

// Create a new video
const createVideo = async (req, res) => {
  try {
    const { prompt } = req.body;
    const userId = req.user._id;

    console.log(`[VIDEO] Creating video for user: ${userId}, prompt: ${prompt}`);

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }
    // Create video record in database
    const video = await Video.create({
      prompt,
      userId,
      status: "pending",
    });

    console.log(`[VIDEO] Video created with ID: ${video._id}`);

    // Start video generation in background
    // You can integrate with Replicate API here
    // replicateService.generateVideo(video._id, prompt);

    res.status(201).json({
      success: true,
      message: "Video generation started",
      video: {
        _id: video._id,
        prompt: video.prompt,
        status: video.status,
        createdAt: video.createdAt,
      },
    });
  } catch (error) {
    console.error(`[VIDEO] Error creating video:`, error);
    res.status(500).json({
      success: false,
      message: "Error creating video",
      error: error.message,
    });
  }
};

// Get video status
const getVideoStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    console.log(`[VIDEO] Fetching status for video: ${id}`);

    const video = await Video.findById(id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

    // Check if user owns this video
    if (video.userId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this video",
      });
    }

    res.status(200).json({
      success: true,
      video: {
        _id: video._id,
        prompt: video.prompt,
        status: video.status,
        videoUrl: video.videoUrl,
        createdAt: video.createdAt,
      },
    });
  } catch (error) {
    console.error(`[VIDEO] Error fetching video status:`, error);
    res.status(500).json({
      success: false,
      message: "Error fetching video status",
      error: error.message,
    });
  }
};

// Get all videos for a user
const getUserVideos = async (req, res) => {
  try {
    const userId = req.user._id;

    console.log(`[VIDEO] Fetching all videos for user: ${userId}`);

    const videos = await Video.find({ userId })
      .sort({ createdAt: -1 })
      .select("-__v");

    res.status(200).json({
      success: true,
      count: videos.length,
      videos,
    });
  } catch (error) {
    console.error(`[VIDEO] Error fetching user videos:`, error);
    res.status(500).json({
      success: false,
      message: "Error fetching videos",
      error: error.message,
    });
  }
};

// Download video
const downloadVideo = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    console.log(`[VIDEO] Downloading video: ${id}`);

    const video = await Video.findById(id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

    // Check if user owns this video
    if (video.userId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to download this video",
      });
    }

    if (!video.videoUrl) {
      return res.status(400).json({
        success: false,
        message: "Video is not ready for download",
      });
    }

    // Redirect to video URL or send the file
    res.status(200).json({
      success: true,
      message: "Download ready",
      downloadUrl: video.videoUrl,
    });
  } catch (error) {
    console.error(`[VIDEO] Error downloading video:`, error);
    res.status(500).json({
      success: false,
      message: "Error downloading video",
      error: error.message,
    });
  }
};

// Delete a video
const deleteVideo = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    console.log(`[VIDEO] Deleting video: ${id}`);

    const video = await Video.findById(id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

    // Check if user owns this video
    if (video.userId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this video",
      });
    }

    // Delete video from database
    await Video.findByIdAndDelete(id);

    console.log(`[VIDEO] Video deleted successfully: ${id}`);

    res.status(200).json({
      success: true,
      message: "Video deleted successfully",
    });
  } catch (error) {
    console.error(`[VIDEO] Error deleting video:`, error);
    res.status(500).json({
      success: false,
      message: "Error deleting video",
      error: error.message,
    });
  }
};

// Generate video using Replicate API
const generateVideoReplicate = async (req, res) => {
  try {
    const { prompt } = req.body;
    const userId = req.user._id;

    console.log(`[REPLICATE] Starting video generation for user: ${userId}`);

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }

    // Create video record in database
    const video = await Video.create({
      prompt,
      userId,
      status: "processing",
    });

    console.log(`[REPLICATE] Video record created with ID: ${video._id}`);

    // START background generation (don't wait for it)
    generateVideoAsyncReplicate(video._id, prompt).catch((err) => {
      console.error(`[REPLICATE] Background error for ${video._id}:`, err);
    });

    // Return immediately - frontend will poll for status
    res.status(201).json({
      success: true,
      message: "Video generation started. Estimated time: 5-8 minutes",
      video: {
        _id: video._id,
        prompt: video.prompt,
        status: video.status,
        createdAt: video.createdAt,
      },
    });
  } catch (error) {
    console.error(`[REPLICATE] Error starting generation:`, error);
    res.status(500).json({
      success: false,
      message: "Error starting video generation",
      error: error.message,
    });
  }
};

/**
 * Background async function - generates video and updates database
 */
const generateVideoAsyncReplicate = async (videoId, prompt) => {
  console.log(`\n[ASYNC] Starting Replicate generation for video: ${videoId}`);
  const startTime = Date.now();

  try {
    // 1. Create Replicate prediction
    console.log(`[ASYNC] Creating Replicate prediction...`);
    
    const prediction = await replicate.predictions.create({
      model: "minimax/video-01",
      input: {
        prompt: prompt,
      },
    });

    console.log(`[ASYNC] ✓ Prediction created: ${prediction.id}`);
    console.log(`[ASYNC] Status: ${prediction.status}`);

    // 2. Update video with Replicate ID
    await Video.findByIdAndUpdate(videoId, {
      replicateId: prediction.id,
    });

    // 3. Poll for completion
    let completed = false;
    let attempts = 0;
    const maxAttempts = 120; // ~10 minutes with 5s polling
    const pollInterval = 5000; // 5 seconds

    while (!completed && attempts < maxAttempts) {
      attempts++;
      await new Promise((resolve) => setTimeout(resolve, pollInterval));

      try {
        
        const result = await replicate.predictions.get(prediction.id);
        const elapsedSeconds = (Date.now() - startTime) / 1000;
        const elapsedMinutes = Math.round((elapsedSeconds / 60) * 10) / 10;

        console.log(
          `[ASYNC] Attempt ${attempts} (${elapsedMinutes}m) - Status: ${result.status}`
        );

        if (result.status === "succeeded") {
          console.log(`[ASYNC] ✅ Generation SUCCEEDED!`);

          // Extract video URL from output
          const videoUrl = Array.isArray(result.output)
            ? result.output[0]
            : result.output;

          console.log(`[ASYNC] Video URL: ${videoUrl}`);

          // Update video record with completed status and URL
          await Video.findByIdAndUpdate(videoId, {
            status: "completed",
            videoUrl: videoUrl,
          });

          console.log(`[ASYNC] ✅ Video ${videoId} COMPLETED in ${elapsedMinutes}m`);
          completed = true;
          break;
        }

        if (result.status === "failed") {
          throw new Error(
            `Replicate generation failed: ${result.error || "Unknown error"}`
          );
        }

        if (result.status === "canceled") {
          throw new Error("Replicate generation was canceled");
        }

        // Still processing - continue polling
      } catch (pollError) {
        console.error(`[ASYNC] Poll error on attempt ${attempts}:`, pollError);
        if (attempts >= maxAttempts) throw pollError;
      }
    }

    if (!completed) {
      throw new Error(`Generation timeout after ${attempts} attempts`);
    }
  } catch (error) {
    console.error(`[ASYNC] ❌ Generation FAILED for video ${videoId}:`, error);

    // Mark as failed in database
    try {
      await Video.findByIdAndUpdate(videoId, {
        status: "failed",
      });
    } catch (updateError) {
      console.error(`[ASYNC] Failed to update video status:`, updateError);
    }
  }
};

// Generate test video (for testing without API)
const generateVideoTest = async (req, res) => {
  try {
    const { prompt } = req.body;
    const userId = req.user._id;

    console.log(`[TEST] Generating test video for user: ${userId}`);

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }

    // Create video record with test data
    const video = await Video.create({
      prompt,
      userId,
      status: "completed",
      videoUrl: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.mp4",
    });

    console.log(`[TEST] Test video created: ${video._id}`);

    res.status(201).json({
      success: true,
      message: "Test video generated (instant mode)",
      video: {
        _id: video._id,
        prompt: video.prompt,
        status: video.status,
        videoUrl: video.videoUrl,
        createdAt: video.createdAt,
      },
    });
  } catch (error) {
    console.error(`[TEST] Error:`, error);
    res.status(500).json({
      success: false,
      message: "Error generating test video",
      error: error.message,
    });
  }
};

module.exports = {
  createVideo,
  getVideoStatus,
  getUserVideos,
  downloadVideo,
  deleteVideo,
  generateVideoReplicate,
  generateVideoTest,
};
