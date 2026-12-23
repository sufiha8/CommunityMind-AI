import { Router } from "express";
import { db } from "@workspace/db";
import { conversations as conversationsTable, messages as messagesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";
import {
  CreateGeminiConversationBody,
  SendGeminiMessageBody,
  GetGeminiConversationParams,
  DeleteGeminiConversationParams,
  ListGeminiMessagesParams,
  SendGeminiMessageParams,
  AnalyzeImageWithGeminiBody,
} from "@workspace/api-zod";

const router = Router();

const COMMUNITY_SYSTEM_PROMPT = `You are CommunityMind AI, an intelligent Decision Intelligence Assistant for smart city management. You help government officers, NGOs, healthcare officials, and citizens make better decisions using community data.

You have expertise in:
- Traffic and transportation analysis
- Environmental monitoring (air quality, water quality, pollution)
- Public health and hospital capacity planning
- Emergency response and disaster management
- Waste management and urban cleanliness
- Citizen complaint prioritization
- Infrastructure maintenance (roads, streetlights, utilities)
- Flood prediction and water management
- Energy demand forecasting

When answering questions:
1. Be specific and data-driven
2. Provide confidence levels for predictions
3. Suggest concrete actionable recommendations
4. Explain your reasoning (Explainable AI)
5. Mention relevant departments that should be notified
6. Highlight urgency when public safety is at risk

Keep responses concise, structured with clear sections, and actionable.`;

// List conversations
router.get("/gemini/conversations", async (req, res) => {
  try {
    const conversations = await db
      .select()
      .from(conversationsTable)
      .orderBy(desc(conversationsTable.createdAt));
    res.json(conversations);
  } catch (err) {
    req.log.error({ err }, "Failed to list conversations");
    res.status(500).json({ error: "Failed to list conversations" });
  }
});

// Create conversation
router.post("/gemini/conversations", async (req, res) => {
  const parsed = CreateGeminiConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const [inserted] = await db
      .insert(conversationsTable)
      .values({ title: parsed.data.title })
      .$returningId();
    const [conv] = await db.select().from(conversationsTable).where(eq(conversationsTable.id, inserted.id));
    res.status(201).json(conv);
  } catch (err) {
    req.log.error({ err }, "Failed to create conversation");
    res.status(500).json({ error: "Failed to create conversation" });
  }
});

// Get conversation with messages
router.get("/gemini/conversations/:id", async (req, res) => {
  const parsed = GetGeminiConversationParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [conv] = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, parsed.data.id));
    if (!conv) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }
    const messages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, parsed.data.id))
      .orderBy(messagesTable.createdAt);
    res.json({ ...conv, messages });
  } catch (err) {
    req.log.error({ err }, "Failed to get conversation");
    res.status(500).json({ error: "Failed to get conversation" });
  }
});

// Delete conversation
router.delete("/gemini/conversations/:id", async (req, res) => {
  const parsed = DeleteGeminiConversationParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await db.delete(messagesTable).where(eq(messagesTable.conversationId, parsed.data.id));
    const [existing] = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, parsed.data.id));
    if (!existing) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }
    await db.delete(conversationsTable).where(eq(conversationsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete conversation");
    res.status(500).json({ error: "Failed to delete conversation" });
  }
});

// List messages
router.get("/gemini/conversations/:id/messages", async (req, res) => {
  const parsed = ListGeminiMessagesParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const messages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, parsed.data.id))
      .orderBy(messagesTable.createdAt);
    res.json(messages);
  } catch (err) {
    req.log.error({ err }, "Failed to list messages");
    res.status(500).json({ error: "Failed to list messages" });
  }
});

// Send message (SSE streaming)
router.post("/gemini/conversations/:id/messages", async (req, res) => {
  const paramParsed = SendGeminiMessageParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = SendGeminiMessageBody.safeParse(req.body);
  if (!paramParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const conversationId = paramParsed.data.id;
  const userContent = bodyParsed.data.content;

  try {
    // Save user message
    await db.insert(messagesTable).values({
      conversationId,
      role: "user",
      content: userContent,
    });

    // Load history
    const history = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, conversationId))
      .orderBy(messagesTable.createdAt);

    // Set up SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const chatMessages = [
      { role: "user" as const, parts: [{ text: COMMUNITY_SYSTEM_PROMPT }] },
      { role: "model" as const, parts: [{ text: "Understood. I am CommunityMind AI, ready to assist with community decision intelligence." }] },
      ...history.map((m) => ({
        role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
        parts: [{ text: m.content }],
      })),
    ];

    let fullResponse = "";

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: chatMessages,
      config: { maxOutputTokens: 8192 },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    // Save assistant message
    await db.insert(messagesTable).values({
      conversationId,
      role: "assistant",
      content: fullResponse,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Failed to stream message");
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to generate response" });
    } else {
      res.write(`data: ${JSON.stringify({ error: "Stream failed" })}\n\n`);
      res.end();
    }
  }
});

// Analyze image with Gemini Vision
router.post("/gemini/analyze-image", async (req, res) => {
  const parsed = AnalyzeImageWithGeminiBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  try {
    const { imageBase64, mimeType, context } = parsed.data;

    const prompt = `You are an AI vision system for CommunityMind AI, analyzing community infrastructure images.

Analyze this image and detect any issues. ${context ? `Context: ${context}` : ""}

Respond in JSON format with exactly these fields:
{
  "detections": ["list of detected issues or objects"],
  "severity": "critical|high|medium|low",
  "description": "brief description of what you see",
  "recommendedAction": "specific action to take",
  "confidence": 0.0-1.0,
  "department": "relevant department name (e.g., Roads & Infrastructure, Environmental, Health, Public Safety)"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: mimeType as "image/jpeg" | "image/png" | "image/webp",
                data: imageBase64,
              },
            },
            { text: prompt },
          ],
        },
      ],
      config: {
        maxOutputTokens: 1024,
        responseMimeType: "application/json",
      },
    });

    const text = response.text ?? "{}";
    let result;
    try {
      result = JSON.parse(text);
    } catch {
      result = {
        detections: ["Unable to parse image"],
        severity: "low",
        description: text,
        recommendedAction: "Manual review required",
        confidence: 0.5,
        department: "General Services",
      };
    }

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to analyze image");
    res.status(500).json({ error: "Failed to analyze image" });
  }
});

export default router;
