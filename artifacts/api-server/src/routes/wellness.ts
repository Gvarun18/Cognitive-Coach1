import { Router } from "express";
import { db } from "@workspace/db";
import { stressEventsTable } from "@workspace/db/schema";
import { gte } from "drizzle-orm";
import { LogStressEventBody } from "@workspace/api-zod";

const router = Router();

const recoveryActivities = [
  "5-minute breathing exercise",
  "Short 10-minute walk",
  "Drink a glass of water",
  "Stretch at your desk for 2 minutes",
  "Listen to calming music for 5 minutes",
  "Step outside for fresh air",
  "Quick power nap (15 minutes)",
  "Journal 3 things you're grateful for",
];

async function computeWellnessStatus() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const events = await db
    .select()
    .from(stressEventsTable)
    .where(gte(stressEventsTable.createdAt, weekAgo));

  const highStress = events.filter((e) => e.level >= 7).length;
  const avgStress = events.length > 0 ? events.reduce((s, e) => s + e.level, 0) / events.length : 0;

  let burnoutRisk: string;
  let interventionMessage: string | null = null;
  let shouldBlockTime = false;
  let blockedMinutes: number | null = null;

  if (highStress >= 4 || avgStress >= 7.5) {
    burnoutRisk = "critical";
    interventionMessage = `You've had ${highStress} high-stress sessions this week. I'm blocking 30 minutes tonight for a break — you've earned it.`;
    shouldBlockTime = true;
    blockedMinutes = 30;
  } else if (highStress >= 2 || avgStress >= 6) {
    burnoutRisk = "high";
    interventionMessage = "Your stress levels have been elevated. Consider taking a 15-minute break before continuing.";
    shouldBlockTime = true;
    blockedMinutes = 15;
  } else if (avgStress >= 4) {
    burnoutRisk = "medium";
    interventionMessage = "You're managing well, but remember to take breaks!";
    shouldBlockTime = false;
  } else {
    burnoutRisk = "low";
  }

  const shuffled = [...recoveryActivities].sort(() => Math.random() - 0.5).slice(0, 3);

  return {
    burnoutRisk,
    stressLevel: avgStress,
    highStressSessionsThisWeek: highStress,
    recoveryActivities: shuffled,
    interventionMessage,
    shouldBlockTime,
    blockedMinutes,
  };
}

router.get("/status", async (_req, res) => {
  try {
    const status = await computeWellnessStatus();
    res.json(status);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.post("/log-stress", async (req, res) => {
  try {
    const body = LogStressEventBody.parse(req.body);
    await db.insert(stressEventsTable).values({
      level: body.level,
      context: body.context ?? null,
      emotionDetected: body.emotionDetected ?? null,
    });
    const status = await computeWellnessStatus();
    res.json(status);
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

export default router;
