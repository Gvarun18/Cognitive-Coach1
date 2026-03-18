import { Router } from "express";
import { db } from "@workspace/db";
import { tasksTable, pomodoroSessionsTable, stressEventsTable } from "@workspace/db/schema";
import { gte } from "drizzle-orm";
import { GetProductivityStatsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/stats", async (req, res) => {
  try {
    const q = GetProductivityStatsQueryParams.safeParse(req.query);
    const period = q.success ? (q.data.period ?? "week") : "week";

    const now = new Date();
    let startDate: Date;
    if (period === "today") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === "month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const [tasks, sessions, stressEvents] = await Promise.all([
      db.select().from(tasksTable).where(gte(tasksTable.createdAt, startDate)),
      db.select().from(pomodoroSessionsTable).where(gte(pomodoroSessionsTable.startedAt, startDate)),
      db.select().from(stressEventsTable).where(gte(stressEventsTable.createdAt, startDate)),
    ]);

    const completedTasks = tasks.filter((t) => t.status === "completed").length;
    const totalFocusMinutes = sessions.reduce((s, p) => s + (p.focusedMinutes ?? 0), 0);
    const avgFocusScore = sessions.length > 0
      ? sessions.reduce((s, p) => s + (p.focusScore ?? 0), 0) / sessions.length : 0;
    const productivityScore = Math.min(10, (completedTasks * 0.5) + (totalFocusMinutes / 60) * 0.3 + avgFocusScore * 2);

    const moodAvg = stressEvents.length > 0
      ? stressEvents.reduce((s, e) => s + e.level, 0) / stressEvents.length : 5;
    const moodTrend = moodAvg < 4 ? "improving" : moodAvg > 6 ? "declining" : "stable";

    const peakProductivityHour = sessions.length > 0
      ? sessions.reduce((best, s) => {
          const hour = s.startedAt.getHours();
          return (s.focusScore ?? 0) > (best.score ?? 0) ? { hour, score: s.focusScore ?? 0 } : best;
        }, { hour: 9, score: 0 }).hour
      : null;

    // Daily breakdown for last 7 days
    const dailyBreakdown = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dStr = d.toISOString().split("T")[0];
      const dayTasks = tasks.filter((t) => t.completedAt?.toISOString().startsWith(dStr)).length;
      const daySessions = sessions.filter((s) => s.startedAt.toISOString().startsWith(dStr));
      const dayFocus = daySessions.reduce((s, p) => s + (p.focusedMinutes ?? 0), 0);
      const dayScore = Math.min(10, dayTasks * 0.7 + dayFocus / 30);
      dailyBreakdown.push({ date: dStr, focusMinutes: dayFocus, tasksCompleted: dayTasks, productivityScore: dayScore });
    }

    // Streak calculation
    let streakDays = 0;
    for (let i = 0; i <= 30; i++) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dStr = d.toISOString().split("T")[0];
      const hasActivity = tasks.some((t) => t.completedAt?.toISOString().startsWith(dStr)) ||
        sessions.some((s) => s.startedAt.toISOString().startsWith(dStr));
      if (hasActivity) streakDays++;
      else break;
    }

    res.json({
      period,
      totalFocusMinutes,
      tasksCompleted: completedTasks,
      tasksTotal: tasks.length,
      pomodoroSessionsCount: sessions.length,
      averageFocusScore: avgFocusScore,
      peakProductivityHour,
      streakDays,
      productivityScore,
      moodTrend,
      dailyBreakdown,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.get("/weekly-report", async (_req, res) => {
  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [tasks, sessions] = await Promise.all([
      db.select().from(tasksTable).where(gte(tasksTable.createdAt, weekAgo)),
      db.select().from(pomodoroSessionsTable).where(gte(pomodoroSessionsTable.startedAt, weekAgo)),
    ]);

    const completed = tasks.filter((t) => t.status === "completed").length;
    const totalFocusMinutes = sessions.reduce((s, p) => s + (p.focusedMinutes ?? 0), 0);
    const studyHours = totalFocusMinutes / 60;
    const avgFocusLast = sessions.slice(-Math.ceil(sessions.length / 2)).reduce((s, p) => s + (p.focusScore ?? 0), 0);
    const avgFocusFirst = sessions.slice(0, Math.floor(sessions.length / 2)).reduce((s, p) => s + (p.focusScore ?? 0), 0);
    const improvement = sessions.length > 1 ? ((avgFocusLast - avgFocusFirst) / Math.max(avgFocusFirst, 0.01)) * 100 : 0;

    const subjectCounts: Record<string, number> = {};
    sessions.forEach((s) => {
      subjectCounts[s.subject] = (subjectCounts[s.subject] ?? 0) + (s.focusedMinutes ?? 0);
    });
    const topSubjects = Object.entries(subjectCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);

    const highStressCount = await db.select().from(stressEventsTable).where(gte(stressEventsTable.createdAt, weekAgo));
    const highStress = highStressCount.filter((e) => e.level >= 7).length;
    const burnoutRisk = highStress >= 4 ? "high" : highStress >= 2 ? "medium" : "low";

    const peakHour = sessions.length > 0 ? sessions.reduce((best, s) => {
      const h = s.startedAt.getHours();
      return (s.focusScore ?? 0) > (best.score ?? 0) ? { hour: h, score: s.focusScore ?? 0 } : best;
    }, { hour: 9, score: 0 }).hour : 9;

    const spokenReport = `This week you studied ${studyHours.toFixed(1)} hours, completed ${completed} tasks, and your focus quality ${improvement > 0 ? `improved ${improvement.toFixed(0)}%` : "remained steady"}. Your peak productivity window is ${peakHour}–${peakHour + 2}AM — let's protect that time next week.`;

    const recommendations = [
      peakHour ? `Schedule deep work sessions between ${peakHour}:00 and ${peakHour + 2}:00` : "Track your peak hours for better scheduling",
      topSubjects.length > 0 ? `Focus more time on ${topSubjects[topSubjects.length - 1]} — it needs attention` : "Add subjects to track your progress",
      burnoutRisk === "high" ? "Consider scheduling a rest day — you've been working hard" : "Keep up the momentum!",
    ];

    res.json({
      weekStartDate: weekAgo.toISOString().split("T")[0],
      totalStudyHours: studyHours,
      tasksCompleted: completed,
      focusImprovement: improvement,
      peakProductivityWindow: `${peakHour}:00–${peakHour + 2}:00`,
      topSubjects,
      burnoutRisk,
      spokenReport,
      recommendations,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
