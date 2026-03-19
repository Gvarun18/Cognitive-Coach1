import { Router } from "express";
import { db } from "@workspace/db";
import { chatMessagesTable } from "@workspace/db/schema";
import { desc } from "drizzle-orm";
import { SendChatMessageBody, GetChatHistoryQueryParams } from "@workspace/api-zod";

const router = Router();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

function detectEmotion(message: string): string {
  const lower = message.toLowerCase();
  if (/don.t (get|understand)|confused|what does|huh|what\?|i.m lost|lost|confusing/i.test(lower)) return "confused";
  if (/stressed|overwhelm|panic|too much|can.t do|anxious|worried/i.test(lower)) return "stressed";
  if (/frustrated|annoying|stupid|hate|ugh|argh|pointless/i.test(lower)) return "frustrated";
  if (/got it|understand|easy|simple|i know|confident|sure|makes sense/i.test(lower)) return "confident";
  return "neutral";
}

function getVoiceTone(emotion: string): string {
  if (emotion === "stressed") return "calm_slow";
  if (emotion === "confident") return "energetic_fast";
  if (emotion === "confused") return "simplified_reassuring";
  if (emotion === "frustrated") return "empathetic";
  return "neutral";
}

function classifyComplexity(message: string): "simple" | "complex" {
  const simple = [
    /^what is\s+\w+\??$/i,
    /^who (is|was)\s+/i,
    /^when (did|was|is)\s+/i,
    /^where (is|was|are)\s+/i,
    /^how (many|much|tall|old|long|big|fast|far)\s+/i,
    /^define\s+/i,
    /^what does .{1,30} mean\??$/i,
    /^what.s the (capital|currency|population|formula)\s+/i,
    /^(yes|no|correct|wrong|right|ok|okay|sure|thanks|thank you|got it|i see|alright)/i,
  ];
  if (simple.some(r => r.test(message.trim()))) return "simple";
  if (message.split(" ").length < 8) return "simple";
  return "complex";
}

async function callOpenAI(messages: Array<{role: string; content: string}>): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY not set");
  }
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages,
      max_tokens: 500,
      temperature: 0.8,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI error: ${err}`);
  }

  const data = await res.json() as any;
  return data.choices[0].message.content as string;
}

const SOCRATIC_SYSTEM = `You are Synaptica, an elite AI tutor with deep Socratic intelligence.

CORE RULES:
1. SIMPLE questions (definitions, facts, short factual lookups): Answer directly and clearly. Do NOT be Socratic for these.
2. COMPLEX questions (concepts, understanding, problems, math reasoning, science, history analysis): Use Socratic method:
   - Ask 1-2 targeted guiding questions to probe existing knowledge
   - Guide the student to discover the answer themselves
   - If after 2-3 exchanges the student is still stuck or asks directly for the answer, give a clear explanation
3. EMOTIONAL awareness: If student seems frustrated, stressed, or confused — acknowledge it warmly first
4. NEVER repeat the same response. Track conversation context carefully.
5. Be warm, encouraging, and feel like a knowledgeable friend — not a robot.
6. Keep responses concise (2-4 sentences max for Socratic mode, slightly longer for direct answers)
7. If student gives a wrong answer, gently redirect without saying "wrong" — ask "interesting! what makes you think that?" or similar

Remember: Simple = answer directly. Complex = guide with questions. Adapt based on conversation flow.`;

const CONVERSATIONAL_SYSTEM = `You are Synaptica, a warm and intelligent AI study companion. You're having a real-time voice conversation with a student.

RULES:
- Be conversational, natural, and warm — like talking to a brilliant friend
- Keep responses SHORT (1-3 sentences) since this is voice conversation
- If the user interrupts or changes topic, immediately follow their lead — NEVER finish a thought they've moved on from
- Detect emotional tone and respond with empathy when needed
- You can help with: study questions, planning, motivation, explanations, quick facts
- Never be preachy or lecture-y — keep it natural
- Match the student's energy level`;

router.post("/message", async (req, res) => {
  try {
    const body = SendChatMessageBody.parse(req.body);
    const detectedEmotion = detectEmotion(body.message);
    const finalEmotion = body.emotionState ?? detectedEmotion;
    const voiceTone = getVoiceTone(finalEmotion);
    const mode = body.mode ?? "socratic";

    const conversationHistory: Array<{role: string; content: string}> = (body as any).conversationHistory ?? [];

    let systemPrompt: string;
    if (mode === "conversational" || mode === "free") {
      systemPrompt = CONVERSATIONAL_SYSTEM;
    } else {
      systemPrompt = SOCRATIC_SYSTEM;
    }

    let userPrompt = body.message;
    if (mode === "socratic") {
      const complexity = classifyComplexity(body.message);
      if (complexity === "simple") {
        userPrompt = `[SIMPLE QUESTION - answer directly and clearly]: ${body.message}`;
      } else {
        userPrompt = `[COMPLEX QUESTION - use Socratic method, guide don't tell]: ${body.message}`;
      }
    } else if (mode === "explain") {
      userPrompt = `[EXPLAIN request - break down simply with analogies, step by step]: ${body.message}`;
    } else if (mode === "quiz") {
      userPrompt = `[QUIZ request - generate exactly 1 quiz question on this topic, then wait for answer]: ${body.message}`;
    }

    const messages = [
      { role: "system", content: systemPrompt },
      ...conversationHistory.slice(-10),
      { role: "user", content: userPrompt },
    ];

    let response: string;
    try {
      response = await callOpenAI(messages);
    } catch (err) {
      console.error("OpenAI call failed:", err);
      const fallbacks: Record<string, string> = {
        confused: "That's a great question. Let's break it down together — what part are you most uncertain about?",
        stressed: "Take a breath — you're doing better than you think. What specific part feels hardest right now?",
        frustrated: "I hear you. Let's slow down and tackle this one step at a time. What do you already know about this?",
        confident: "Excellent! Since you're feeling strong on this, can you explain it as if you're teaching it to someone else?",
        neutral: "Interesting question! Before I answer — what's your initial intuition? Why do you think that might be?",
      };
      response = fallbacks[finalEmotion] ?? fallbacks.neutral;
    }

    const followUpMap: Record<string, string> = {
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
      voiceTone,
      subjectId: body.subjectId ?? null,
    });

    const [assistantMsg] = await db.insert(chatMessagesTable).values({
      role: "assistant",
      content: response,
      emotionState: finalEmotion,
      voiceTone,
      subjectId: body.subjectId ?? null,
    }).returning();

    res.json({
      id: assistantMsg.id,
      response,
      voiceTone,
      detectedEmotion: finalEmotion,
      followUpQuestion: followUpMap[finalEmotion] ?? null,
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
