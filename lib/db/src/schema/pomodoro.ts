import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pomodoroSessionsTable = pgTable("pomodoro_sessions", {
  id: serial("id").primaryKey(),
  subject: text("subject").notNull(),
  plannedMinutes: integer("planned_minutes").notNull().default(25),
  focusedMinutes: integer("focused_minutes"),
  status: text("status").notNull().default("active"),
  focusScore: real("focus_score"),
  motivationalMessage: text("motivational_message"),
  notes: text("notes"),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const insertPomodoroSchema = createInsertSchema(pomodoroSessionsTable).omit({ id: true, startedAt: true, completedAt: true });
export type InsertPomodoro = z.infer<typeof insertPomodoroSchema>;
export type PomodoroSession = typeof pomodoroSessionsTable.$inferSelect;
