import { Router } from "express";
import { db } from "@workspace/db";
import { teamMembersTable, teamCheckinsTable } from "@workspace/db/schema";
import { eq, gte } from "drizzle-orm";
import { AddTeamMemberBody, TeamCheckinBody } from "@workspace/api-zod";

const router = Router();

function mapMember(m: typeof teamMembersTable.$inferSelect) {
  return {
    ...m,
    role: m.role ?? null,
    lastCheckinAt: m.lastCheckinAt ? m.lastCheckinAt.toISOString() : null,
    createdAt: m.createdAt.toISOString(),
  };
}

router.get("/members", async (_req, res) => {
  try {
    const members = await db.select().from(teamMembersTable);
    const total = members.reduce((s, m) => s + m.taskCount, 0);
    const mapped = members.map((m) => ({
      ...mapMember(m),
      workloadPercentage: total > 0 ? (m.taskCount / total) * 100 : 0,
    }));
    res.json(mapped);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

router.post("/members", async (req, res) => {
  try {
    const body = AddTeamMemberBody.parse(req.body);
    const [member] = await db
      .insert(teamMembersTable)
      .values({
        name: body.name,
        role: body.role ?? null,
        taskCount: 0,
        completedTaskCount: 0,
        workloadPercentage: 0,
        status: "active",
      })
      .returning();
    res.status(201).json(mapMember(member));
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.post("/checkin", async (req, res) => {
  try {
    const body = TeamCheckinBody.parse(req.body);
    const [member] = await db.select().from(teamMembersTable).where(eq(teamMembersTable.id, body.memberId));
    if (!member) return res.status(404).json({ error: "Member not found" });

    await db.insert(teamCheckinsTable).values({
      memberId: body.memberId,
      update: body.update,
      tasksDone: body.tasksDone ?? 0,
      stressLevel: body.stressLevel ?? 0.5,
    });

    const newCompleted = member.completedTaskCount + (body.tasksDone ?? 0);
    const newStatus = (body.stressLevel ?? 0.5) > 0.7 ? "overloaded" : "active";

    await db.update(teamMembersTable).set({
      completedTaskCount: newCompleted,
      lastCheckinAt: new Date(),
      status: newStatus,
    }).where(eq(teamMembersTable.id, body.memberId));

    // Generate briefing
    const allMembers = await db.select().from(teamMembersTable);
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentCheckins = await db.select().from(teamCheckinsTable).where(gte(teamCheckinsTable.createdAt, dayAgo));

    const total = allMembers.reduce((s, m) => s + m.taskCount, 0);
    const workloadAlerts: string[] = [];
    const memberSummaries = allMembers.map((m) => {
      const pct = total > 0 ? (m.taskCount / total) * 100 : 0;
      if (pct > 50 && allMembers.length > 1) {
        workloadAlerts.push(`${m.name} has taken ${pct.toFixed(0)}% of tasks — team, let's redistribute!`);
      }
      const checkin = recentCheckins.find((c) => c.memberId === m.id);
      return {
        memberId: m.id,
        name: m.name,
        update: checkin?.update ?? "No check-in today",
        workloadPercentage: pct,
        status: m.status,
      };
    });

    const synthesized = memberSummaries.map((m) => `${m.name}: ${m.update}`).join(" | ");

    const briefing = {
      synthesizedBriefing: `Team update: ${synthesized}`,
      workloadAlerts,
      memberSummaries,
      recommendations: workloadAlerts.length > 0 ? ["Redistribute tasks from overloaded members"] : ["Team workload is balanced"],
      generatedAt: new Date().toISOString(),
    };

    res.json(briefing);
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.get("/briefing", async (_req, res) => {
  try {
    const allMembers = await db.select().from(teamMembersTable);
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentCheckins = await db.select().from(teamCheckinsTable).where(gte(teamCheckinsTable.createdAt, dayAgo));

    const total = allMembers.reduce((s, m) => s + m.taskCount, 0);
    const workloadAlerts: string[] = [];
    const memberSummaries = allMembers.map((m) => {
      const pct = total > 0 ? (m.taskCount / total) * 100 : 0;
      if (pct > 50 && allMembers.length > 1) {
        workloadAlerts.push(`${m.name} has taken ${pct.toFixed(0)}% of tasks!`);
      }
      const checkin = recentCheckins.find((c) => c.memberId === m.id);
      return {
        memberId: m.id,
        name: m.name,
        update: checkin?.update ?? "No check-in today",
        workloadPercentage: pct,
        status: m.status,
      };
    });

    const synthesized = memberSummaries.length > 0
      ? memberSummaries.map((m) => `${m.name}: ${m.update}`).join(" | ")
      : "No team members added yet. Add your team to get started!";

    res.json({
      synthesizedBriefing: synthesized,
      workloadAlerts,
      memberSummaries,
      recommendations: workloadAlerts.length > 0 ? ["Redistribute tasks from overloaded members"] : ["Team is operating well"],
      generatedAt: new Date().toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
