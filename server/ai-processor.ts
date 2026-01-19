import Replicate from "replicate";
import ffmpeg from "fluent-ffmpeg";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import type { VideoStatus } from "@shared/schema";

// Set FFmpeg path
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// Ensure processing directories exist
const framesDir = path.join(process.cwd(), "processing", "frames");
const outputDir = path.join(process.cwd(), "processing", "output");
const bgDir = path.join(process.cwd(), "processing", "backgrounds");

for (const dir of [framesDir, outputDir, bgDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Initialize Replicate client
const getReplicateClient = () => {
  const apiToken = process.env.REPLICATE_API_TOKEN;
  if (!apiToken) {
    throw new Error("REPLICATE_API_TOKEN environment variable is not set");
  }
  return new Replicate({ auth: apiToken });
};

interface ProcessingOptions {
  videoId: string;
  inputPath: string;
  prompt: string;
  style: string;
}

// Update video status helper
async function updateStatus(videoId: string, status: VideoStatus, progress: number) {
  await storage.updateVideoStatus(videoId, status, progress);
  console.log(`[${videoId}] Status: ${status}, Progress: ${progress}%`);
}

// Extract frames from video
async function extractFrames(inputPath: string, outputPattern: string, fps: number = 10): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const frames: string[] = [];

    ffmpeg(inputPath)
      .outputOptions([
        `-vf fps=${fps}`,
        "-q:v 2"
      ])
      .output(outputPattern)
      .on("end", () => {
        // Get list of extracted frames
        const dir = path.dirname(outputPattern);
        const pattern = path.basename(outputPattern).replace("%04d", "");
        const files = fs.readdirSync(dir)
          .filter(f => f.includes(pattern.replace(".jpg", "")))
          .sort()
          .map(f => path.join(dir, f));
        resolve(files);
      })
      .on("error", reject)
      .run();
  });
}

// Get video info (duration, fps, resolution)
async function getVideoInfo(inputPath: string): Promise<{ duration: number; fps: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (err, metadata) => {
      if (err) return reject(err);

      const videoStream = metadata.streams.find(s => s.codec_type === "video");
      if (!videoStream) return reject(new Error("No video stream found"));

      const fps = eval(videoStream.r_frame_rate || "30") as number;
      resolve({
        duration: metadata.format.duration || 0,
        fps: Math.round(fps),
        width: videoStream.width || 1920,
        height: videoStream.height || 1080,
      });
    });
  });
}

// Remove background from image using Replicate
async function removeBackground(imagePath: string, outputPath: string): Promise<string> {
  const replicate = getReplicateClient();

  // Read image and convert to base64 data URI
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Image = `data:image/jpeg;base64,${imageBuffer.toString("base64")}`;

  console.log(`Removing background from: ${imagePath}`);

  const output = await replicate.run(
    "cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
    {
      input: {
        image: base64Image,
      },
    }
  );

  // Output is a URL to the processed image
  const outputUrl = output as unknown as string;

  // Download the result
  const response = await fetch(outputUrl);
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(outputPath, buffer);

  return outputPath;
}

// Generate AI background using Replicate (Flux Schnell - fast)
async function generateBackground(
  prompt: string,
  style: string,
  width: number,
  height: number,
  outputPath: string
): Promise<string> {
  const replicate = getReplicateClient();

  // Enhance prompt with style
  const stylePrompts: Record<string, string> = {
    "Realistic": "photorealistic, high quality, 8k, detailed",
    "Pixar/Cartoon": "pixar style, 3d animated, colorful, family friendly",
    "Anime": "anime style, japanese animation, vibrant colors",
    "Watercolor": "watercolor painting, artistic, soft colors, painterly",
    "Fantasy": "fantasy art, magical, ethereal, dreamlike",
  };

  const enhancedPrompt = `${prompt}, ${stylePrompts[style] || stylePrompts["Realistic"]}, background scene, no people`;

  console.log(`Generating background: ${enhancedPrompt}`);

  const output = await replicate.run(
    "black-forest-labs/flux-schnell",
    {
      input: {
        prompt: enhancedPrompt,
        num_outputs: 1,
        aspect_ratio: width > height ? "16:9" : "9:16",
        output_format: "png",
        output_quality: 90,
      },
    }
  );

  // Output is an array of URLs
  const outputUrls = output as string[];
  if (!outputUrls || outputUrls.length === 0) {
    throw new Error("No output from background generation");
  }

  // Download the result
  const response = await fetch(outputUrls[0]);
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(outputPath, buffer);

  return outputPath;
}

// Composite foreground over background
async function compositeFrame(
  foregroundPath: string,
  backgroundPath: string,
  outputPath: string,
  width: number,
  height: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    ffmpeg()
      .input(backgroundPath)
      .input(foregroundPath)
      .complexFilter([
        // Scale background to match video dimensions
        `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}[bg]`,
        // Scale foreground to match
        `[1:v]scale=${width}:${height}[fg]`,
        // Overlay foreground on background
        `[bg][fg]overlay=0:0[out]`
      ])
      .outputOptions(["-map", "[out]"])
      .output(outputPath)
      .on("end", () => resolve(outputPath))
      .on("error", reject)
      .run();
  });
}

// Combine frames back into video with audio
async function createVideoFromFrames(
  framePattern: string,
  audioSource: string,
  outputPath: string,
  fps: number,
  duration: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const command = ffmpeg()
      .input(framePattern)
      .inputOptions([`-framerate ${fps}`])
      .input(audioSource)
      .outputOptions([
        "-c:v libx264",
        "-pix_fmt yuv420p",
        "-c:a aac",
        `-t ${duration}`,
        "-shortest",
      ])
      .output(outputPath)
      .on("end", () => resolve(outputPath))
      .on("error", reject);

    command.run();
  });
}

// Main processing function
export async function processVideo(options: ProcessingOptions): Promise<string> {
  const { videoId, inputPath, prompt, style } = options;

  // Create unique processing directory for this video
  const videoFramesDir = path.join(framesDir, videoId);
  const videoOutputDir = path.join(outputDir, videoId);
  const videoBgDir = path.join(bgDir, videoId);

  for (const dir of [videoFramesDir, videoOutputDir, videoBgDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  try {
    // Step 1: Get video info
    await updateStatus(videoId, "processing", 5);
    const videoInfo = await getVideoInfo(inputPath);
    console.log(`Video info:`, videoInfo);

    // Use lower FPS for processing (faster)
    const processingFps = Math.min(videoInfo.fps, 10);

    // Step 2: Extract frames
    await updateStatus(videoId, "removing_bg", 10);
    const framePattern = path.join(videoFramesDir, "frame_%04d.jpg");
    const extractedFrames = await extractFrames(inputPath, framePattern, processingFps);
    console.log(`Extracted ${extractedFrames.length} frames`);

    if (extractedFrames.length === 0) {
      throw new Error("No frames extracted from video");
    }

    // Step 3: Generate AI background (just once, we'll use same bg for all frames)
    await updateStatus(videoId, "generating_bg", 30);
    const backgroundPath = path.join(videoBgDir, "background.png");
    await generateBackground(prompt, style, videoInfo.width, videoInfo.height, backgroundPath);
    console.log(`Generated background: ${backgroundPath}`);

    // Step 4: Process frames - remove background and composite
    await updateStatus(videoId, "removing_bg", 40);
    const totalFrames = extractedFrames.length;
    const compositedFrames: string[] = [];

    for (let i = 0; i < totalFrames; i++) {
      const frame = extractedFrames[i];
      const frameNum = String(i + 1).padStart(4, "0");

      // Remove background
      const fgPath = path.join(videoFramesDir, `fg_${frameNum}.png`);
      await removeBackground(frame, fgPath);

      // Composite with background
      const compositedPath = path.join(videoOutputDir, `comp_${frameNum}.png`);
      await compositeFrame(fgPath, backgroundPath, compositedPath, videoInfo.width, videoInfo.height);
      compositedFrames.push(compositedPath);

      // Update progress (40-80% range for frame processing)
      const frameProgress = 40 + Math.round((i / totalFrames) * 40);
      await updateStatus(videoId, "compositing", frameProgress);
    }

    // Step 5: Create final video
    await updateStatus(videoId, "compositing", 85);
    const outputVideoPath = path.join(process.cwd(), "uploads", `processed_${videoId}.mp4`);
    const compFramePattern = path.join(videoOutputDir, "comp_%04d.png");

    await createVideoFromFrames(
      compFramePattern,
      inputPath,
      outputVideoPath,
      processingFps,
      videoInfo.duration
    );

    // Step 6: Update video record with processed path
    await storage.updateVideoProcessing(videoId, {
      processedPath: outputVideoPath,
    });

    await updateStatus(videoId, "completed", 100);
    console.log(`Processing complete: ${outputVideoPath}`);

    // Cleanup processing directories
    cleanupProcessingDir(videoId);

    return outputVideoPath;

  } catch (error) {
    console.error(`Processing failed for video ${videoId}:`, error);
    await storage.updateVideoStatus(videoId, "failed", 0, String(error));
    throw error;
  }
}

// Cleanup temporary processing files
function cleanupProcessingDir(videoId: string) {
  const dirs = [
    path.join(framesDir, videoId),
    path.join(outputDir, videoId),
    path.join(bgDir, videoId),
  ];

  for (const dir of dirs) {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
}

// Fallback: Simple processing without AI (for testing or when API is not available)
export async function processVideoSimple(options: ProcessingOptions): Promise<string> {
  const { videoId, inputPath } = options;

  try {
    await updateStatus(videoId, "processing", 10);

    // Just copy the video and apply a simple filter for demo
    const outputVideoPath = path.join(process.cwd(), "uploads", `processed_${videoId}.mp4`);

    await updateStatus(videoId, "removing_bg", 25);
    await new Promise(resolve => setTimeout(resolve, 1000));

    await updateStatus(videoId, "generating_bg", 50);
    await new Promise(resolve => setTimeout(resolve, 1000));

    await updateStatus(videoId, "compositing", 75);

    // Apply a simple color filter as placeholder
    await new Promise<void>((resolve, reject) => {
      ffmpeg(inputPath)
        .videoFilters([
          // Apply a slight color shift to show "processing" happened
          "colorbalance=rs=0.1:gs=-0.1:bs=0.2",
        ])
        .output(outputVideoPath)
        .on("end", () => resolve())
        .on("error", reject)
        .run();
    });

    await storage.updateVideoProcessing(videoId, {
      processedPath: outputVideoPath,
    });

    await updateStatus(videoId, "completed", 100);
    return outputVideoPath;

  } catch (error) {
    console.error(`Simple processing failed for video ${videoId}:`, error);
    await storage.updateVideoStatus(videoId, "failed", 0, String(error));
    throw error;
  }
}
