import { Router } from "express";
import { db } from "@workspace/db";
import { remindersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  CreateReminderBody,
  UpdateReminderBody,
} from "@workspace/api-zod";

const router = Router();

function mapReminder(r: typeof remindersTable.$inferSelect) {
  return {
    ...r,
    description: r.description ?? null,
    snoozedUntil: r.snoozedUntil ?? null,
    relatedTaskId: r.relatedTaskId ?? null,
    chainedReminders: [] as string[],
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/", async (_req, res) => {
  try {
    const reminders = await db.select().from(remindersTable).orderBy(remindersTable.reminderTime);
    res.json(reminders.map(mapReminder));
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateReminderBody.parse(req.body);
    const chainedReminders: string[] = [];

    if (body.autoChain && body.reminderTime) {
      const baseTime = new Date(body.reminderTime);
      if (!isNaN(baseTime.getTime())) {
        const revisionTime = new Date(baseTime.getTime() - 2 * 60 * 60 * 1000);
        const sleepTime = new Date(baseTime.getTime() - 8 * 60 * 60 * 1000);
        chainedReminders.push(
          `Revision reminder at ${revisionTime.toISOString()}`,
          `Sleep reminder at ${sleepTime.toISOString()}`
        );
      }
    }

    const [reminder] = await db
      .insert(remindersTable)
      .values({
        title: body.title,
        description: body.description ?? null,
        reminderTime: body.reminderTime,
        urgency: body.urgency ?? "medium",
        status: "pending",
        relatedTaskId: body.relatedTaskId ?? null,
        autoChain: body.autoChain ?? false,
      })
      .returning();

    res.status(201).json({ ...mapReminder(reminder), chainedReminders });
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateReminderBody.parse(req.body);
    const updates: Record<string, unknown> = {};
    if (body.status) updates.status = body.status;
    if (body.snoozedUntil !== undefined) updates.snoozedUntil = body.snoozedUntil;
    if (body.snoozeMinutes) {
      const snoozeUntil = new Date(Date.now() + body.snoozeMinutes * 60 * 1000);
      updates.snoozedUntil = snoozeUntil.toISOString();
      updates.status = "snoozed";
    }
    const [reminder] = await db
      .update(remindersTable)
      .set(updates)
      .where(eq(remindersTable.id, id))
      .returning();
    if (!reminder) return res.status(404).json({ error: "Not found" });
    res.json(mapReminder(reminder));
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(remindersTable).where(eq(remindersTable.id, id));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
