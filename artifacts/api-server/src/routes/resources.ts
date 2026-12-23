import { Router } from "express";
import { db } from "@workspace/db";
import { complaintsTable, alertsTable, predictionsTable } from "@workspace/db";
import { ne, eq, desc, and } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";

const router = Router();

router.post("/resources/analyze", async (req, res) => {
  const { officers, vehicles, budget, focusAreas } = req.body ?? {};
  if (typeof officers !== "number" || typeof vehicles !== "number" || typeof budget !== "number") {
    res.status(400).json({ error: "officers, vehicles, and budget must be numbers" });
    return;
  }

  try {
    const [openComplaints, activeAlerts, topPredictions] = await Promise.all([
      db.select().from(complaintsTable).where(ne(complaintsTable.status, "resolved")),
      db.select().from(alertsTable).where(eq(alertsTable.dismissed, false)),
      db.select().from(predictionsTable).orderBy(desc(predictionsTable.confidence)).limit(5),
    ]);

    const byCategory = Object.entries(
      openComplaints.reduce((acc: Record<string, number>, c) => {
        acc[c.category] = (acc[c.category] || 0) + 1;
        return acc;
      }, {})
    ).map(([cat, count]) => `${cat}: ${count}`).join(", ");

    const urgentCount = openComplaints.filter(c => c.urgency === "critical" || c.urgency === "high").length;
    const criticalAlerts = activeAlerts.filter(a => a.severity === "critical" || a.severity === "high").length;

    const prompt = `You are an urban resource allocation expert for a smart city.

Available Resources:
- Officers/Staff: ${officers}
- Vehicles: ${vehicles}
- Daily budget: $${budget.toLocaleString()}
${focusAreas?.length ? `- Requested focus areas: ${focusAreas.join(", ")}` : ""}

Current Situation:
- Open complaints by category: ${byCategory || "None"}
- Total unresolved issues: ${openComplaints.length}
- Critical/High urgency: ${urgentCount}
- Active alerts: ${activeAlerts.length} (${criticalAlerts} high/critical)
- Top AI predictions: ${topPredictions.map(p => `${p.category} (${p.confidence}% conf.)`).join(", ")}

Generate a concrete deployment plan. Respond ONLY in JSON:
{
  "summary": "2-3 sentence executive summary of the situation and plan",
  "overallRisk": "low|medium|high|critical",
  "deployments": [
    {
      "team": "Team name (e.g. Infrastructure Rapid Response)",
      "officers": 3,
      "vehicles": 1,
      "budget": 5000,
      "zone": "Zone or district name",
      "priority": "critical|high|medium|low",
      "tasks": ["task description"],
      "reasoning": "Why this deployment is needed"
    }
  ],
  "recommendations": ["Actionable recommendation"],
  "warnings": ["Any risk warnings"]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 2000, responseMimeType: "application/json" },
    });

    const result = JSON.parse(response.text ?? "{}");
    res.json({ ...result, generatedAt: new Date().toISOString() });
  } catch (err) {
    req.log.error({ err }, "Failed to analyze resources");
    res.status(500).json({ error: "Failed to analyze resources" });
  }
});

router.post("/complaints/similar", async (req, res) => {
  const { description } = req.body ?? {};
  if (!description || typeof description !== "string" || description.length < 10) {
    res.status(400).json({ error: "description must be at least 10 characters" });
    return;
  }

  try {
    const openComplaints = await db
      .select()
      .from(complaintsTable)
      .where(and(ne(complaintsTable.status, "resolved"), ne(complaintsTable.status, "closed")))
      .orderBy(desc(complaintsTable.createdAt))
      .limit(60);

    if (openComplaints.length === 0) {
      res.json([]);
      return;
    }

    const prompt = `You are a complaint deduplication assistant. Check if this new complaint is similar to existing ones.

New complaint description: "${description as string}"

Existing open complaints:
${openComplaints.map(c => `ID ${c.id}: [${c.category}] ${c.title} - ${(c.description ?? "").substring(0, 120)}`).join("\n")}

Return only the IDs of genuinely similar complaints (same issue, location overlap, or likely duplicates). Be selective — only flag real similarities.
Respond ONLY in JSON: { "similarIds": [1, 2] }`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 256, responseMimeType: "application/json" },
    });

    const result = JSON.parse(response.text ?? "{}");
    const similarIds: number[] = Array.isArray(result.similarIds) ? result.similarIds : [];
    const similar = openComplaints.filter(c => similarIds.includes(c.id)).slice(0, 3);
    res.json(similar);
  } catch (err) {
    req.log.error({ err }, "Failed to check similar complaints");
    res.status(500).json({ error: "Failed to check similar complaints" });
  }
});

export default router;
