import { pgTable, text, timestamp, numeric, uuid } from "drizzle-orm/pg-core";

export const holdingsTable = pgTable("holdings", {
  id: uuid("id").primaryKey().defaultRandom(),
  assetType: text("asset_type").notNull(),
  symbol: text("symbol").notNull(),
  name: text("name").notNull(),
  quantity: numeric("quantity").notNull(),
  costBasis: numeric("cost_basis").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type HoldingRow = typeof holdingsTable.$inferSelect;
