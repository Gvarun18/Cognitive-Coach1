import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const teamMembersTable = pgTable("team_members", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role"),
  taskCount: integer("task_count").notNull().default(0),
  completedTaskCount: integer("completed_task_count").notNull().default(0),
  workloadPercentage: real("workload_percentage").notNull().default(0),
  lastCheckinAt: timestamp("last_checkin_at"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const teamCheckinsTable = pgTable("team_checkins", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  update: text("update").notNull(),
  tasksDone: integer("tasks_done").notNull().default(0),
  stressLevel: real("stress_level").notNull().default(0.5),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTeamMemberSchema = createInsertSchema(teamMembersTable).omit({ id: true, createdAt: true });
export const insertTeamCheckinSchema = createInsertSchema(teamCheckinsTable).omit({ id: true, createdAt: true });
export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;
export type TeamMember = typeof teamMembersTable.$inferSelect;
export type InsertTeamCheckin = z.infer<typeof insertTeamCheckinSchema>;
export type TeamCheckin = typeof teamCheckinsTable.$inferSelect;
