import { Router } from "express";
import { db } from "@workspace/db";
import { tasksTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import {
  CreateTaskBody,
  UpdateTaskBody,
  GetTasksQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const query = GetTasksQueryParams.safeParse(req.query);
    let tasks = await db.select().from(tasksTable).orderBy(tasksTable.createdAt);

    if (query.success && query.data.status) {
      tasks = tasks.filter((t) => t.status === query.data.status);
    }
    if (query.success && query.data.priority) {
      tasks = tasks.filter((t) => t.priority === query.data.priority);
    }

    const mapped = tasks.map((t) => ({
      ...t,
      dueDate: t.dueDate ?? null,
      description: t.description ?? null,
      subject: t.subject ?? null,
      estimatedMinutes: t.estimatedMinutes ?? null,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
    }));

    res.json(mapped);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateTaskBody.parse(req.body);
    const [task] = await db
      .insert(tasksTable)
      .values({
        title: body.title,
        description: body.description ?? null,
        priority: body.priority ?? "medium",
        status: "pending",
        dueDate: body.dueDate ?? null,
        subject: body.subject ?? null,
        estimatedMinutes: body.estimatedMinutes ?? null,
      })
      .returning();

    res.status(201).json({
      ...task,
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
      createdAt: task.createdAt.toISOString(),
    });
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.get("/daily-summary", async (_req, res) => {
  try {
    const tasks = await db.select().from(tasksTable);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTasks = tasks.filter(
      (t) => t.status !== "completed" || (t.completedAt && t.completedAt >= today)
    );

    const completed = tasks.filter(
      (t) => t.completedAt && t.completedAt >= today
    ).length;
    const pending = tasks.filter((t) => t.status === "pending").length;
    const rolled = tasks.filter((t) => t.status === "rolled_over").length;
    const urgent = tasks
      .filter((t) => t.priority === "urgent" && t.status !== "completed")
      .map((t) => ({
        ...t,
        completedAt: t.completedAt ? t.completedAt.toISOString() : null,
        createdAt: t.createdAt.toISOString(),
        dueDate: t.dueDate ?? null,
        description: t.description ?? null,
        subject: t.subject ?? null,
        estimatedMinutes: t.estimatedMinutes ?? null,
      }));

    const total = todayTasks.length + completed;
    const rate = total > 0 ? completed / total : 0;

    const summary =
      completed > 0
        ? `You completed ${completed} of ${total} tasks today. ${rolled > 0 ? `${rolled} are rolling to tomorrow.` : "Great job staying on top of things!"}`
        : `You have ${pending} tasks pending today. ${urgent.length > 0 ? `${urgent.length} are urgent — let's tackle them first!` : ""}`;

    res.json({
      totalTasks: total,
      completedTasks: completed,
      pendingTasks: pending,
      rolledOverTasks: rolled,
      urgentTasks: urgent,
      completionRate: rate,
      spokenSummary: summary,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [task] = await db
      .select()
      .from(tasksTable)
      .where(eq(tasksTable.id, id));
    if (!task) return res.status(404).json({ error: "Not found" });
    res.json({
      ...task,
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
      createdAt: task.createdAt.toISOString(),
      dueDate: task.dueDate ?? null,
      description: task.description ?? null,
      subject: task.subject ?? null,
      estimatedMinutes: task.estimatedMinutes ?? null,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateTaskBody.parse(req.body);
    const updates: Record<string, unknown> = { ...body };
    if (body.status === "completed") {
      updates.completedAt = new Date();
    }
    const [task] = await db
      .update(tasksTable)
      .set(updates)
      .where(eq(tasksTable.id, id))
      .returning();
    if (!task) return res.status(404).json({ error: "Not found" });
    res.json({
      ...task,
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
      createdAt: task.createdAt.toISOString(),
      dueDate: task.dueDate ?? null,
      description: task.description ?? null,
      subject: task.subject ?? null,
      estimatedMinutes: task.estimatedMinutes ?? null,
    });
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(tasksTable).where(eq(tasksTable.id, id));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
