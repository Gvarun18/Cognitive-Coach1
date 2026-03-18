import { Router } from "express";
import { db } from "@workspace/db";
import { chatMessagesTable } from "@workspace/db/schema";
import { desc, eq } from "drizzle-orm";
import { SendChatMessageBody, GetChatHistoryQueryParams } from "@workspace/api-zod";

const router = Router();

function detectEmotion(message: string): string {
  const lower = message.toLowerCase();
  if (/don.t (get|understand)|confused|what does|huh|what\?|i.m lost/i.test(lower)) return "confused";
  if (/stressed|overwhelm|panic|too much|can.t do/i.test(lower)) return "stressed";
  if (/frustrated|annoying|stupid|hate|ugh|argh/i.test(lower)) return "frustrated";
  if (/got it|understand|easy|simple|i know|confident|sure/i.test(lower)) return "confident";
  return "neutral";
}

function getVoiceTone(emotion: string, providedEmotion?: string | null): string {
  const e = providedEmotion ?? emotion;
  if (e === "stressed") return "calm_slow";
  if (e === "confident") return "energetic_fast";
  if (e === "confused") return "simplified_reassuring";
  if (e === "frustrated") return "empathetic";
  return "neutral";
}

function buildSocraticResponse(message: string, emotion: string, mode: string): string {
  const lower = message.toLowerCase();

  if (mode === "explain") {
    return `Let me break this down for you. ${message.length > 20 ? "This concept involves several layers. " : ""}What specific part would you like me to expand on first?`;
  }

  if (mode === "quiz") {
    return `Great! Here's a question to test your understanding: Based on what you know, how would you apply this concept to a real scenario?`;
  }

  if (emotion === "stressed" || emotion === "frustrated") {
    return `Take a breath — you're doing better than you think. Let's slow down. Can you tell me what you already know about this topic? Even a small piece is a great starting point.`;
  }

  if (emotion === "confused") {
    return `That's a great place to be — confusion means you're at the edge of your understanding. Let's simplify: What's the one thing that makes this topic confusing for you right now?`;
  }

  if (emotion === "confident") {
    return `Excellent! Since you're feeling strong on this, let's go deeper. Can you explain this concept as if you were teaching it to someone who has never heard of it before?`;
  }

  const socraticQuestions = [
    "What do you already know about this topic? Let's build from there.",
    "Interesting! What do you think would happen if we changed one key variable here?",
    "Before I respond — what's your intuition telling you? Why do you think that might be?",
    "Can you break this problem into smaller parts? What would be step one?",
    "What evidence do you have to support that conclusion?",
    "How does this connect to something you've learned before?",
    "What would be the opposite of that idea, and why might that be wrong?",
    "If you had to guess the answer, what would it be, and why?",
  ];

  return socraticQuestions[Math.floor(Math.random() * socraticQuestions.length)];
}

router.post("/message", async (req, res) => {
  try {
    const body = SendChatMessageBody.parse(req.body);
    const detectedEmotion = detectEmotion(body.message);
    const finalEmotion = body.emotionState ?? detectedEmotion;
    const voiceTone = getVoiceTone(detectedEmotion, body.emotionState);
    const mode = body.mode ?? "socratic";

    const response = buildSocraticResponse(body.message, finalEmotion, mode);

    const followUpQuestions: Record<string, string> = {
      confused: "What would make this clearer for you?",
      stressed: "Which part feels most manageable right now?",
      confident: "How would you teach this to someone else?",
      frustrated: "What would help you feel more in control right now?",
      neutral: "What's the next step in your understanding?",
    };

    await db.insert(chatMessagesTable).values({
      role: "user",
      content: body.message,
      emotionState: finalEmotion,
      voiceTone: voiceTone,
      subjectId: body.subjectId ?? null,
    });

    const [assistantMsg] = await db.insert(chatMessagesTable).values({
      role: "assistant",
      content: response,
      emotionState: finalEmotion,
      voiceTone: voiceTone,
      subjectId: body.subjectId ?? null,
    }).returning();

    res.json({
      id: assistantMsg.id,
      response,
      voiceTone,
      detectedEmotion: finalEmotion,
      followUpQuestion: followUpQuestions[finalEmotion] ?? null,
      confidenceAdaptation: finalEmotion === "confident" ? "Increasing difficulty" : finalEmotion === "confused" ? "Simplifying explanations" : null,
      subject: null,
    });
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

router.get("/history", async (req, res) => {
  try {
    const q = GetChatHistoryQueryParams.safeParse(req.query);
    const limit = q.success ? (q.data.limit ?? 50) : 50;
    const subjectId = q.success ? q.data.subjectId : undefined;

    let messages = await db
      .select()
      .from(chatMessagesTable)
      .orderBy(desc(chatMessagesTable.createdAt))
      .limit(limit);

    if (subjectId) {
      messages = messages.filter((m) => m.subjectId === subjectId);
    }

    res.json(
      messages.reverse().map((m) => ({
        ...m,
        emotionState: m.emotionState ?? null,
        voiceTone: m.voiceTone ?? null,
        subjectId: m.subjectId ?? null,
        createdAt: m.createdAt.toISOString(),
      }))
    );
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
