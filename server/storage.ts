import { type User, type InsertUser, type Video, type InsertVideo, type VideoStatus } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Video operations
  createVideo(video: InsertVideo): Promise<Video>;
  getVideo(id: string): Promise<Video | undefined>;
  getAllVideos(): Promise<Video[]>;
  updateVideoStatus(id: string, status: VideoStatus, progress?: number, errorMessage?: string): Promise<Video | undefined>;
  updateVideoProcessing(id: string, updates: Partial<Video>): Promise<Video | undefined>;
  deleteVideo(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private videos: Map<string, Video>;

  constructor() {
    this.users = new Map();
    this.videos = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createVideo(insertVideo: InsertVideo): Promise<Video> {
    const id = randomUUID();
    const now = new Date();
    const video: Video = {
      id,
      originalFilename: insertVideo.originalFilename,
      storagePath: insertVideo.storagePath,
      processedPath: null,
      thumbnailPath: null,
      status: "uploaded",
      aiPrompt: null,
      aiStyle: null,
      subtitlesEnabled: "false",
      subtitleLang: "en",
      errorMessage: null,
      progress: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.videos.set(id, video);
    return video;
  }

  async getVideo(id: string): Promise<Video | undefined> {
    return this.videos.get(id);
  }

  async getAllVideos(): Promise<Video[]> {
    return Array.from(this.videos.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async updateVideoStatus(
    id: string,
    status: VideoStatus,
    progress?: number,
    errorMessage?: string
  ): Promise<Video | undefined> {
    const video = this.videos.get(id);
    if (!video) return undefined;

    const updated: Video = {
      ...video,
      status,
      progress: progress ?? video.progress,
      errorMessage: errorMessage ?? video.errorMessage,
      updatedAt: new Date(),
    };
    this.videos.set(id, updated);
    return updated;
  }

  async updateVideoProcessing(id: string, updates: Partial<Video>): Promise<Video | undefined> {
    const video = this.videos.get(id);
    if (!video) return undefined;

    const updated: Video = {
      ...video,
      ...updates,
      updatedAt: new Date(),
    };
    this.videos.set(id, updated);
    return updated;
  }

  async deleteVideo(id: string): Promise<boolean> {
    return this.videos.delete(id);
  }
}

export const storage = new MemStorage();
