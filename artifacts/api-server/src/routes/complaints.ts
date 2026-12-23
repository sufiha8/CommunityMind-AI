import { Router } from "express";
import { db } from "@workspace/db";
import { complaintsTable, activityTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";
import {
  ListComplaintsQueryParams,
  CreateComplaintBody,
  GetComplaintParams,
  UpdateComplaintParams,
  UpdateComplaintBody,
} from "@workspace/api-zod";

const router = Router();

function generateTicketId(): string {
  const prefix = "CMB";
  const num = Math.floor(Math.random() * 90000) + 10000;
  return `${prefix}-${num}`;
}

// List complaints
router.get("/complaints", async (req, res) => {
  const parsed = ListComplaintsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  try {
    let query = db.select().from(complaintsTable).orderBy(desc(complaintsTable.createdAt)).$dynamic();

    const complaints = await query;
    const { status, department, urgency } = parsed.data;

    const filtered = complaints.filter((c) => {
      if (status && c.status !== status) return false;
      if (department && c.department !== department) return false;
      if (urgency && c.urgency !== urgency) return false;
      return true;
    });

    res.json(filtered);
  } catch (err) {
    req.log.error({ err }, "Failed to list complaints");
    res.status(500).json({ error: "Failed to list complaints" });
  }
});

// Create complaint with AI categorization
router.post("/complaints", async (req, res) => {
  const parsed = CreateComplaintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { title, description, location, submittedBy, imageBase64, mimeType } = parsed.data;

  try {
    // AI categorization
    let category = "General";
    let urgency = "medium";
    let department = "General Services";
    let estimatedResolution = "3-5 business days";
    let aiAnalysis = "";

    try {
      const aiPrompt = `Analyze this community complaint and categorize it:

Title: ${title}
Description: ${description}
${location ? `Location: ${location}` : ""}

Respond in JSON with exactly:
{
  "category": "Traffic|Infrastructure|Environmental|Health|Safety|Utilities|Waste|Other",
  "urgency": "critical|high|medium|low",
  "department": "specific department name",
  "estimatedResolution": "time estimate string",
  "analysis": "brief AI analysis of the issue and recommended priority"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: aiPrompt }] }],
        config: { maxOutputTokens: 512, responseMimeType: "application/json" },
      });

      const parsed2 = JSON.parse(response.text ?? "{}");
      category = parsed2.category || category;
      urgency = parsed2.urgency || urgency;
      department = parsed2.department || department;
      estimatedResolution = parsed2.estimatedResolution || estimatedResolution;
      aiAnalysis = parsed2.analysis || "";
    } catch (aiErr) {
      req.log.warn({ aiErr }, "AI categorization failed, using defaults");
    }

    const [inserted] = await db
      .insert(complaintsTable)
      .values({
        ticketId: generateTicketId(),
        title,
        description,
        category,
        urgency,
        status: "pending",
        department,
        location: location ?? null,
        submittedBy,
        estimatedResolution,
        imageUrl: null,
        aiAnalysis: aiAnalysis || null,
      })
      .$returningId();

    const [complaint] = await db
      .select()
      .from(complaintsTable)
      .where(eq(complaintsTable.id, inserted.id));

    // Log activity
    await db.insert(activityTable).values({
      type: "complaint",
      title: `New complaint: ${title}`,
      description: `Submitted by ${submittedBy} — ${department} (${urgency} urgency)`,
      severity: urgency,
    });

    res.status(201).json(complaint);
  } catch (err) {
    req.log.error({ err }, "Failed to create complaint");
    res.status(500).json({ error: "Failed to create complaint" });
  }
});

// Get complaint by ID
router.get("/complaints/stats", async (req, res) => {
  try {
    const complaints = await db.select().from(complaintsTable);

    const total = complaints.length;
    const resolved = complaints.filter((c) => c.status === "resolved" || c.status === "closed").length;
    const resolutionRate = total > 0 ? (resolved / total) * 100 : 0;

    const byDepartment = Object.entries(
      complaints.reduce((acc: Record<string, number>, c) => {
        acc[c.department] = (acc[c.department] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, count]) => ({ name, count, percentage: total > 0 ? (count / total) * 100 : 0 }));

    const byUrgency = Object.entries(
      complaints.reduce((acc: Record<string, number>, c) => {
        acc[c.urgency] = (acc[c.urgency] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, count]) => ({ name, count, percentage: total > 0 ? (count / total) * 100 : 0 }));

    const byStatus = Object.entries(
      complaints.reduce((acc: Record<string, number>, c) => {
        acc[c.status] = (acc[c.status] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, count]) => ({ name, count, percentage: total > 0 ? (count / total) * 100 : 0 }));

    res.json({ total, byDepartment, byUrgency, byStatus, resolutionRate });
  } catch (err) {
    req.log.error({ err }, "Failed to get complaint stats");
    res.status(500).json({ error: "Failed to get complaint stats" });
  }
});

router.get("/complaints/:id", async (req, res) => {
  const parsed = GetComplaintParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [complaint] = await db
      .select()
      .from(complaintsTable)
      .where(eq(complaintsTable.id, parsed.data.id));
    if (!complaint) {
      res.status(404).json({ error: "Complaint not found" });
      return;
    }
    res.json(complaint);
  } catch (err) {
    req.log.error({ err }, "Failed to get complaint");
    res.status(500).json({ error: "Failed to get complaint" });
  }
});

// Update complaint
router.patch("/complaints/:id", async (req, res) => {
  const paramParsed = UpdateComplaintParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateComplaintBody.safeParse(req.body);
  if (!paramParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  try {
    const updateData: Partial<typeof complaintsTable.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (bodyParsed.data.status !== undefined) updateData.status = bodyParsed.data.status;
    if (bodyParsed.data.department !== undefined) updateData.department = bodyParsed.data.department;
    if (bodyParsed.data.urgency !== undefined) updateData.urgency = bodyParsed.data.urgency;
    if (bodyParsed.data.estimatedResolution !== undefined) updateData.estimatedResolution = bodyParsed.data.estimatedResolution;

    await db
      .update(complaintsTable)
      .set(updateData)
      .where(eq(complaintsTable.id, paramParsed.data.id));

    const [updated] = await db
      .select()
      .from(complaintsTable)
      .where(eq(complaintsTable.id, paramParsed.data.id));

    if (!updated) {
      res.status(404).json({ error: "Complaint not found" });
      return;
    }

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update complaint");
    res.status(500).json({ error: "Failed to update complaint" });
  }
});

export default router;
