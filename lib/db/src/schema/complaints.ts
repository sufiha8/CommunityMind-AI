import { int, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const complaintsTable = mysqlTable("complaints", {
  id: int("id").autoincrement().primaryKey(),
  ticketId: varchar("ticket_id", { length: 32 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 100 }).notNull().default("general"),
  urgency: varchar("urgency", { length: 50 }).notNull().default("medium"),
  status: varchar("status", { length: 50 }).notNull().default("pending"),
  department: varchar("department", { length: 150 }).notNull().default("General Services"),
  location: varchar("location", { length: 255 }),
  submittedBy: varchar("submitted_by", { length: 255 }).notNull(),
  estimatedResolution: varchar("estimated_resolution", { length: 255 }),
  imageUrl: text("image_url"),
  aiAnalysis: text("ai_analysis"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
});

export const insertComplaintSchema = createInsertSchema(complaintsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertComplaint = z.infer<typeof insertComplaintSchema>;
export type Complaint = typeof complaintsTable.$inferSelect;
