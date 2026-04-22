import { Router, type IRouter } from "express";
import { getCatalog, getPrice, priceHistory } from "../lib/prices";

const router: IRouter = Router();

const ASSET_LABELS: Record<string, string> = {
  stock: "JSE-listed equity",
  etf: "Exchange-traded fund",
  unit_trust: "Collective investment scheme",
  retirement: "Retirement annuity / preservation fund",
  forex: "Currency pair",
  gold: "Precious metal / bullion",
  crypto: "Crypto-asset",
};

function fmt(n: number, dp = 2) {
  return n.toLocaleString("en-ZA", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

function buildNotes(symbol: string, assetType: string, retPct: number, volPct: number, peerCount: number): { notes: string[]; sentiment: "bullish" | "bearish" | "neutral" } {
  const notes: string[] = [];
  let sentiment: "bullish" | "bearish" | "neutral" = "neutral";

  if (retPct > 8) { notes.push(`Has trended higher over the period, returning ${fmt(retPct)}% — momentum is constructive.`); sentiment = "bullish"; }
  else if (retPct < -8) { notes.push(`Has drifted lower, returning ${fmt(retPct)}% over the period — momentum is weak.`); sentiment = "bearish"; }
  else { notes.push(`Has traded sideways (${fmt(retPct)}% over the period) — no clear directional trend.`); }

  if (volPct > 35) notes.push(`Annualised volatility around ${fmt(volPct, 1)}% places this in the higher-risk bucket. Position size accordingly.`);
  else if (volPct < 12) notes.push(`Low realised volatility (${fmt(volPct, 1)}%) — typical of defensive or income-style instruments.`);
  else notes.push(`Volatility of ${fmt(volPct, 1)}% sits in a moderate range, in line with diversified equity exposure.`);

  if (peerCount > 0) notes.push(`Compare against ${peerCount} peer instrument${peerCount === 1 ? "" : "s"} in the same asset class to gauge relative value.`);

  switch (assetType) {
    case "stock":
      notes.push("JSE-listed equities carry company-specific risk; a Top 40 ETF can offer broader exposure with lower single-stock concentration.");
      break;
    case "etf":
      notes.push("ETFs trade like shares but track a basket — typically the lowest-cost way to get diversified market exposure.");
      break;
    case "unit_trust":
      notes.push("Unit trusts are actively or passively managed pooled funds. Check the TER (total expense ratio) and Reg 28 status before allocating retirement money.");
      break;
    case "retirement":
      notes.push("Retirement annuity contributions are tax-deductible up to 27.5% of taxable income (capped at R350k per year). Withdrawal restrictions apply before age 55.");
      break;
    case "forex":
      notes.push("Currency pairs are zero-sum and influenced by SARB / Fed policy, commodity terms-of-trade, and global risk appetite.");
      break;
    case "gold":
      notes.push("Gold is treated as a portfolio hedge. SARS treats Krugerrand sales as capital gains, not income.");
      break;
    case "crypto":
      notes.push("Crypto-assets are classified as financial products in SA — held on local exchanges or self-custody. Volatility is materially higher than equities.");
      break;
  }

  notes.push("This screen is informational only and is not financial advice. Consult an FSCA-registered advisor before making investment decisions.");
  return { notes, sentiment };
}

function annualisedVol(history: { date: string; price: number }[]): number {
  if (history.length < 2) return 0;
  const rets: number[] = [];
  for (let i = 1; i < history.length; i++) {
    const r = (history[i].price - history[i - 1].price) / history[i - 1].price;
    rets.push(r);
  }
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length;
  const dailyStd = Math.sqrt(variance);
  return dailyStd * Math.sqrt(252) * 100;
}

router.get("/research/catalog", (_req, res) => {
  res.json(
    getCatalog().map((c) => ({
      symbol: c.symbol,
      name: c.name,
      assetType: c.assetType,
    })),
  );
});

router.get("/research/instrument", (req, res) => {
  const symbol = String(req.query.symbol || "").toUpperCase();
  const range = (String(req.query.range || "90d") as "30d" | "90d" | "1y");
  const days = range === "30d" ? 30 : range === "1y" ? 365 : 90;

  const tick = getPrice(symbol);
  const info = getCatalog().find((c) => c.symbol === symbol);
  if (!tick || !info) {
    res.status(404).json({ error: "symbol_not_found" });
    return;
  }

  const history = priceHistory(symbol, info.basePrice, days);
  const high = history.reduce((m, p) => Math.max(m, p.price), -Infinity);
  const low = history.reduce((m, p) => Math.min(m, p.price), Infinity);
  const rangeReturnPct = ((history[history.length - 1].price - history[0].price) / history[0].price) * 100;
  const volatilityPct = annualisedVol(history);

  const peers = getCatalog()
    .filter((c) => c.assetType === info.assetType && c.symbol !== symbol)
    .slice(0, 6)
    .map((c) => {
      const t = getPrice(c.symbol)!;
      return { symbol: c.symbol, name: c.name, price: t.price, changePct24h: t.changePct24h };
    });

  const stats = [
    { label: "Asset Class", value: ASSET_LABELS[info.assetType] || info.assetType },
    { label: "Last Price", value: `R ${fmt(tick.price)}` },
    { label: "24h Change", value: `${tick.change24h >= 0 ? "+" : ""}${fmt(tick.changePct24h)}%` },
    { label: `${range.toUpperCase()} High`, value: `R ${fmt(high)}` },
    { label: `${range.toUpperCase()} Low`, value: `R ${fmt(low)}` },
    { label: `${range.toUpperCase()} Return`, value: `${rangeReturnPct >= 0 ? "+" : ""}${fmt(rangeReturnPct)}%` },
    { label: "Annualised Vol", value: `${fmt(volatilityPct, 1)}%` },
    { label: "Peers Tracked", value: String(peers.length) },
  ];

  const { notes, sentiment } = buildNotes(symbol, info.assetType, rangeReturnPct, volatilityPct, peers.length);

  res.json({
    symbol,
    name: info.name,
    assetType: info.assetType,
    price: tick.price,
    change24h: tick.change24h,
    changePct24h: tick.changePct24h,
    high,
    low,
    rangeReturnPct,
    volatilityPct,
    history,
    peers,
    stats,
    notes,
    sentiment,
  });
});

export default router;
