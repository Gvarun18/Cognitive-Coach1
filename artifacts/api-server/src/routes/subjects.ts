import { Router } from "express";
import { db } from "@workspace/db";
import { subjectsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { CreateSubjectBody, UpdateSubjectBody } from "@workspace/api-zod";

const router = Router();

const studyStrategies: Record<string, string> = {
  Math: "Practice problems daily. Start with easier ones to build confidence, then tackle harder ones.",
  Science: "Use concept maps and connect theory to real-world examples.",
  History: "Create timelines and focus on cause-and-effect relationships.",
  Languages: "Immerse daily — vocabulary, reading, and speaking practice.",
  Coding: "Build projects! Apply concepts immediately after learning them.",
};

function mapSubject(s: typeof subjectsTable.$inferSelect) {
  let weakAreas: string[] = [];
  try { weakAreas = JSON.parse(s.weakAreas); } catch {}
  return {
    ...s,
    emoji: s.emoji ?? null,
    lastStudied: s.lastStudied ? s.lastStudied.toISOString() : null,
    studyStrategy: s.studyStrategy ?? null,
    createdAt: s.createdAt.toISOString(),
    weakAreas,
  };
}

router.get("/", async (_req, res) => {
  try {
    const subjects = await db.select().from(subjectsTable).orderBy(subjectsTable.name);
    res.json(subjects.map(mapSubject));
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateSubjectBody.parse(req.body);
    const strategy = studyStrategies[body.name] ?? null;
    const [subject] = await db
      .insert(subjectsTable)
      .values({
        name: body.name,
        emoji: body.emoji ?? null,
        confidenceScore: 0.5,
        totalStudyMinutes: 0,
        sessionsCount: 0,
        weakAreas: "[]",
        studyStrategy: strategy,
      })
      .returning();
    res.status(201).json(mapSubject(subject));
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateSubjectBody.parse(req.body);
    const [existing] = await db.select().from(subjectsTable).where(eq(subjectsTable.id, id));
    if (!existing) return res.status(404).json({ error: "Not found" });

    const updates: Record<string, unknown> = {};
    if (body.confidenceScore !== undefined && body.confidenceScore !== null) {
      updates.confidenceScore = body.confidenceScore;
    }
    if (body.studyMinutesAdd) {
      updates.totalStudyMinutes = existing.totalStudyMinutes + body.studyMinutesAdd;
      updates.sessionsCount = existing.sessionsCount + 1;
      updates.lastStudied = new Date();
    }
    if (body.weakAreas) {
      updates.weakAreas = JSON.stringify(body.weakAreas);
    }
    if (body.studyStrategy !== undefined) {
      updates.studyStrategy = body.studyStrategy;
    }

    const [subject] = await db
      .update(subjectsTable)
      .set(updates)
      .where(eq(subjectsTable.id, id))
      .returning();

    res.json(mapSubject(subject));
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

export default router;
