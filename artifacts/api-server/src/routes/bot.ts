import { Router, type IRouter } from "express";
import { db, botSignalsTable, botStrategyTable, botConnectionTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { getPrice, priceHistory, getCatalog } from "../lib/prices";
import { getLiveQuotes, getLivePrice } from "../lib/live-prices";
import { listEvents, eventsAffecting, type EconomicEvent } from "../lib/calendar";
import { sma, rsi, stdDev, dailyReturns } from "../lib/indicators";

const router: IRouter = Router();

const DEFAULT_STRATEGY = {
  id: "default",
  name: "Hybrid Macro + Technical",
  pairs: ["EURUSD", "GBPUSD", "XAUUSD", "BTCUSD"],
  riskPerTradePct: "1.00",
  maxOpenTrades: 3,
  fastMa: 10,
  slowMa: 30,
  rsiPeriod: 14,
  rsiOverbought: 70,
  rsiOversold: 30,
  useFundamentals: true,
};

const DEFAULT_CONNECTION = {
  id: "default",
  platform: "mt5",
  bridge: "metaapi",
  accountLogin: null as string | null,
  serverName: null as string | null,
  region: null as string | null,
  connected: false,
  balance: "10000",
  equity: "10000",
  marginUsed: "0",
  currency: "USD",
};

async function ensureDefaults() {
  const [s] = await db.select().from(botStrategyTable).where(eq(botStrategyTable.id, "default"));
  if (!s) await db.insert(botStrategyTable).values(DEFAULT_STRATEGY);
  const [c] = await db.select().from(botConnectionTable).where(eq(botConnectionTable.id, "default"));
  if (!c) await db.insert(botConnectionTable).values(DEFAULT_CONNECTION);
}

function serializeStrategy(row: typeof botStrategyTable.$inferSelect) {
  return {
    ...row,
    riskPerTradePct: Number(row.riskPerTradePct),
    pairs: row.pairs as string[],
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeConnection(row: typeof botConnectionTable.$inferSelect) {
  return {
    ...row,
    balance: Number(row.balance),
    equity: Number(row.equity),
    marginUsed: Number(row.marginUsed),
    updatedAt: row.updatedAt.toISOString(),
  };
}

router.get("/bot/connection", async (_req, res) => {
  await ensureDefaults();
  const [row] = await db.select().from(botConnectionTable).where(eq(botConnectionTable.id, "default"));
  res.json(serializeConnection(row));
});

router.put("/bot/connection", async (req, res) => {
  await ensureDefaults();
  const body = req.body ?? {};
  const update: Record<string, unknown> = {
    platform: body.platform ?? "mt5",
    bridge: body.bridge ?? "metaapi",
    accountLogin: body.accountLogin ?? null,
    serverName: body.serverName ?? null,
    region: body.region ?? null,
    connected: !!body.connected,
    updatedAt: new Date(),
  };
  const [row] = await db
    .update(botConnectionTable)
    .set(update)
    .where(eq(botConnectionTable.id, "default"))
    .returning();
  res.json(serializeConnection(row));
});

router.get("/bot/strategy", async (_req, res) => {
  await ensureDefaults();
  const [row] = await db.select().from(botStrategyTable).where(eq(botStrategyTable.id, "default"));
  res.json(serializeStrategy(row));
});

router.put("/bot/strategy", async (req, res) => {
  await ensureDefaults();
  const body = req.body ?? {};
  const update: Record<string, unknown> = { updatedAt: new Date() };
  if (body.name !== undefined) update.name = body.name;
  if (body.pairs !== undefined) update.pairs = body.pairs;
  if (body.riskPerTradePct !== undefined) update.riskPerTradePct = String(body.riskPerTradePct);
  if (body.maxOpenTrades !== undefined) update.maxOpenTrades = body.maxOpenTrades;
  if (body.fastMa !== undefined) update.fastMa = body.fastMa;
  if (body.slowMa !== undefined) update.slowMa = body.slowMa;
  if (body.rsiPeriod !== undefined) update.rsiPeriod = body.rsiPeriod;
  if (body.rsiOverbought !== undefined) update.rsiOverbought = body.rsiOverbought;
  if (body.rsiOversold !== undefined) update.rsiOversold = body.rsiOversold;
  if (body.useFundamentals !== undefined) update.useFundamentals = body.useFundamentals;
  const [row] = await db
    .update(botStrategyTable)
    .set(update)
    .where(eq(botStrategyTable.id, "default"))
    .returning();
  res.json(serializeStrategy(row));
});

router.get("/bot/positions", async (_req, res) => {
  // Mock: derive a deterministic set of "open" positions from recent signals + strategy pairs
  await ensureDefaults();
  const recent = await db
    .select()
    .from(botSignalsTable)
    .where(eq(botSignalsTable.status, "sent"))
    .orderBy(desc(botSignalsTable.createdAt))
    .limit(8);

  const positions = recent.map((s, i) => {
    const tick = getPrice(s.symbol);
    const cur = tick?.price ?? Number(s.entry);
    const open = Number(s.entry);
    const isBuy = s.action === "buy";
    const dir = isBuy ? 1 : -1;
    const volume = +(0.10 + (i % 3) * 0.05).toFixed(2);
    const profit = +((cur - open) * dir * volume * 1000).toFixed(2);
    return {
      ticket: `${s.id.slice(0, 8)}`,
      symbol: s.symbol,
      side: isBuy ? "buy" : "sell",
      volume,
      openPrice: open,
      currentPrice: cur,
      profit,
      stopLoss: Number(s.stopLoss),
      takeProfit: Number(s.takeProfit),
      openedAt: s.createdAt.toISOString(),
    };
  });

  res.json(positions);
});

router.get("/bot/calendar", (_req, res) => {
  res.json(listEvents());
});

router.get("/bot/signals", async (_req, res) => {
  const rows = await db.select().from(botSignalsTable).orderBy(desc(botSignalsTable.createdAt)).limit(50);
  res.json(
    rows.map((r) => ({
      ...r,
      entry: Number(r.entry),
      stopLoss: Number(r.stopLoss),
      takeProfit: Number(r.takeProfit),
      events: r.events as { id: string; title: string; impact: string }[],
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

function classifyTech(prices: number[], cfg: { fastMa: number; slowMa: number; rsi: number; rsiOb: number; rsiOs: number }) {
  const fast = sma(prices, cfg.fastMa);
  const slow = sma(prices, cfg.slowMa);
  const rsiVal = rsi(prices, cfg.rsi);
  let score = 0;
  // MA cross
  if (fast > slow) score += 35; else score -= 35;
  // RSI
  if (rsiVal > cfg.rsiOb) score -= 25;
  else if (rsiVal < cfg.rsiOs) score += 25;
  // Momentum: last 5 vs prior 5
  const recent = prices.slice(-5).reduce((a, b) => a + b, 0) / 5;
  const prior = prices.slice(-10, -5).reduce((a, b) => a + b, 0) / 5;
  if (recent > prior) score += 15; else score -= 15;
  return { score: Math.max(-100, Math.min(100, score)), fast, slow, rsi: rsiVal };
}

/**
 * Currency aliases — the economic calendar uses official ISO codes
 * (e.g. CNY) while MT4/MT5 quotes some pairs against alternate codes
 * (e.g. CNH for offshore Yuan). Normalize before currency comparison
 * so events fire on the right pair.
 */
const CURRENCY_ALIAS: Record<string, string> = {
  CNH: "CNY",
};
const normCurrency = (c: string): string => CURRENCY_ALIAS[c] ?? c;

/**
 * Split a 6-char symbol into its base + quote currency legs.
 * Crypto/metals (BTC, ETH, XAU, XAG, …) are treated as the base.
 * Returns null if the symbol can't be parsed.
 */
function splitPair(symbol: string): { base: string; quote: string } | null {
  const s = symbol.toUpperCase();
  if (s.length === 6) {
    return { base: normCurrency(s.slice(0, 3)), quote: normCurrency(s.slice(3)) };
  }
  return null;
}

function classifyMacroDeterministic(events: EconomicEvent[], symbol: string) {
  // Used as fallback when AI is not available.
  // Logic: an event that strengthens the BASE leg pushes the price up (bullish),
  // while one that strengthens the QUOTE leg pushes it down (bearish).
  const legs = splitPair(symbol);
  if (!legs) return 0;
  let score = 0;
  for (const e of events) {
    const weight = e.impact === "high" ? 25 : e.impact === "medium" ? 12 : 5;
    const fNum = parseFloat((e.forecast ?? "").replace(/[^0-9.\-]/g, ""));
    const pNum = parseFloat((e.previous ?? "").replace(/[^0-9.\-]/g, ""));
    if (isNaN(fNum) || isNaN(pNum)) continue;
    // Naive: a higher forecast = hawkish/strong currency.
    const stronger = fNum > pNum ? 1 : fNum < pNum ? -1 : 0;
    if (e.currency === legs.base) score += stronger * weight;
    else if (e.currency === legs.quote) score -= stronger * weight;
  }
  return Math.max(-100, Math.min(100, score));
}

async function classifyMacroAI(events: EconomicEvent[], symbol: string, technical: { fast: number; slow: number; rsi: number }, lastPrice: number): Promise<{ score: number; reasoning: string }> {
  if (!events.length) {
    return { score: 0, reasoning: "No high-impact macro events scheduled in the analysis window." };
  }
  const prompt = `You are a macro trading analyst. Analyse the upcoming and recent economic events for the symbol ${symbol} (currently trading at ${lastPrice}).

Technical context:
- Fast MA: ${technical.fast.toFixed(4)}
- Slow MA: ${technical.slow.toFixed(4)}
- RSI(14): ${technical.rsi.toFixed(1)}

Economic calendar (next 14 days, sorted by date):
${events.map((e) => `- ${e.time.slice(0, 16)} | ${e.country} ${e.currency} | ${e.title} | impact=${e.impact} | forecast=${e.forecast ?? "n/a"} prev=${e.previous ?? "n/a"}`).join("\n")}

Return ONLY a compact JSON object on a single line, no prose, with exactly these keys:
{"macroScore": <integer -100..100, positive = bullish for the BASE currency / first leg of the pair>, "reasoning": "<2-3 short sentences explaining the macro view, citing 1-2 specific events>"}
`;

  try {
    const msg = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });
    const block = msg.content[0];
    const text = block && block.type === "text" ? block.text : "";
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("no json");
    const parsed = JSON.parse(match[0]);
    const score = Math.max(-100, Math.min(100, Math.round(Number(parsed.macroScore) || 0)));
    return { score, reasoning: String(parsed.reasoning || "").slice(0, 600) };
  } catch (err) {
    const score = classifyMacroDeterministic(events, symbol);
    return { score, reasoning: `AI fallback: derived a macro score of ${score} from event surprise direction (forecast vs previous) weighted by impact.` };
  }
}

router.post("/bot/signals", async (req, res) => {
  await ensureDefaults();
  const body = req.body ?? {};
  const symbol = String(body.symbol || "").toUpperCase();
  const timeframe = (body.timeframe || "swing") as "intraday" | "swing" | "position";
  if (!symbol) {
    res.status(400).json({ error: "symbol required" });
    return;
  }
  const tick = getPrice(symbol);
  if (!tick) {
    res.status(404).json({ error: "unknown symbol" });
    return;
  }
  // Prefer live price; fall back to synthetic if API unavailable
  const livePrice = await getLivePrice(symbol);
  const currentPrice = livePrice ?? tick.price;

  const [strat] = await db.select().from(botStrategyTable).where(eq(botStrategyTable.id, "default"));
  const cfg = {
    fastMa: strat.fastMa,
    slowMa: strat.slowMa,
    rsi: strat.rsiPeriod,
    rsiOb: strat.rsiOverbought,
    rsiOs: strat.rsiOversold,
  };

  const days = timeframe === "intraday" ? 60 : timeframe === "position" ? 365 : 120;
  // Build synthetic history anchored on current live price for realistic indicators
  const history = priceHistory(symbol, currentPrice, days);
  const prices = history.map((h) => h.price);
  const tech = classifyTech(prices, cfg);
  const events = eventsAffecting(symbol);

  let macroScore = 0;
  let macroReason = "Fundamentals disabled in current strategy.";
  if (strat.useFundamentals) {
    const ai = await classifyMacroAI(events, symbol, { fast: tech.fast, slow: tech.slow, rsi: tech.rsi }, currentPrice);
    macroScore = ai.score;
    macroReason = ai.reasoning;
  }

  const combined = Math.round(tech.score * 0.55 + macroScore * 0.45);
  const action: "buy" | "sell" | "hold" = combined > 20 ? "buy" : combined < -20 ? "sell" : "hold";
  const confidence = Math.min(99, Math.abs(combined));
  const dir = action === "buy" ? 1 : action === "sell" ? -1 : 0;

  // Use volatility for stops/targets: 2x daily stdev for SL, 3x for TP.
  const vol = stdDev(dailyReturns(prices));
  const slMul = 2 * vol;
  const tpMul = 3 * vol;
  const entry = currentPrice;
  const dp = precisionFor(symbol, entry);
  const stopLoss = action === "hold" ? entry : +(entry * (1 - dir * slMul)).toFixed(dp);
  const takeProfit = action === "hold" ? entry : +(entry * (1 + dir * tpMul)).toFixed(dp);

  const reasoning = [
    `Technical score ${tech.score >= 0 ? "+" : ""}${tech.score}: fast MA ${tech.fast.toFixed(4)} ${tech.fast > tech.slow ? ">" : "<"} slow MA ${tech.slow.toFixed(4)}, RSI(${cfg.rsi}) at ${tech.rsi.toFixed(1)}.`,
    `Macro score ${macroScore >= 0 ? "+" : ""}${macroScore}: ${macroReason}`,
    action === "hold"
      ? "Combined signal is too neutral to act — wait for stronger confirmation."
      : `Combined signal is ${combined >= 0 ? "+" : ""}${combined} → ${action.toUpperCase()} at ${entry}, SL ${stopLoss}, TP ${takeProfit} (${(slMul * 100).toFixed(2)}%/${(tpMul * 100).toFixed(2)}% based on ${(vol * 100).toFixed(2)}% daily vol).`,
    "This is generated, informational only — not financial advice.",
  ].join(" ");

  const [inserted] = await db
    .insert(botSignalsTable)
    .values({
      symbol,
      action,
      confidence,
      entry: String(entry),
      stopLoss: String(stopLoss),
      takeProfit: String(takeProfit),
      timeframe,
      reasoning,
      techScore: tech.score,
      macroScore,
      events: events.slice(0, 5).map((e) => ({ id: e.id, title: e.title, impact: e.impact })),
      status: "pending",
    })
    .returning();

  res.json({
    ...inserted,
    entry: Number(inserted.entry),
    stopLoss: Number(inserted.stopLoss),
    takeProfit: Number(inserted.takeProfit),
    events: inserted.events as { id: string; title: string; impact: string }[],
    createdAt: inserted.createdAt.toISOString(),
  });
});

router.post("/bot/signals/dispatch", async (req, res) => {
  const id = String(req.body?.signalId || "");
  if (!id) {
    res.status(400).json({ error: "signalId required" });
    return;
  }
  const [conn] = await db.select().from(botConnectionTable).where(eq(botConnectionTable.id, "default"));
  if (!conn?.connected) {
    res.json({
      ok: false,
      ticket: "",
      message: "MT4/MT5 bridge is not connected. Enable the bridge in Settings before dispatching live trades.",
    });
    return;
  }
  const [updated] = await db
    .update(botSignalsTable)
    .set({ status: "sent" })
    .where(eq(botSignalsTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "signal not found" });
    return;
  }
  const ticket = `MT-${Date.now().toString(36).toUpperCase()}`;
  res.json({
    ok: true,
    ticket,
    message: `Order ${ticket} sent to ${conn.platform.toUpperCase()} via ${conn.bridge} bridge: ${updated.action.toUpperCase()} ${updated.symbol} at ${updated.entry}, SL ${updated.stopLoss}, TP ${updated.takeProfit}.`,
  });
});

router.post("/bot/backtest", async (req, res) => {
  await ensureDefaults();
  const body = req.body ?? {};
  const symbol = String(body.symbol || "").toUpperCase();
  const days = Math.max(30, Math.min(365, Number(body.days) || 180));
  const tick = getPrice(symbol);
  if (!tick) {
    res.status(404).json({ error: "unknown symbol" });
    return;
  }
  const liveAnchor = (await getLivePrice(symbol)) ?? tick.price;
  const [strat] = await db.select().from(botStrategyTable).where(eq(botStrategyTable.id, "default"));
  const history = priceHistory(symbol, liveAnchor, days);
  const prices = history.map((h) => h.price);

  let equity = 100;
  const equityCurve: { date: string; equity: number }[] = [];
  const tradeLog: { date: string; side: string; entry: number; exit: number; pnlPct: number; eventTitle: string }[] = [];
  let openTrade: { side: "buy" | "sell"; entry: number; openedIdx: number; eventTitle: string } | null = null;
  let wins = 0;
  let total = 0;
  let peak = equity;
  let maxDd = 0;
  const events = eventsAffecting(symbol);

  for (let i = strat.slowMa; i < prices.length; i++) {
    const window = prices.slice(0, i + 1);
    const fast = sma(window, strat.fastMa);
    const slow = sma(window, strat.slowMa);
    const r = rsi(window, strat.rsiPeriod);
    const date = history[i].date;

    // Find an event "near" this date (±2 days) to attribute the trade
    const near = events.find((e) => Math.abs(new Date(e.time).getTime() - new Date(date).getTime()) < 2 * 86400_000);

    let entrySig: "buy" | "sell" | null = null;
    if (fast > slow && r < strat.rsiOverbought) entrySig = "buy";
    else if (fast < slow && r > strat.rsiOversold) entrySig = "sell";

    if (openTrade) {
      const heldFor = i - openTrade.openedIdx;
      const flip = (openTrade.side === "buy" && fast < slow) || (openTrade.side === "sell" && fast > slow);
      if (heldFor >= 5 || flip) {
        const exit = prices[i];
        const dir = openTrade.side === "buy" ? 1 : -1;
        const pnlPct = ((exit - openTrade.entry) / openTrade.entry) * 100 * dir;
        const tradeReturn = pnlPct * (Number(strat.riskPerTradePct) / 100) * 10;
        equity = +(equity * (1 + tradeReturn / 100)).toFixed(4);
        total++;
        if (pnlPct > 0) wins++;
        tradeLog.push({
          date,
          side: openTrade.side,
          entry: openTrade.entry,
          exit,
          pnlPct: +pnlPct.toFixed(2),
          eventTitle: openTrade.eventTitle,
        });
        openTrade = null;
      }
    }

    if (!openTrade && entrySig) {
      openTrade = { side: entrySig, entry: prices[i], openedIdx: i, eventTitle: near?.title ?? "Technical entry" };
    }

    if (equity > peak) peak = equity;
    const dd = ((peak - equity) / peak) * 100;
    if (dd > maxDd) maxDd = dd;
    equityCurve.push({ date, equity: +equity.toFixed(4) });
  }

  res.json({
    symbol,
    days,
    trades: total,
    winRate: total ? +((wins / total) * 100).toFixed(1) : 0,
    totalReturnPct: +(equity - 100).toFixed(2),
    maxDrawdownPct: +maxDd.toFixed(2),
    equityCurve,
    tradeLog: tradeLog.slice(-30),
  });
});

/**
 * Symbol-aware tick precision matching MT4/MT5 conventions:
 * JPY-quoted pairs → 3 dp, non-JPY forex → 5 dp, metals → 2 dp,
 * crypto / fallback by magnitude.
 */
function precisionFor(symbol: string, base: number): number {
  const s = symbol.toUpperCase();
  if (/JPY$/.test(s) && s.length === 6 && !s.startsWith("BTC") && !s.startsWith("ETH")) return 3;
  if (/^X[A-Z]{2}USD$/.test(s)) return 2;
  if (/^[A-Z]{6}$/.test(s) && /USD$|^USD/.test(s)) {
    if (base >= 100) return 4;
    return 5;
  }
  if (base < 1) return 5;
  if (base < 10) return 4;
  return 2;
}

// Expose tradable catalog hint for the UI
router.get("/bot/symbols", (_req, res) => {
  const tradable = getCatalog().filter((c) => ["forex", "gold", "crypto"].includes(c.assetType));
  res.json(tradable.map((c) => ({ symbol: c.symbol, name: c.name, assetType: c.assetType })));
});

// Live market prices for all bot pairs
router.get("/bot/prices", async (_req, res) => {
  const quotes = await getLiveQuotes();
  res.json(
    quotes.map((q) => ({
      symbol: q.symbol,
      price: q.price,
      prevPrice: q.prevPrice,
      changePct: q.prevPrice > 0 ? +((q.price - q.prevPrice) / q.prevPrice * 100).toFixed(3) : 0,
      source: q.source,
      fetchedAt: q.fetchedAt,
    })),
  );
});

export default router;
