import { double, int, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const predictionsTable = mysqlTable("predictions", {
  id: int("id").autoincrement().primaryKey(),
  category: varchar("category", { length: 100 }).notNull(),
  metric: varchar("metric", { length: 150 }).notNull(),
  currentValue: double("current_value").notNull(),
  predictedValue: double("predicted_value").notNull(),
  unit: varchar("unit", { length: 50 }).notNull().default(""),
  confidence: double("confidence").notNull().default(0.8),
  trend: varchar("trend", { length: 30 }).notNull().default("stable"),
  explanation: text("explanation").notNull(),
  suggestedActions: text("suggested_actions").notNull(),
  severity: varchar("severity", { length: 50 }).notNull().default("low"),
  location: varchar("location", { length: 255 }),
  predictedAt: timestamp("predicted_at", { mode: "date" }).defaultNow().notNull(),
});

export const insertPredictionSchema = createInsertSchema(predictionsTable).omit({ id: true, predictedAt: true });
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type Prediction = typeof predictionsTable.$inferSelect;
