import { Router } from "express";
import { db } from "@workspace/db";
import { alertsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateAlertBody,
  DismissAlertParams,
} from "@workspace/api-zod";

const router = Router();

// List alerts
router.get("/alerts", async (req, res) => {
  try {
    const alerts = await db
      .select()
      .from(alertsTable)
      .orderBy(desc(alertsTable.createdAt))
      .limit(50);
    res.json(alerts);
  } catch (err) {
    req.log.error({ err }, "Failed to list alerts");
    res.status(500).json({ error: "Failed to list alerts" });
  }
});

// Create alert
router.post("/alerts", async (req, res) => {
  const parsed = CreateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const [inserted] = await db
      .insert(alertsTable)
      .values({
        type: parsed.data.type,
        title: parsed.data.title,
        message: parsed.data.message,
        severity: parsed.data.severity,
        location: parsed.data.location ?? null,
        dismissed: false,
      })
      .$returningId();
    const [alert] = await db.select().from(alertsTable).where(eq(alertsTable.id, inserted.id));
    res.status(201).json(alert);
  } catch (err) {
    req.log.error({ err }, "Failed to create alert");
    res.status(500).json({ error: "Failed to create alert" });
  }
});

// Dismiss alert
router.patch("/alerts/:id/dismiss", async (req, res) => {
  const parsed = DismissAlertParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await db
      .update(alertsTable)
      .set({ dismissed: true })
      .where(eq(alertsTable.id, parsed.data.id));
    const [alert] = await db.select().from(alertsTable).where(eq(alertsTable.id, parsed.data.id));
    if (!alert) {
      res.status(404).json({ error: "Alert not found" });
      return;
    }
    res.json(alert);
  } catch (err) {
    req.log.error({ err }, "Failed to dismiss alert");
    res.status(500).json({ error: "Failed to dismiss alert" });
  }
});

export default router;
