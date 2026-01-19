import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { type VideoStatus } from "@shared/schema";
import { processVideo, processVideoSimple } from "./ai-processor";

// Helper to safely get string param
const getParamId = (params: Record<string, string | string[] | undefined>): string => {
  const id = params.id;
  if (Array.isArray(id)) return id[0];
  return id || "";
};

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for video uploads
const videoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `video-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage: videoStorage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB max
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only MP4, WebM, MOV, and AVI are allowed."));
    }
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Upload a video
  app.post("/api/videos/upload", upload.single("video"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No video file uploaded" });
      }

      const video = await storage.createVideo({
        originalFilename: req.file.originalname,
        storagePath: req.file.path,
      });

      res.status(201).json(video);
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload video" });
    }
  });

  // Get all videos
  app.get("/api/videos", async (_req: Request, res: Response) => {
    try {
      const videos = await storage.getAllVideos();
      res.json(videos);
    } catch (error) {
      console.error("Error fetching videos:", error);
      res.status(500).json({ error: "Failed to fetch videos" });
    }
  });

  // Get a single video
  app.get("/api/videos/:id", async (req: Request, res: Response) => {
    try {
      const video = await storage.getVideo(getParamId(req.params));
      if (!video) {
        return res.status(404).json({ error: "Video not found" });
      }
      res.json(video);
    } catch (error) {
      console.error("Error fetching video:", error);
      res.status(500).json({ error: "Failed to fetch video" });
    }
  });

  // Update video processing settings (AI prompt, style, subtitles)
  app.patch("/api/videos/:id", async (req: Request, res: Response) => {
    try {
      const { aiPrompt, aiStyle, subtitlesEnabled, subtitleLang } = req.body;
      const video = await storage.updateVideoProcessing(getParamId(req.params), {
        aiPrompt,
        aiStyle,
        subtitlesEnabled,
        subtitleLang,
      });

      if (!video) {
        return res.status(404).json({ error: "Video not found" });
      }
      res.json(video);
    } catch (error) {
      console.error("Error updating video:", error);
      res.status(500).json({ error: "Failed to update video" });
    }
  });

  // Start processing a video
  app.post("/api/videos/:id/process", async (req: Request, res: Response) => {
    try {
      const videoId = getParamId(req.params);
      const video = await storage.getVideo(videoId);
      if (!video) {
        return res.status(404).json({ error: "Video not found" });
      }

      if (!video.aiPrompt) {
        return res.status(400).json({ error: "AI prompt is required to start processing" });
      }

      // Update status to processing
      const updatedVideo = await storage.updateVideoStatus(videoId, "processing", 0);

      // Start actual AI processing in background
      const hasReplicateKey = !!process.env.REPLICATE_API_TOKEN;

      if (hasReplicateKey) {
        // Use real AI processing with Replicate
        processVideo({
          videoId,
          inputPath: video.storagePath,
          prompt: video.aiPrompt,
          style: video.aiStyle || "Realistic",
        }).catch(err => {
          console.error("AI processing failed:", err);
        });
      } else {
        // Use simple processing (FFmpeg only) when no API key
        console.log("No REPLICATE_API_TOKEN found, using simple processing");
        processVideoSimple({
          videoId,
          inputPath: video.storagePath,
          prompt: video.aiPrompt,
          style: video.aiStyle || "Realistic",
        }).catch(err => {
          console.error("Simple processing failed:", err);
        });
      }

      res.json(updatedVideo);
    } catch (error) {
      console.error("Error starting processing:", error);
      res.status(500).json({ error: "Failed to start processing" });
    }
  });

  // Delete a video
  app.delete("/api/videos/:id", async (req: Request, res: Response) => {
    try {
      const video = await storage.getVideo(getParamId(req.params));
      if (!video) {
        return res.status(404).json({ error: "Video not found" });
      }

      // Delete the file from disk
      if (fs.existsSync(video.storagePath)) {
        fs.unlinkSync(video.storagePath);
      }
      if (video.processedPath && fs.existsSync(video.processedPath)) {
        fs.unlinkSync(video.processedPath);
      }

      await storage.deleteVideo(getParamId(req.params));
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting video:", error);
      res.status(500).json({ error: "Failed to delete video" });
    }
  });

  // Serve uploaded video files
  app.get("/api/videos/:id/file", async (req: Request, res: Response) => {
    try {
      const video = await storage.getVideo(getParamId(req.params));
      if (!video) {
        return res.status(404).json({ error: "Video not found" });
      }

      const filePath = req.query.processed === "true" && video.processedPath
        ? video.processedPath
        : video.storagePath;

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: "Video file not found" });
      }

      res.sendFile(filePath);
    } catch (error) {
      console.error("Error serving video:", error);
      res.status(500).json({ error: "Failed to serve video" });
    }
  });

  return httpServer;
}
