import { Router, type IRouter } from "express";
import { db, holdingsTable } from "@workspace/db";
import { GetPerformanceQueryParams } from "@workspace/api-zod";
import { getOrSynthesizePrice, priceHistory } from "../lib/prices";

const router: IRouter = Router();

type AssetType = "stock" | "forex" | "crypto" | "gold";

interface EnrichedHolding {
  id: string;
  assetType: AssetType;
  symbol: string;
  name: string;
  quantity: number;
  costBasis: number;
  currentPrice: number;
  currentValue: number;
  profitLoss: number;
  profitLossPct: number;
  notes: string | null;
  createdAt: string;
  change24h: number;
  changePct24h: number;
}

async function enriched(): Promise<EnrichedHolding[]> {
  const rows = await db.select().from(holdingsTable);
  return rows.map((row) => {
    const qty = Number(row.quantity);
    const cost = Number(row.costBasis);
    const tick = getOrSynthesizePrice(row.symbol, row.assetType as AssetType, row.name);
    const currentValue = qty * tick.price;
    const totalCost = qty * cost;
    const profitLoss = currentValue - totalCost;
    const profitLossPct = totalCost === 0 ? 0 : (profitLoss / totalCost) * 100;
    return {
      id: row.id,
      assetType: row.assetType as AssetType,
      symbol: row.symbol,
      name: row.name,
      quantity: qty,
      costBasis: cost,
      currentPrice: tick.price,
      currentValue: +currentValue.toFixed(2),
      profitLoss: +profitLoss.toFixed(2),
      profitLossPct: +profitLossPct.toFixed(2),
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      change24h: tick.change24h,
      changePct24h: tick.changePct24h,
    };
  });
}

router.get("/portfolio/summary", async (_req, res) => {
  const items = await enriched();
  const totalValue = items.reduce((s, h) => s + h.currentValue, 0);
  const totalCost = items.reduce((s, h) => s + h.quantity * h.costBasis, 0);
  const totalProfitLoss = totalValue - totalCost;
  const dayChange = items.reduce((s, h) => s + h.change24h * h.quantity, 0);
  const prevValue = totalValue - dayChange;
  res.json({
    totalValue: +totalValue.toFixed(2),
    totalCost: +totalCost.toFixed(2),
    totalProfitLoss: +totalProfitLoss.toFixed(2),
    totalProfitLossPct: totalCost === 0 ? 0 : +((totalProfitLoss / totalCost) * 100).toFixed(2),
    dayChange: +dayChange.toFixed(2),
    dayChangePct: prevValue === 0 ? 0 : +((dayChange / prevValue) * 100).toFixed(2),
    holdingsCount: items.length,
  });
});

router.get("/portfolio/allocation", async (_req, res) => {
  const items = await enriched();
  const totals = new Map<AssetType, number>();
  for (const h of items) totals.set(h.assetType, (totals.get(h.assetType) ?? 0) + h.currentValue);
  const total = Array.from(totals.values()).reduce((s, v) => s + v, 0);
  const out = (Array.from(totals.entries()) as [AssetType, number][]).map(([assetType, value]) => ({
    assetType,
    value: +value.toFixed(2),
    pct: total === 0 ? 0 : +((value / total) * 100).toFixed(2),
  }));
  res.json(out);
});

router.get("/portfolio/performance", async (req, res) => {
  const params = GetPerformanceQueryParams.parse(req.query);
  const range = params.range ?? "30d";
  const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : 365;
  const items = await enriched();
  if (items.length === 0) {
    res.json([]);
    return;
  }
  const seriesByDate = new Map<string, number>();
  for (const h of items) {
    const hist = priceHistory(h.symbol, h.currentPrice, days);
    for (const point of hist) {
      seriesByDate.set(point.date, (seriesByDate.get(point.date) ?? 0) + point.price * h.quantity);
    }
  }
  const out = Array.from(seriesByDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, value: +value.toFixed(2) }));
  res.json(out);
});

router.get("/portfolio/top-movers", async (_req, res) => {
  const items = await enriched();
  const sorted = [...items].sort((a, b) => b.changePct24h - a.changePct24h);
  res.json({
    gainers: sorted.slice(0, 3),
    losers: sorted.slice(-3).reverse(),
  });
});

export default router;
