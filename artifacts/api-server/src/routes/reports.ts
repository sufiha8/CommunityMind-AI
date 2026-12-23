import { Router } from "express";
import { db } from "@workspace/db";
import { complaintsTable, alertsTable, predictionsTable } from "@workspace/db";
import { gte, lte, and, eq, desc } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";

const router = Router();

router.post("/reports/generate", async (req, res) => {
  const { startDate, endDate, sections: rawSections, reportTitle } = req.body ?? {};
  if (!startDate || !endDate) {
    res.status(400).json({ error: "startDate and endDate are required" });
    return;
  }
  const sections: string[] = Array.isArray(rawSections) ? rawSections : ["complaints", "alerts", "predictions"];
  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  try {
    const [complaints, alerts, predictions] = await Promise.all([
      sections.includes("complaints")
        ? db.select().from(complaintsTable).where(and(gte(complaintsTable.createdAt, start), lte(complaintsTable.createdAt, end)))
        : Promise.resolve([]),
      sections.includes("alerts")
        ? db.select().from(alertsTable).where(and(gte(alertsTable.createdAt, start), lte(alertsTable.createdAt, end)))
        : Promise.resolve([]),
      sections.includes("predictions")
        ? db.select().from(predictionsTable).where(and(gte(predictionsTable.createdAt, start), lte(predictionsTable.createdAt, end)))
        : Promise.resolve([]),
    ]);

    const resolved = complaints.filter(c => c.status === "resolved" || c.status === "closed").length;
    const resolutionRate = complaints.length > 0 ? ((resolved / complaints.length) * 100).toFixed(1) : "0";
    const criticalComplaints = complaints.filter(c => c.urgency === "critical" || c.urgency === "high").length;

    const byCategory = Object.entries(
      complaints.reduce((acc: Record<string, number>, c) => {
        acc[c.category] = (acc[c.category] || 0) + 1;
        return acc;
      }, {})
    ).map(([cat, count]) => `${cat}: ${count}`).join(", ");

    const byDept = Object.entries(
      complaints.reduce((acc: Record<string, number>, c) => {
        acc[c.department] = (acc[c.department] || 0) + 1;
        return acc;
      }, {})
    ).sort((a, b) => (b[1] as number) - (a[1] as number)).slice(0, 5).map(([d, count]) => `${d}: ${count}`).join(", ");

    const prompt = `Generate a professional government executive report for a smart city platform.

Period: ${start.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} to ${end.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
${reportTitle ? `Custom Title: ${reportTitle}` : ""}

Data Summary:
- Complaints received: ${complaints.length}
- Resolved: ${resolved} (${resolutionRate}% rate)
- Critical/High urgency: ${criticalComplaints}
- By category: ${byCategory || "N/A"}
- Top departments: ${byDept || "N/A"}
- Alerts generated: ${alerts.length} (${alerts.filter(a => !a.dismissed).length} still active)
- AI predictions created: ${predictions.length} (${predictions.filter(p => p.confidence >= 80).length} high confidence)

Respond ONLY in JSON:
{
  "title": "Official report title",
  "executiveSummary": "3-4 professional sentences summarizing the period",
  "keyFindings": ["finding 1", "finding 2", "finding 3", "finding 4"],
  "performanceScore": 78,
  "performanceLabel": "Good",
  "highlights": ["positive outcome 1", "positive outcome 2"],
  "concerns": ["area of concern 1", "area of concern 2"],
  "recommendations": ["recommendation 1", "recommendation 2", "recommendation 3"],
  "nextSteps": ["next step 1", "next step 2", "next step 3"]
}`;

    const aiResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 2000, responseMimeType: "application/json" },
    });

    const aiContent = JSON.parse(aiResponse.text ?? "{}");
    res.json({
      ...aiContent,
      stats: {
        totalComplaints: complaints.length,
        resolved,
        resolutionRate: parseFloat(resolutionRate),
        criticalComplaints,
        activeAlerts: alerts.filter(a => !a.dismissed).length,
        totalAlerts: alerts.length,
        predictions: predictions.length,
        highConfidencePredictions: predictions.filter(p => p.confidence >= 80).length,
        period: { start: start.toISOString(), end: end.toISOString() },
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to generate report");
    res.status(500).json({ error: "Failed to generate report" });
  }
});

router.get("/status", async (req, res) => {
  try {
    const [complaints, alerts] = await Promise.all([
      db.select().from(complaintsTable).orderBy(desc(complaintsTable.updatedAt)).limit(200),
      db.select().from(alertsTable).where(eq(alertsTable.dismissed, false)).orderBy(desc(alertsTable.createdAt)),
    ]);

    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === "resolved" || c.status === "closed").length;
    const inProgress = complaints.filter(c => c.status === "in_progress").length;
    const open = complaints.filter(c => c.status === "open" || c.status === "pending").length;

    const byCategory = Object.entries(
      complaints.reduce((acc: Record<string, { total: number; resolved: number }>, c) => {
        if (!acc[c.category]) acc[c.category] = { total: 0, resolved: 0 };
        acc[c.category].total++;
        if (c.status === "resolved" || c.status === "closed") acc[c.category].resolved++;
        return acc;
      }, {})
    ).map(([category, data]) => ({
      category,
      total: data.total,
      resolved: data.resolved,
      resolutionRate: data.total > 0 ? Math.round((data.resolved / data.total) * 100) : 0,
    })).sort((a, b) => b.total - a.total);

    const recentlyResolved = complaints
      .filter(c => c.status === "resolved" || c.status === "closed")
      .slice(0, 5)
      .map(c => ({
        ticketId: c.ticketId,
        title: c.title,
        category: c.category,
        resolvedAt: c.updatedAt,
      }));

    const publicAlerts = alerts
      .filter(a => a.severity === "critical" || a.severity === "high")
      .slice(0, 5)
      .map(a => ({
        title: a.title,
        message: a.message,
        severity: a.severity,
        category: a.category,
        createdAt: a.createdAt,
      }));

    res.json({
      systemStatus: "operational",
      lastUpdated: new Date().toISOString(),
      summary: { total, resolved, inProgress, open, resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0 },
      byCategory,
      recentlyResolved,
      activeAlerts: publicAlerts,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get public status");
    res.status(500).json({ error: "Failed to get status" });
  }
});

export default router;
