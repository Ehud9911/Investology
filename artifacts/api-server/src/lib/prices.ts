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

  // Forex pairs relevant to SA
  { symbol: "USDZAR", name: "US Dollar / SA Rand", assetType: "forex", basePrice: 18.42 },
  { symbol: "EURZAR", name: "Euro / SA Rand", assetType: "forex", basePrice: 19.95 },
  { symbol: "GBPZAR", name: "British Pound / SA Rand", assetType: "forex", basePrice: 23.41 },
  { symbol: "AUDZAR", name: "Australian Dollar / SA Rand", assetType: "forex", basePrice: 12.18 },

  // Gold (priced in ZAR)
  { symbol: "XAUZAR", name: "Gold / oz (ZAR)", assetType: "gold", basePrice: 48920.00 },
  { symbol: "KRUG", name: "Krugerrand (1 oz)", assetType: "gold", basePrice: 44150.00 },
  { symbol: "XAGZAR", name: "Silver / oz (ZAR)", assetType: "gold", basePrice: 575.00 },

  // Crypto in ZAR
  { symbol: "BTCZAR", name: "Bitcoin / ZAR", assetType: "crypto", basePrice: 1250000.00 },
  { symbol: "ETHZAR", name: "Ethereum / ZAR", assetType: "crypto", basePrice: 65200.00 },
  { symbol: "SOLZAR", name: "Solana / ZAR", assetType: "crypto", basePrice: 3105.00 },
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
