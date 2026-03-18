import { Router } from "express";
import { db } from "@workspace/db";
import { pomodoroSessionsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import {
  StartPomodoroSessionBody,
  UpdatePomodoroSessionBody,
  GetPomodoroSessionsQueryParams,
} from "@workspace/api-zod";

const router = Router();

const motivationalMessages = [
  "You're in the zone! Keep going!",
  "Every minute counts. Stay focused!",
  "Deep work creates deep results.",
  "You've got this! Stay with it.",
  "The best sessions start with small wins.",
  "Your future self will thank you.",
  "Momentum is building. Don't stop now!",
];

function mapSession(s: typeof pomodoroSessionsTable.$inferSelect) {
  return {
    ...s,
    focusedMinutes: s.focusedMinutes ?? null,
    focusScore: s.focusScore ?? null,
    motivationalMessage: s.motivationalMessage ?? null,
    notes: s.notes ?? null,
    startedAt: s.startedAt.toISOString(),
    completedAt: s.completedAt ? s.completedAt.toISOString() : null,
  };
}

router.get("/sessions", async (req, res) => {
  try {
    const q = GetPomodoroSessionsQueryParams.safeParse(req.query);
    const limit = q.success ? (q.data.limit ?? 10) : 10;
    const sessions = await db
      .select()
      .from(pomodoroSessionsTable)
      .orderBy(desc(pomodoroSessionsTable.startedAt))
      .limit(limit);
    res.json(sessions.map(mapSession));
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.post("/sessions", async (req, res) => {
  try {
    const body = StartPomodoroSessionBody.parse(req.body);

    // Abort any active sessions first
    await db
      .update(pomodoroSessionsTable)
      .set({ status: "aborted", completedAt: new Date() })
      .where(eq(pomodoroSessionsTable.status, "active"));

    const msg = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];
    const [session] = await db
      .insert(pomodoroSessionsTable)
      .values({
        subject: body.subject,
        plannedMinutes: body.plannedMinutes ?? 25,
        status: "active",
        motivationalMessage: msg,
        notes: body.notes ?? null,
      })
      .returning();

    res.status(201).json(mapSession(session));
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.get("/active", async (_req, res) => {
  try {
    const [session] = await db
      .select()
      .from(pomodoroSessionsTable)
      .where(eq(pomodoroSessionsTable.status, "active"))
      .limit(1);

    if (!session) {
      return res.json({ session: null, elapsedMinutes: null, remainingMinutes: null });
    }

    const elapsed = Math.floor((Date.now() - session.startedAt.getTime()) / 60000);
    const remaining = Math.max(0, session.plannedMinutes - elapsed);

    res.json({
      session: mapSession(session),
      elapsedMinutes: elapsed,
      remainingMinutes: remaining,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.patch("/sessions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdatePomodoroSessionBody.parse(req.body);
    const [existing] = await db
      .select()
      .from(pomodoroSessionsTable)
      .where(eq(pomodoroSessionsTable.id, id));

    if (!existing) return res.status(404).json({ error: "Not found" });

    const updates: Record<string, unknown> = { status: body.status };
    if (body.status === "completed" || body.status === "aborted") {
      updates.completedAt = new Date();
      const elapsed = body.focusedMinutes ?? Math.floor((Date.now() - existing.startedAt.getTime()) / 60000);
      updates.focusedMinutes = elapsed;
      const score = Math.min(1, elapsed / existing.plannedMinutes);
      updates.focusScore = score;
    }

    const [session] = await db
      .update(pomodoroSessionsTable)
      .set(updates)
      .where(eq(pomodoroSessionsTable.id, id))
      .returning();

    res.json(mapSession(session));
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

export default router;
