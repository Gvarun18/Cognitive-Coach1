import { Router } from "express";
import { db } from "@workspace/db";
import { tasksTable, pomodoroSessionsTable, stressEventsTable } from "@workspace/db/schema";
import { gte, eq } from "drizzle-orm";

const router = Router();

const motivationalMessages = [
  "Every expert was once a beginner. Keep going!",
  "You don't have to be perfect, just consistent.",
  "Small progress is still progress. Own it.",
  "Today's hard work is tomorrow's advantage.",
  "Your mind is your most powerful tool — sharpen it!",
  "Focus on what you can control and let the rest go.",
  "One focused hour beats three distracted ones.",
];

router.get("/morning", async (_req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    const allTasks = await db.select().from(tasksTable);
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
    const yesterdaySessions = await db.select().from(pomodoroSessionsTable)
      .where(gte(pomodoroSessionsTable.startedAt, yesterdayStart));

    const todaysTasks = allTasks
      .filter((t) => t.status !== "completed")
      .map((t) => ({
        ...t,
        completedAt: t.completedAt ? t.completedAt.toISOString() : null,
        createdAt: t.createdAt.toISOString(),
        dueDate: t.dueDate ?? null,
        description: t.description ?? null,
        subject: t.subject ?? null,
        estimatedMinutes: t.estimatedMinutes ?? null,
      }));

    const upcomingDeadlines = todaysTasks.filter((t) => {
      if (!t.dueDate) return false;
      const due = new Date(t.dueDate);
      return due >= todayStart && due < new Date(todayStart.getTime() + 3 * 24 * 60 * 60 * 1000);
    });

    const yesterdayFocus = yesterdaySessions.reduce((s, p) => s + (p.focusedMinutes ?? 0), 0);
    const yesterdayScore = yesterdaySessions.length > 0 ? Math.min(10, yesterdayFocus / 10) : null;

    const hour = now.getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const urgentCount = todaysTasks.filter((t) => t.priority === "urgent").length;
    const motivational = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];
    const focusGoal = todaysTasks.length > 0
      ? `Complete ${Math.min(3, todaysTasks.length)} tasks and do 1 focused study session`
      : "Set up your tasks for the day and start a focus session";

    const spokenBriefing = `${greeting}! ${motivational} You have ${todaysTasks.length} tasks today${urgentCount > 0 ? `, including ${urgentCount} urgent ones` : ""}. ${upcomingDeadlines.length > 0 ? `${upcomingDeadlines.length} deadlines are coming up soon.` : ""} Your focus goal: ${focusGoal}.`;

    res.json({
      greeting: `${greeting}!`,
      todaysTasks,
      upcomingDeadlines,
      focusGoal,
      motivationalMessage: motivational,
      yesterdayScore,
      spokenBriefing,
      generatedAt: now.toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.get("/evening", async (_req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const allTasks = await db.select().from(tasksTable);
    const todaySessions = await db.select().from(pomodoroSessionsTable)
      .where(gte(pomodoroSessionsTable.startedAt, todayStart));
    const stressToday = await db.select().from(stressEventsTable)
      .where(gte(stressEventsTable.createdAt, todayStart));

    const completed = allTasks.filter((t) => t.completedAt && t.completedAt >= todayStart).length;
    const total = allTasks.filter((t) => t.createdAt >= todayStart || t.completedAt).length;
    const pending = allTasks.filter((t) => t.status === "pending");

    const rollingToTomorrow = pending.slice(0, 5).map((t) => ({
      ...t,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
      dueDate: t.dueDate ?? null,
      description: t.description ?? null,
      subject: t.subject ?? null,
      estimatedMinutes: t.estimatedMinutes ?? null,
    }));

    const focusMinutes = todaySessions.reduce((s, p) => s + (p.focusedMinutes ?? 0), 0);
    const avgStress = stressToday.length > 0
      ? stressToday.reduce((s, e) => s + e.level, 0) / stressToday.length : 0;
    const productivityScore = Math.min(10, completed * 0.8 + focusMinutes / 15);

    const wellnessCheck = avgStress > 7 ? "You've had a stressful day. Rest well tonight." :
      avgStress > 4 ? "Moderate stress today. Wind down gently." :
      "You handled today well. Great job!";

    const summary = `Day ${completed > 0 ? "complete" : "in progress"}: ${completed} tasks done, ${focusMinutes} minutes focused.`;
    const spokenSummary = `You completed ${completed} of ${total || completed} tasks today. ${pending.length > 0 ? `${Math.min(pending.length, 5)} are rolling to tomorrow.` : "You cleared your board!"} Focus time: ${focusMinutes} minutes. ${wellnessCheck} Sleep well!`;

    res.json({
      summary,
      completedTasks: completed,
      totalTasks: total || completed,
      rollingToTomorrow,
      focusMinutesToday: focusMinutes,
      productivityScore,
      wellnessCheck,
      spokenSummary,
      generatedAt: now.toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
