type AssetType = "stock" | "forex" | "crypto" | "gold" | "etf" | "unit_trust" | "retirement";

interface PriceInfo {
  symbol: string;
  name: string;
  assetType: AssetType;
  basePrice: number;
}

// All prices in ZAR (South African Rand) where applicable.
// JSE shares quoted in Rand for simplicity (real JSE quotes are in cents).
const CATALOG: PriceInfo[] = [
  // JSE Top 40 stocks
  { symbol: "NPN", name: "Naspers Ltd", assetType: "stock", basePrice: 4185.50 },
  { symbol: "PRX", name: "Prosus NV", assetType: "stock", basePrice: 928.40 },
  { symbol: "BHP", name: "BHP Group Ltd", assetType: "stock", basePrice: 512.10 },
  { symbol: "AGL", name: "Anglo American Plc", assetType: "stock", basePrice: 548.70 },
  { symbol: "SBK", name: "Standard Bank Group", assetType: "stock", basePrice: 224.30 },
  { symbol: "FSR", name: "FirstRand Ltd", assetType: "stock", basePrice: 81.45 },
  { symbol: "SOL", name: "Sasol Ltd", assetType: "stock", basePrice: 138.20 },
  { symbol: "MTN", name: "MTN Group Ltd", assetType: "stock", basePrice: 109.80 },
  { symbol: "VOD", name: "Vodacom Group", assetType: "stock", basePrice: 122.50 },
  { symbol: "SHP", name: "Shoprite Holdings", assetType: "stock", basePrice: 281.60 },
  { symbol: "CPI", name: "Capitec Bank Holdings", assetType: "stock", basePrice: 3245.00 },
  { symbol: "DSY", name: "Discovery Ltd", assetType: "stock", basePrice: 161.80 },

  // JSE-listed ETFs
  { symbol: "STX40", name: "Satrix Top 40 ETF", assetType: "etf", basePrice: 78.25 },
  { symbol: "STXIND", name: "Satrix Industrial ETF", assetType: "etf", basePrice: 64.10 },
  { symbol: "SYG500", name: "Sygnia S&P 500 ETF", assetType: "etf", basePrice: 92.40 },
  { symbol: "ASHGEQ", name: "Ashburton Global 1200 ETF", assetType: "etf", basePrice: 88.70 },
  { symbol: "STXEMG", name: "Satrix MSCI Emerging Mkts", assetType: "etf", basePrice: 56.30 },

  // SA unit trusts (NAV per unit in ZAR)
  { symbol: "AGBAL", name: "Allan Gray Balanced Fund", assetType: "unit_trust", basePrice: 142.80 },
  { symbol: "CORHF", name: "Coronation Houseview Equity", assetType: "unit_trust", basePrice: 98.45 },
  { symbol: "NEDPR", name: "Nedgroup Core Diversified", assetType: "unit_trust", basePrice: 25.60 },
  { symbol: "PSGFL", name: "PSG Flexible Fund", assetType: "unit_trust", basePrice: 7.82 },

  // Retirement funds (RAs / Preservation)
  { symbol: "10XRA", name: "10X Retirement Annuity", assetType: "retirement", basePrice: 1.0850 },
  { symbol: "SYGSKL", name: "Sygnia Skeleton 70 RA", assetType: "retirement", basePrice: 2.4120 },
  { symbol: "OMRA", name: "Old Mutual Wealth RA", assetType: "retirement", basePrice: 3.1840 },

  // ── Forex: Major pairs (USD quoted, MT4/MT5 standard) ──────────────────
  { symbol: "EURUSD", name: "Euro / US Dollar",       assetType: "forex", basePrice: 1.0850 },
  { symbol: "GBPUSD", name: "British Pound / USD",    assetType: "forex", basePrice: 1.2650 },
  { symbol: "AUDUSD", name: "Australian Dollar / USD",assetType: "forex", basePrice: 0.6630 },
  { symbol: "NZDUSD", name: "NZ Dollar / USD",        assetType: "forex", basePrice: 0.6020 },
  { symbol: "USDJPY", name: "US Dollar / Yen",        assetType: "forex", basePrice: 152.40 },
  { symbol: "USDCHF", name: "US Dollar / Swiss Franc",assetType: "forex", basePrice: 0.9020 },
  { symbol: "USDCAD", name: "US Dollar / CAD",        assetType: "forex", basePrice: 1.3580 },
  // ── Forex: Cross pairs (Minors) ─────────────────────────────────────────
  { symbol: "EURGBP", name: "Euro / Pound",           assetType: "forex", basePrice: 0.8580 },
  { symbol: "EURJPY", name: "Euro / Yen",             assetType: "forex", basePrice: 165.40 },
  { symbol: "GBPJPY", name: "Pound / Yen",            assetType: "forex", basePrice: 192.80 },
  { symbol: "EURAUD", name: "Euro / Aussie",          assetType: "forex", basePrice: 1.6360 },
  { symbol: "EURCHF", name: "Euro / Swiss Franc",     assetType: "forex", basePrice: 0.9790 },
  { symbol: "AUDJPY", name: "Aussie / Yen",           assetType: "forex", basePrice: 101.05 },
  { symbol: "CHFJPY", name: "Swiss Franc / Yen",      assetType: "forex", basePrice: 168.95 },
  { symbol: "NZDJPY", name: "Kiwi / Yen",             assetType: "forex", basePrice: 91.74 },
  // ── Forex: Exotics (USD base) ──────────────────────────────────────────
  { symbol: "USDZAR", name: "US Dollar / Rand",       assetType: "forex", basePrice: 18.65 },
  { symbol: "USDTRY", name: "US Dollar / Lira",       assetType: "forex", basePrice: 32.40 },
  { symbol: "USDMXN", name: "US Dollar / Mexican Peso",assetType: "forex", basePrice: 17.50 },
  { symbol: "USDSGD", name: "US Dollar / SGD",        assetType: "forex", basePrice: 1.3490 },
  { symbol: "USDHKD", name: "US Dollar / HKD",        assetType: "forex", basePrice: 7.8200 },
  { symbol: "USDCNH", name: "US Dollar / Yuan (Off)", assetType: "forex", basePrice: 7.2350 },
  { symbol: "USDNOK", name: "US Dollar / Krone",      assetType: "forex", basePrice: 10.85 },
  { symbol: "USDSEK", name: "US Dollar / Krona",      assetType: "forex", basePrice: 10.62 },

  // ── Precious Metals (USD per troy oz) ──────────────────────────────────
  { symbol: "XAUUSD", name: "Gold Spot / USD",        assetType: "gold", basePrice: 4115 },
  { symbol: "XAGUSD", name: "Silver Spot / USD",      assetType: "gold", basePrice: 41.15 },
  { symbol: "XPTUSD", name: "Platinum Spot / USD",    assetType: "gold", basePrice: 945 },
  { symbol: "XPDUSD", name: "Palladium Spot / USD",   assetType: "gold", basePrice: 1015 },

  // ── Crypto in USD ──────────────────────────────────────────────────────
  { symbol: "BTCUSD",  name: "Bitcoin / USD",         assetType: "crypto", basePrice: 70000 },
  { symbol: "ETHUSD",  name: "Ethereum / USD",        assetType: "crypto", basePrice: 2050 },
  { symbol: "BNBUSD",  name: "BNB / USD",             assetType: "crypto", basePrice: 555 },
  { symbol: "SOLUSD",  name: "Solana / USD",          assetType: "crypto", basePrice: 75 },
  { symbol: "XRPUSD",  name: "XRP / USD",             assetType: "crypto", basePrice: 1.24 },
  { symbol: "ADAUSD",  name: "Cardano / USD",         assetType: "crypto", basePrice: 0.225 },
  { symbol: "AVAXUSD", name: "Avalanche / USD",       assetType: "crypto", basePrice: 8.10 },
  { symbol: "DOTUSD",  name: "Polkadot / USD",        assetType: "crypto", basePrice: 1.085 },
  { symbol: "LINKUSD", name: "Chainlink / USD",       assetType: "crypto", basePrice: 8.15 },
  { symbol: "LTCUSD",  name: "Litecoin / USD",        assetType: "crypto", basePrice: 49.65 },
  { symbol: "XLMUSD",  name: "Stellar / USD",         assetType: "crypto", basePrice: 0.143 },
  { symbol: "DOGEUSD", name: "Dogecoin / USD",        assetType: "crypto", basePrice: 0.097 },
];

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let x = seed || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 1_000_000) / 1_000_000;
  };
}

function dayBucket(): number {
  return Math.floor(Date.now() / (1000 * 60 * 60 * 24));
}

export interface PriceTick {
  symbol: string;
  name: string;
  assetType: AssetType;
  price: number;
  change24h: number;
  changePct24h: number;
}

export function getPrice(symbol: string): PriceTick | undefined {
  const info = CATALOG.find((c) => c.symbol.toUpperCase() === symbol.toUpperCase());
  if (!info) return undefined;
  return computeTick(info);
}

export function getOrSynthesizePrice(symbol: string, assetType: AssetType, name: string): PriceTick {
  const existing = getPrice(symbol);
  if (existing) return existing;
  const synthBase = 50 + (hashSeed(symbol) % 950);
  return computeTick({ symbol, name, assetType, basePrice: synthBase });
}

function computeTick(info: PriceInfo): PriceTick {
  const day = dayBucket();
  const r = rng(hashSeed(info.symbol) ^ day);
  const driftPct = (r() - 0.5) * 0.06;
  const dayChangePct = (r() - 0.5) * 0.08;
  const price = +(info.basePrice * (1 + driftPct)).toFixed(precisionFor(info.basePrice));
  const change24h = +(price * dayChangePct).toFixed(precisionFor(info.basePrice));
  return {
    symbol: info.symbol,
    name: info.name,
    assetType: info.assetType,
    price,
    change24h,
    changePct24h: +(dayChangePct * 100).toFixed(2),
  };
}

function precisionFor(base: number): number {
  if (base < 1) return 4;
  if (base < 10) return 3;
  if (base < 1000) return 2;
  return 2;
}

export function listAllPrices(): PriceTick[] {
  return CATALOG.map(computeTick);
}

export function priceHistory(symbol: string, basePrice: number, days: number): { date: string; price: number }[] {
  const out: { date: string; price: number }[] = [];
  const today = dayBucket();
  let p = basePrice;
  const seedR = rng(hashSeed(symbol) ^ 0xa11ce);
  for (let i = days - 1; i >= 0; i--) {
    const dayIdx = today - i;
    const r = rng(hashSeed(symbol) ^ dayIdx);
    const shock = (r() - 0.5) * 0.04;
    const revert = (basePrice - p) * 0.05;
    p = Math.max(0.0001, p * (1 + shock) + revert + (seedR() - 0.5) * 0.001);
    const date = new Date(dayIdx * 86400_000).toISOString().slice(0, 10);
    out.push({ date, price: +p.toFixed(precisionFor(basePrice)) });
  }
  return out;
}

export function getCatalog() {
  return CATALOG;
}
