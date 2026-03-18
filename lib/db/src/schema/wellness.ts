import { pgTable, text, serial, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const stressEventsTable = pgTable("stress_events", {
  id: serial("id").primaryKey(),
  level: real("level").notNull(),
  context: text("context"),
  emotionDetected: text("emotion_detected"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertStressEventSchema = createInsertSchema(stressEventsTable).omit({ id: true, createdAt: true });
export type InsertStressEvent = z.infer<typeof insertStressEventSchema>;
export type StressEvent = typeof stressEventsTable.$inferSelect;
