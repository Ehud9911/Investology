import { Router, type IRouter } from "express";

const router: IRouter = Router();

const INSIGHTS = [
  {
    id: "i1",
    title: "Tech megacaps lead a quiet drift higher",
    body: "Mega-cap technology names continue to absorb flows as rate-cut expectations stabilize. Watch for guidance commentary at upcoming earnings.",
    sentiment: "bullish" as const,
    assetType: "stock" as const,
  },
  {
    id: "i2",
    title: "Bitcoin holds the upper end of its range",
    body: "BTC is consolidating near recent highs after sustained ETF inflows. A break above the prior swing high would open room toward fresh territory.",
    sentiment: "bullish" as const,
    assetType: "crypto" as const,
  },
  {
    id: "i3",
    title: "Dollar strength weighs on majors",
    body: "EURUSD and GBPUSD are pressing local support as US yields tick up. Position size carefully ahead of the next CPI print.",
    sentiment: "bearish" as const,
    assetType: "forex" as const,
  },
  {
    id: "i4",
    title: "Gold maintains its bid as a portfolio hedge",
    body: "Gold continues to act as a steady ballast in mixed-asset portfolios. Allocations of 5-10% remain a common defensive choice.",
    sentiment: "neutral" as const,
    assetType: "gold" as const,
  },
  {
    id: "i5",
    title: "Ethereum activity is rotating into L2s",
    body: "Layer-2 throughput continues to climb while base-layer fees compress. Long-term thesis intact, near-term price action sideways.",
    sentiment: "neutral" as const,
    assetType: "crypto" as const,
  },
  {
    id: "i6",
    title: "Semiconductor cycle remains constructive",
    body: "Demand for AI accelerators is broadening to inference workloads. Watch for supply commentary from foundry partners.",
    sentiment: "bullish" as const,
    assetType: "stock" as const,
  },
];

router.get("/insights", (_req, res) => {
  const now = Date.now();
  res.json(
    INSIGHTS.map((i, idx) => ({
      ...i,
      createdAt: new Date(now - idx * 1000 * 60 * 60 * 6).toISOString(),
    })),
  );
});

export default router;
