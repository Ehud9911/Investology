import { pgTable, text, timestamp, numeric, integer, jsonb, uuid, boolean } from "drizzle-orm/pg-core";

export const botSignalsTable = pgTable("bot_signals", {
  id: uuid("id").primaryKey().defaultRandom(),
  symbol: text("symbol").notNull(),
  action: text("action").notNull(), // buy | sell | hold
  confidence: integer("confidence").notNull(), // 0-100
  entry: numeric("entry").notNull(),
  stopLoss: numeric("stop_loss").notNull(),
  takeProfit: numeric("take_profit").notNull(),
  timeframe: text("timeframe").notNull(), // intraday | swing | position
  reasoning: text("reasoning").notNull(),
  techScore: integer("tech_score").notNull(), // -100 .. 100
  macroScore: integer("macro_score").notNull(),
  events: jsonb("events").notNull(), // [{ id, title, impact }]
  status: text("status").notNull().default("pending"), // pending | sent | dismissed
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const botStrategyTable = pgTable("bot_strategy", {
  id: text("id").primaryKey(), // "default" — single row
  name: text("name").notNull(),
  pairs: jsonb("pairs").notNull(), // string[]
  riskPerTradePct: numeric("risk_per_trade_pct").notNull(),
  maxOpenTrades: integer("max_open_trades").notNull(),
  fastMa: integer("fast_ma").notNull(),
  slowMa: integer("slow_ma").notNull(),
  rsiPeriod: integer("rsi_period").notNull(),
  rsiOverbought: integer("rsi_overbought").notNull(),
  rsiOversold: integer("rsi_oversold").notNull(),
  useFundamentals: boolean("use_fundamentals").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const botConnectionTable = pgTable("bot_connection", {
  id: text("id").primaryKey(), // "default" — single row
  platform: text("platform").notNull().default("mt5"), // mt4 | mt5
  bridge: text("bridge").notNull().default("metaapi"), // metaapi | zmq | none
  accountLogin: text("account_login"),
  serverName: text("server_name"),
  region: text("region"),
  connected: boolean("connected").notNull().default(false),
  balance: numeric("balance").notNull().default("10000"),
  equity: numeric("equity").notNull().default("10000"),
  marginUsed: numeric("margin_used").notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type BotSignalRow = typeof botSignalsTable.$inferSelect;
export type BotStrategyRow = typeof botStrategyTable.$inferSelect;
export type BotConnectionRow = typeof botConnectionTable.$inferSelect;
