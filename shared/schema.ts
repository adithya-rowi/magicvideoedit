import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Video processing status
export type VideoStatus = "uploaded" | "processing" | "removing_bg" | "generating_bg" | "compositing" | "completed" | "failed";

export const videos = pgTable("videos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  originalFilename: text("original_filename").notNull(),
  storagePath: text("storage_path").notNull(),
  processedPath: text("processed_path"),
  thumbnailPath: text("thumbnail_path"),
  status: text("status").$type<VideoStatus>().notNull().default("uploaded"),
  aiPrompt: text("ai_prompt"),
  aiStyle: text("ai_style"),
  subtitlesEnabled: text("subtitles_enabled").default("false"),
  subtitleLang: text("subtitle_lang").default("en"),
  errorMessage: text("error_message"),
  progress: integer("progress").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertVideoSchema = createInsertSchema(videos).pick({
  originalFilename: true,
  storagePath: true,
});

export type InsertVideo = z.infer<typeof insertVideoSchema>;
export type Video = typeof videos.$inferSelect;
