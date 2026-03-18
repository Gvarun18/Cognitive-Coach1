import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const remindersTable = pgTable("reminders", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  reminderTime: text("reminder_time").notNull(),
  urgency: text("urgency").notNull().default("medium"),
  status: text("status").notNull().default("pending"),
  snoozedUntil: text("snoozed_until"),
  relatedTaskId: integer("related_task_id"),
  autoChain: boolean("auto_chain").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertReminderSchema = createInsertSchema(remindersTable).omit({ id: true, createdAt: true });
export type InsertReminder = z.infer<typeof insertReminderSchema>;
export type Reminder = typeof remindersTable.$inferSelect;
