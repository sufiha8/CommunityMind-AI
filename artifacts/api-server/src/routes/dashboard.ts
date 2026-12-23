import { Router } from "express";
import { db } from "@workspace/db";
import { complaintsTable, alertsTable, predictionsTable, activityTable, conversations as conversationsTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

// Dashboard summary KPIs
router.get("/dashboard/summary", async (req, res) => {
  try {
    const [complaints, alerts, conversations] = await Promise.all([
      db.select().from(complaintsTable),
      db.select().from(alertsTable),
      db.select().from(conversationsTable),
    ]);

    const total = complaints.length;
    const pending = complaints.filter((c) => c.status === "pending" || c.status === "in_progress").length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const resolvedToday = complaints.filter(
      (c) => (c.status === "resolved" || c.status === "closed") && c.updatedAt >= today
    ).length;

    const activeAlerts = alerts.filter((a) => !a.dismissed).length;
    const criticalAlerts = alerts.filter((a) => !a.dismissed && a.severity === "critical").length;

    const resolved = complaints.filter((c) => c.status === "resolved" || c.status === "closed");
    const avgResolutionHours =
      resolved.length > 0
        ? resolved.reduce((sum, c) => {
            const hrs = (c.updatedAt.getTime() - c.createdAt.getTime()) / 3600000;
            return sum + hrs;
          }, 0) / resolved.length
        : 24;

    res.json({
      totalComplaints: total,
      pendingComplaints: pending,
      resolvedToday,
      activeAlerts,
      criticalAlerts,
      aiQueriesCount: conversations.length,
      avgResolutionHours: Math.round(avgResolutionHours * 10) / 10,
      citizenSatisfaction: 4.2,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "Failed to get summary" });
  }
});

// Recent activity feed
router.get("/dashboard/activity", async (req, res) => {
  try {
    const activity = await db
      .select()
      .from(activityTable)
      .orderBy(desc(activityTable.createdAt))
      .limit(20);
    res.json(activity);
  } catch (err) {
    req.log.error({ err }, "Failed to get activity");
    res.status(500).json({ error: "Failed to get activity" });
  }
});

// Trend data for charts (last 7 days)
router.get("/dashboard/trends", async (req, res) => {
  try {
    const complaints = await db.select().from(complaintsTable).orderBy(complaintsTable.createdAt);
    const alerts = await db.select().from(alertsTable).orderBy(alertsTable.createdAt);
    const predictions = await db.select().from(predictionsTable).orderBy(predictionsTable.predictedAt);

    // Generate last 7 days labels
    const days: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().split("T")[0]);
    }

    function countByDay(items: { createdAt: Date }[]) {
      return days.map((date) => ({
        date,
        value: items.filter((item) => item.createdAt.toISOString().split("T")[0] === date).length,
      }));
    }

    const complaintTrend = countByDay(complaints);
    const alertTrend = countByDay(alerts);
    const predTrend = days.map((date) => ({
      date,
      value: predictions.filter((p) => p.predictedAt.toISOString().split("T")[0] === date).length,
    }));

    // If all zeros (fresh DB), add demo baseline
    const hasData = complaintTrend.some((d) => d.value > 0);
    if (!hasData) {
      const demo = [3, 5, 2, 8, 4, 6, 7];
      const alertDemo = [1, 2, 1, 3, 2, 1, 2];
      const predDemo = [2, 3, 1, 4, 2, 3, 5];
      res.json({
        complaints: days.map((date, i) => ({ date, value: demo[i] })),
        alerts: days.map((date, i) => ({ date, value: alertDemo[i] })),
        predictions: days.map((date, i) => ({ date, value: predDemo[i] })),
      });
      return;
    }

    res.json({ complaints: complaintTrend, alerts: alertTrend, predictions: predTrend });
  } catch (err) {
    req.log.error({ err }, "Failed to get trends");
    res.status(500).json({ error: "Failed to get trends" });
  }
});

export default router;
