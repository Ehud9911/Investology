import { Router, type IRouter } from "express";

const router: IRouter = Router();

const INSIGHTS = [
  {
    id: "i1",
    title: "JSE Top 40 grinds higher as Naspers leads",
    body: "The JSE Top 40 has been supported by strong moves in Naspers and Prosus on the back of Tencent's results. Resource counters remain mixed.",
    sentiment: "bullish" as const,
    assetType: "stock" as const,
  },
  {
    id: "i2",
    title: "SARB holds the repo rate at 8.25%",
    body: "The South African Reserve Bank's MPC kept the repo rate unchanged, citing sticky core inflation and rand vulnerability. Bond yields drifted lower post-statement.",
    sentiment: "neutral" as const,
    assetType: "retirement" as const,
  },
  {
    id: "i3",
    title: "Rand firms below R18.50 to the dollar",
    body: "USDZAR is testing the lower end of its recent range as risk appetite improves and US yields cool. Watch the next CPI print and Fed commentary.",
    sentiment: "bullish" as const,
    assetType: "forex" as const,
  },
  {
    id: "i4",
    title: "Gold in rand terms hits fresh highs",
    body: "Gold priced in ZAR is breaking out as the metal rallies in dollar terms while the rand stays soft. Krugerrands continue to attract retail demand.",
    sentiment: "bullish" as const,
    assetType: "gold" as const,
  },
  {
    id: "i5",
    title: "Sasol under pressure as Brent slides",
    body: "Lower Brent crude and refining margin compression are weighing on Sasol. Operational updates from Secunda will be key for the next leg.",
    sentiment: "bearish" as const,
    assetType: "stock" as const,
  },
  {
    id: "i6",
    title: "Local ETF inflows favour offshore exposure",
    body: "Sygnia S&P 500 and Ashburton Global 1200 are seeing steady inflows as investors diversify away from local equities into offshore index trackers.",
    sentiment: "bullish" as const,
    assetType: "etf" as const,
  },
  {
    id: "i7",
    title: "Two-pot retirement system reshapes RA flows",
    body: "Following the introduction of the two-pot system, providers report mixed withdrawal vs preservation behaviour. RAs remain the most tax-efficient long-term vehicle.",
    sentiment: "neutral" as const,
    assetType: "retirement" as const,
  },
  {
    id: "i8",
    title: "Banks trade sideways ahead of results",
    body: "Standard Bank, FirstRand and Capitec are consolidating as the market awaits credit loss ratios and net interest margin guidance.",
    sentiment: "neutral" as const,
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
