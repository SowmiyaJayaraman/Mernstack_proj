const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");
const Replicate = require("replicate");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    if (req.method === 'POST') console.log('Body:', req.body);
    next();
});

// Serve static files from public directory
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/video", require("./routes/videoRoutes"));
app.use("/api/stories", require("./routes/storyRoutes"));

// Direct API generation routes
const { createVideo, generateVideoReplicate, generateVideoTest } = require("./controllers/videoController");
const { protect } = require("./middlewares/authMiddleware");

app.post("/api/generate", protect, createVideo);
app.post("/api/generate-video", protect, generateVideoReplicate); // Real Replicate API
app.post("/api/generate-test", protect, generateVideoTest);
app.post("/api/generate-replicate", protect, generateVideoReplicate);

// Route connectivity test
app.get("/api/test-connection", (req, res) => {
    res.json({ success: true, message: "Route works" });
});

// ==================== REPLICATE VERIFICATION ENDPOINT ====================
// Test endpoint to verify Replicate API connection
app.get("/api/test-replicate", async (req, res) => {
    try {
        console.log("\n================== REPLICATE API TEST ==================");
        console.log("Testing Replicate API connection and configuration...\n");

        // Check for API token
        const apiToken = process.env.REPLICATE_API_TOKEN;
        if (!apiToken) {
            return res.status(500).json({
                success: false,
                message: "REPLICATE_API_TOKEN not found in .env",
                details: {
                    tokenConfigured: false
                }
            });
        }

        console.log("✓ REPLICATE_API_TOKEN found");
        console.log("  Token length:", apiToken.length, "chars");
        console.log("  Token starts with:", apiToken.substring(0, 5) + "...");

        // Initialize Replicate client
        const replicate = new Replicate({
            auth: apiToken,
        });

        console.log("\n✓ Replicate client initialized");

        // Test listing models to verify API access
        console.log("→ Testing API access with a simple model check...");
        
        // Create a test prediction to verify API works
        console.log("\n→ Attempting to create test prediction with minimax/video-01...");
        
        const testInput = {
            prompt: "A simple test animation",
            duration: 5,
            aspect_ratio: "16:9",
            fps: 24,
        };

        console.log("  Input:", JSON.stringify(testInput, null, 2));

        const prediction = await replicate.predictions.create({
            model: "minimax/video-01",
            input: testInput,
        });

        console.log("\n✓ Test prediction created successfully!");
        console.log("  Prediction ID:", prediction.id);
        console.log("  Status:", prediction.status);
        console.log("  Model:", prediction.model);
        console.log("  Created at:", prediction.created_at);

        return res.json({
            success: true,
            message: "Replicate API connection verified",
            details: {
                tokenConfigured: true,
                clientInitialized: true,
                testPredictionCreated: true,
                predictionId: prediction.id,
                modelTested: "minimax/video-01",
                status: prediction.status,
                note: "Test prediction created. Check Replicate dashboard for status."
            }
        });

    } catch (error) {
        console.error("\n❌fREPLICATE API TEST FAILED");
        console.error("Error Type:", error.constructor.name);
        console.error("Error Message:", error.message);
        console.error("Error Stack:", error.stack);

        if (error.response) {
            console.error("HTTP Status:", error.response.status);
            console.error("HTTP Body:", JSON.stringify(error.response.data, null, 2));
        }

        return res.status(500).json({
            success: false,
            message: "Replicate API test failed",
            error: error.message,
            details: {
                errorType: error.constructor.name,
                httpStatus: error.response?.status,
                httpMessage: error.response?.data?.detail || error.response?.data?.message,
            }
        });
    }
});

mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/animora")
.then(() => {
    console.log("MongoDB Connected");
})
.catch((err) => {
    console.log("MongoDB connection error:", err);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`\n✓ Server started on port ${PORT}`);
    console.log(`\nTo test Replicate API: GET http://localhost:${PORT}/api/test-replicate`);
});