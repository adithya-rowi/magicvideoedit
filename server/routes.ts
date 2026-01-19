import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { type VideoStatus } from "@shared/schema";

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
      const video = await storage.getVideo(getParamId(req.params));
      if (!video) {
        return res.status(404).json({ error: "Video not found" });
      }

      if (!video.aiPrompt) {
        return res.status(400).json({ error: "AI prompt is required to start processing" });
      }

      // Update status to processing
      const updatedVideo = await storage.updateVideoStatus(getParamId(req.params), "processing", 0);

      // TODO: In a real implementation, this would queue the video for processing
      // using a background job processor (e.g., Bull, BullMQ)
      // For now, we'll simulate progress updates
      simulateProcessing(getParamId(req.params));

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

// Simulate video processing (placeholder for actual AI processing)
async function simulateProcessing(videoId: string) {
  const stages: { status: VideoStatus; duration: number; progress: number }[] = [
    { status: "removing_bg", duration: 2000, progress: 25 },
    { status: "generating_bg", duration: 3000, progress: 50 },
    { status: "compositing", duration: 2000, progress: 75 },
    { status: "completed", duration: 1000, progress: 100 },
  ];

  for (const stage of stages) {
    await new Promise((resolve) => setTimeout(resolve, stage.duration));
    await storage.updateVideoStatus(videoId, stage.status, stage.progress);
  }
}
