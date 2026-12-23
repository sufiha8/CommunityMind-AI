import { Router } from "express";
import { db } from "@workspace/db";
import { predictionsTable, activityTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";
import {
  ListPredictionsQueryParams,
  CreatePredictionBody,
} from "@workspace/api-zod";

const router = Router();

const CATEGORY_ICONS: Record<string, string> = {
  Traffic: "car",
  Pollution: "wind",
  Hospital: "activity",
  Flood: "droplets",
  Energy: "zap",
  Water: "droplet",
  Waste: "trash-2",
  Disease: "heart-pulse",
};

// List predictions
router.get("/predictions", async (req, res) => {
  const parsed = ListPredictionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  try {
    const all = await db.select().from(predictionsTable).orderBy(desc(predictionsTable.predictedAt));
    const filtered = parsed.data.category
      ? all.filter((p) => p.category === parsed.data.category)
      : all;

    const result = filtered.map((p) => ({
      ...p,
      suggestedActions: JSON.parse(p.suggestedActions),
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to list predictions");
    res.status(500).json({ error: "Failed to list predictions" });
  }
});

// Create prediction using Gemini
router.post("/predictions", async (req, res) => {
  const parsed = CreatePredictionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { category, metric, location } = parsed.data;

  try {
    const prompt = `You are a predictive analytics AI for CommunityMind, a smart city platform.

Generate a realistic prediction for:
Category: ${category}
Metric: ${metric}
${location ? `Location: ${location}` : ""}

Respond in JSON with exactly:
{
  "currentValue": number,
  "predictedValue": number,
  "unit": "unit string",
  "confidence": 0.0-1.0,
  "trend": "up|down|stable",
  "explanation": "2-3 sentence explanation of why this prediction was made and what factors contribute",
  "suggestedActions": ["action 1", "action 2", "action 3"],
  "severity": "critical|high|medium|low"
}

Make values realistic for a mid-sized city. Confidence should reflect real uncertainty.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 1024, responseMimeType: "application/json" },
    });

    const data = JSON.parse(response.text ?? "{}");

    const [inserted] = await db
      .insert(predictionsTable)
      .values({
        category,
        metric,
        currentValue: data.currentValue ?? 50,
        predictedValue: data.predictedValue ?? 60,
        unit: data.unit ?? "",
        confidence: data.confidence ?? 0.75,
        trend: data.trend ?? "stable",
        explanation: data.explanation ?? "",
        suggestedActions: JSON.stringify(data.suggestedActions ?? []),
        severity: data.severity ?? "medium",
        location: location ?? null,
      })
      .$returningId();

    const [pred] = await db.select().from(predictionsTable).where(eq(predictionsTable.id, inserted.id));
    if (!pred) throw new Error("Inserted prediction could not be retrieved");

    // Log activity
    await db.insert(activityTable).values({
      type: "prediction",
      title: `AI Prediction: ${category} - ${metric}`,
      description: `Confidence: ${Math.round((data.confidence ?? 0.75) * 100)}% | Trend: ${data.trend ?? "stable"}`,
      severity: data.severity ?? "medium",
    });

    res.status(201).json({
      ...pred,
      suggestedActions: JSON.parse(pred.suggestedActions),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create prediction");
    res.status(500).json({ error: "Failed to create prediction" });
  }
});

// Get prediction categories summary
router.get("/predictions/categories", async (req, res) => {
  try {
    const predictions = await db
      .select()
      .from(predictionsTable)
      .orderBy(desc(predictionsTable.predictedAt));

    const byCategory: Record<string, typeof predictions> = {};
    for (const p of predictions) {
      if (!byCategory[p.category]) byCategory[p.category] = [];
      byCategory[p.category].push(p);
    }

    const categories = Object.entries(byCategory).map(([category, preds]) => {
      const latest = preds[0];
      return {
        category,
        icon: CATEGORY_ICONS[category] || "bar-chart",
        latestValue: latest.predictedValue,
        unit: latest.unit,
        trend: latest.trend,
        severity: latest.severity,
        count: preds.length,
      };
    });

    // Add defaults if no data
    if (categories.length === 0) {
      const defaults = [
        { category: "Traffic", icon: "car", latestValue: 0, unit: "veh/hr", trend: "stable", severity: "low", count: 0 },
        { category: "Pollution", icon: "wind", latestValue: 0, unit: "AQI", trend: "stable", severity: "low", count: 0 },
        { category: "Hospital", icon: "activity", latestValue: 0, unit: "%", trend: "stable", severity: "low", count: 0 },
        { category: "Flood", icon: "droplets", latestValue: 0, unit: "mm", trend: "stable", severity: "low", count: 0 },
      ];
      res.json(defaults);
      return;
    }

    res.json(categories);
  } catch (err) {
    req.log.error({ err }, "Failed to get prediction categories");
    res.status(500).json({ error: "Failed to get prediction categories" });
  }
});

export default router;
