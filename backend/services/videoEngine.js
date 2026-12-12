const ffmpeg = require("fluent-ffmpeg");
const ffmpegInstaller = require("@ffmpeg-installer/ffmpeg");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const { GoogleGenerativeAI } = require("@google/generative-ai");

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const outputDir = path.join(__dirname, "../public/videos");

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const generateVideo = async (prompt, callback) => {
  const videoId = uuidv4();
  const outputPath = path.join(outputDir, `${videoId}.mp4`);

  try {
    // 1. Ask Gemini to act as a Director and generate a short cinematic story
    console.log("Asking Gemini to generate a script for prompt:", prompt);
    
    // Check if key exists
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not defined in environment variables");
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    
    const systemPrompt = `You are an AI Video Director. The user will give you a scene prompt.
Write a short, cinematic 2-sentence story describing the action based on the prompt. 
Keep it dramatic, punchy, and under 25 words total, because this text will be animated on screen. 
Just return the story text, nothing else. No quotes, no intro.`;
    
    const result = await model.generateContent(`${systemPrompt}\nUser Prompt: ${prompt}`);
    const storyText = result.response.text().trim();
    console.log("Gemini generated story:", storyText);

    // 2. Clean the story text so it doesn't break ffmpeg drawtext filter
    const safeText = storyText
        .replace(/'/g, "\u2019")
        .replace(/:/g, "\\:")
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, " ");

    // Split text into two chunks for better visual layout
    const midPoint = Math.floor(safeText.length / 2);
    let splitIdx = safeText.indexOf(" ", midPoint);
    if (splitIdx === -1) splitIdx = midPoint;
    
    const line1 = safeText.substring(0, splitIdx).trim();
    const line2 = safeText.substring(splitIdx).trim();

    // 3. Render the video using FFmpeg
    console.log("Starting FFmpeg rendering...");
    ffmpeg()
      // Generate a dynamic gradient-like background
      .input("color=c=black:s=1280x720:d=6")
      .inputFormat("lavfi")
      .complexFilter([
        "nullsrc=s=1280x720:d=6[bg]",
        // Generate random noise for texture
        "geq=random(1)*255:128:128[noise]",
        // Blend noise with background slightly
        "[bg][noise]blend=all_mode='overlay':all_opacity=0.1[base]",
        
        // Draw Gemini text line 1 (fade in at t=0.5s)
        {
          filter: "drawtext",
          inputs: "base",
          outputs: "txt1",
          options: {
            text: line1,
            fontsize: 48,
            fontcolor: "white",
            x: "(w-text_w)/2",
            y: "(h-text_h)/2 - 40",
            shadowcolor: "black",
            shadowx: 3,
            shadowy: 3,
            alpha: "if(lt(t,0.5),0,if(lt(t,1.5),(t-0.5)/1,1))"
          },
        },
        // Draw Gemini text line 2 (fade in at t=1.5s)
        {
          filter: "drawtext",
          inputs: "txt1",
          outputs: "final",
          options: {
            text: line2,
            fontsize: 48,
            fontcolor: "white",
            x: "(w-text_w)/2",
            y: "(h-text_h)/2 + 40",
            shadowcolor: "black",
            shadowx: 3,
            shadowy: 3,
            alpha: "if(lt(t,1.5),0,if(lt(t,2.5),(t-1.5)/1,1))"
          },
        }
      ], "final")
      .outputOptions([
        "-pix_fmt yuv420p",
        "-c:v libx264",
        "-preset fast",
        "-crf 22"
      ])
      .on("end", () => {
        console.log("Video generation completed: ", outputPath);
        callback(null, `/videos/${videoId}.mp4`);
      })
      .on("error", (err) => {
        console.error("Error generating video: ", err);
        callback(err, null);
      })
      .save(outputPath);
      
  } catch (error) {
    console.error("Error with Gemini API:", error);
    callback(error, null);
  }
};

module.exports = {
  generateVideo,
};
