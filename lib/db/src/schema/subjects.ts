import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const subjectsTable = pgTable("subjects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  emoji: text("emoji"),
  confidenceScore: real("confidence_score").notNull().default(0.5),
  totalStudyMinutes: integer("total_study_minutes").notNull().default(0),
  sessionsCount: integer("sessions_count").notNull().default(0),
  lastStudied: timestamp("last_studied"),
  weakAreas: text("weak_areas").notNull().default("[]"),
  studyStrategy: text("study_strategy"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSubjectSchema = createInsertSchema(subjectsTable).omit({ id: true, createdAt: true });
export type InsertSubject = z.infer<typeof insertSubjectSchema>;
export type Subject = typeof subjectsTable.$inferSelect;
