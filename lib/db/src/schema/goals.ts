import { pgTable, text, timestamp, numeric, uuid, date } from "drizzle-orm/pg-core";

export const goalsTable = pgTable("goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  targetAmount: numeric("target_amount").notNull(),
  targetDate: date("target_date", { mode: "string" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type GoalRow = typeof goalsTable.$inferSelect;
