const Replicate = require("replicate");

// Initialize Replicate client
const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

/**
 * Validate Replicate API Token
 */
const validateToken = () => {
  if (!process.env.REPLICATE_API_TOKEN) {
    throw new Error("REPLICATE_API_TOKEN is not configured in environment variables");
  }
  if (process.env.REPLICATE_API_TOKEN.length < 10) {
    throw new Error("REPLICATE_API_TOKEN appears to be invalid (too short)");
  }
};

/**
 * Create a video prediction on Replicate
 */
const createPrediction = async (model, input) => {
  try {
    console.log("\n━━━ REPLICATE: Creating Prediction ━━━");
    console.log("Model:", model);
    console.log("Input:", JSON.stringify(input, null, 2));

    const prediction = await replicate.predictions.create({
      model: model,
      input: input,
    });

    console.log("✅ Prediction Created Successfully");
    console.log("  Prediction ID:", prediction.id);
    console.log("  Status:", prediction.status);
    console.log("  Created At:", prediction.created_at);

    return prediction;
  } catch (error) {
    console.error("❌ Failed to Create Prediction");
    console.error("Error Type:", error.constructor.name);
    console.error("Error Message:", error.message);
    if (error.response) {
      console.error("HTTP Status:", error.response.status);
      console.error("HTTP Body:", JSON.stringify(error.response.data, null, 2));
    }
    throw error;
  }
};

/**
 * Poll prediction status until completion or failure
 * @param {string} predictionId - The prediction ID to poll
 * @param {object} options - Polling options
 * @returns {object} - Final prediction object
 */
const pollPrediction = async (
  predictionId,
  options = {}
) => {
  const {
    maxAttempts = 360,
    pollInterval = 5000,
    onProgress = null,
  } = options;

  console.log("\n━━━ REPLICATE: Starting Polling ━━━");
  console.log("Prediction ID:", predictionId);
  console.log("Max Attempts:", maxAttempts);
  console.log("Poll Interval:", pollInterval + "ms");

  let attempts = 0;
  let prediction = null;

  while (attempts < maxAttempts) {
    attempts++;
    const elapsedSeconds = (attempts * pollInterval) / 1000;
    const elapsedMinutes = Math.round((elapsedSeconds / 60) * 10) / 10;

    try {
      // Get current prediction status
      prediction = await replicate.predictions.get(predictionId);

      const statusLog = `[${new Date().toISOString()}] Attempt ${attempts} (${elapsedMinutes}m) - Status: ${prediction.status}`;
      console.log(statusLog);

      // Call progress callback if provided
      if (onProgress) {
        onProgress({
          attempt: attempts,
          elapsedMinutes,
          status: prediction.status,
          prediction,
        });
      }

      // Check if prediction is done
      if (prediction.status === "succeeded") {
        console.log("✅ Prediction SUCCEEDED");
        console.log("  Completed At:", prediction.completed_at);
        return {
          success: true,
          prediction,
          message: "Generation completed successfully",
        };
      }

      if (prediction.status === "failed") {
        console.error("❌ Prediction FAILED");
        console.error("  Error:", prediction.error);
        if (prediction.logs) {
          console.error("  Logs:", prediction.logs);
        }
        return {
          success: false,
          prediction,
          message: "Generation failed: " + (prediction.error || "Unknown error"),
          error: prediction.error,
        };
      }

      if (prediction.status === "canceled") {
        console.warn("⚠️  Prediction CANCELED");
        return {
          success: false,
          prediction,
          message: "Generation was canceled",
        };
      }

      // Still processing, wait before next poll
      if (attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, pollInterval));
      }
    } catch (error) {
      console.error("❌ Polling Error on Attempt", attempts);
      console.error("Error:", error.message);
      
      // Don't fail immediately, but log and continue
      if (attempts >= maxAttempts) {
        throw error;
      }
      
      // Wait a bit longer after error
      await new Promise((resolve) => setTimeout(resolve, pollInterval * 2));
    }
  }

  // Reached max attempts
  console.error("❌ Polling TIMEOUT");
  console.error("  Reached maximum attempts:", maxAttempts);
  console.error("  Last known status:", prediction?.status);

  return {
    success: false,
    prediction,
    message: `Generation timeout after ${maxAttempts} attempts (${Math.round((maxAttempts * pollInterval) / 1000 / 60)} minutes)`,
  };
};

/**
 * Extract video URL from prediction output
 */
const extractVideoUrl = (output) => {
  console.log("\n━━━ REPLICATE: Extracting Video URL ━━━");
  console.log("Output Type:", typeof output);
  console.log("Output Value:", JSON.stringify(output, null, 2));

  if (!output) {
    console.error("❌ No output provided");
    return null;
  }

  // Direct string URL
  if (typeof output === "string") {
    console.log("✅ Output is direct string URL");
    return output;
  }

  // Array of URLs
  if (Array.isArray(output)) {
    console.log("✅ Output is array with", output.length, "items");
    if (output.length > 0) {
      console.log("  Selected first item:", output[0]);
      return output[0];
    }
  }

  // Object with URL field
  if (typeof output === "object") {
    console.log("✅ Output is object with keys:", Object.keys(output));

    // Try common field names
    const urlFieldNames = ["video_url", "url", "video", "output", "mp4", "file"];
    
    for (const fieldName of urlFieldNames) {
      if (output[fieldName]) {
        const value = output[fieldName];
        
        // Handle nested structures
        if (typeof value === "string") {
          console.log(`  Found URL in '${fieldName}' field`);
          return value;
        }
        
        if (Array.isArray(value) && value.length > 0) {
          console.log(`  Found URL array in '${fieldName}' field`);
          return value[0];
        }
      }
    }
  }

  console.error("❌ Could not extract URL from output");
  return null;
};

/**
 * Generate video with automatic fallback support
 */
const generateVideo = async (prompt, videoRecord) => {
  try {
    validateToken();

    const models = [
      {
        name: "minimax/video-01",
        input: {
          prompt: prompt,
          duration: 5,
          aspect_ratio: "16:9",
          fps: 24,
        },
      },
    ];

    let lastError = null;

    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      console.log(`\n${"=".repeat(60)}`);
      console.log(`ATTEMPT ${i + 1} - Model: ${model.name}`);
      console.log("=".repeat(60));

      try {
        // Create prediction
        const prediction = await createPrediction(model.name, model.input);

        // Poll until completion
        const pollResult = await pollPrediction(prediction.id, {
          maxAttempts: 360,
          pollInterval: 5000,
          onProgress: (progress) => {
            // Could emit progress events here
          },
        });

        if (pollResult.success && prediction.output) {
          // Extract URL
          const videoUrl = extractVideoUrl(prediction.output);

          if (videoUrl) {
            console.log("\n✅ SUCCESS - Video URL extracted:", videoUrl);
            return {
              success: true,
              videoUrl: videoUrl,
              predictionId: prediction.id,
            };
          } else {
            console.error("✅ Succeeded but could not extract URL");
            lastError = new Error("Prediction succeeded but no video URL in output");
            continue;
          }
        } else {
          console.error("❌ Polling failed:", pollResult.message);
          lastError = new Error(pollResult.message);
          continue;
        }
      } catch (error) {
        console.error(`❌ Model ${model.name} failed:`, error.message);
        lastError = error;

        // If there are more models to try, continue
        if (i < models.length - 1) {
          console.log(`Trying fallback model...`);
          continue;
        }
      }
    }

    // All models failed
    console.error("\n❌ ALL MODELS FAILED");
    throw lastError || new Error("All models failed to generate video");
  } catch (error) {
    console.error("\n❌ CRITICAL ERROR in generateVideo");
    console.error("Error Type:", error.constructor.name);
    console.error("Error Message:", error.message);
    console.error("Error Stack:", error.stack);

    throw {
      success: false,
      message: error.message || "Video generation failed",
      errorType: error.constructor.name,
    };
  }
};

/**
 * Check API token validity
 */
const checkTokenValidity = async () => {
  try {
    console.log("\n━━━ REPLICATE: Checking Token Validity ━━━");
    validateToken();
    console.log("✅ Token is configured");
    return { valid: true };
  } catch (error) {
    console.error("❌ Token Check Failed:", error.message);
    return { valid: false, error: error.message };
  }
};

module.exports = {
  createPrediction,
  pollPrediction,
  extractVideoUrl,
  generateVideo,
  checkTokenValidity,
  replicate,
};
