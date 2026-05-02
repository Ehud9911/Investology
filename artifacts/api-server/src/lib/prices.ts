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

  // ── Forex: Major ZAR pairs ──────────────────────────────────────────────
  { symbol: "USDZAR", name: "US Dollar / ZAR", assetType: "forex", basePrice: 16.65 },
  { symbol: "EURZAR", name: "Euro / ZAR", assetType: "forex", basePrice: 19.53 },
  { symbol: "GBPZAR", name: "British Pound / ZAR", assetType: "forex", basePrice: 22.59 },
  { symbol: "AUDZAR", name: "Australian Dollar / ZAR", assetType: "forex", basePrice: 11.99 },
  { symbol: "JPYZAR", name: "Japanese Yen / ZAR", assetType: "forex", basePrice: 0.1060 },
  { symbol: "CHFZAR", name: "Swiss Franc / ZAR", assetType: "forex", basePrice: 21.30 },
  { symbol: "CADZAR", name: "Canadian Dollar / ZAR", assetType: "forex", basePrice: 12.25 },
  { symbol: "NZDZAR", name: "New Zealand Dollar / ZAR", assetType: "forex", basePrice: 9.82 },
  // ── Forex: Minor ZAR pairs ───────────────────────────────────────────────
  { symbol: "SGDZAR", name: "Singapore Dollar / ZAR", assetType: "forex", basePrice: 13.08 },
  { symbol: "HKDZAR", name: "Hong Kong Dollar / ZAR", assetType: "forex", basePrice: 2.13 },
  { symbol: "CNYZAR", name: "Chinese Yuan / ZAR", assetType: "forex", basePrice: 2.37 },
  { symbol: "NOKZAR", name: "Norwegian Krone / ZAR", assetType: "forex", basePrice: 1.79 },
  { symbol: "SEKZAR", name: "Swedish Krona / ZAR", assetType: "forex", basePrice: 1.81 },
  { symbol: "TRYZAR", name: "Turkish Lira / ZAR", assetType: "forex", basePrice: 0.369 },
  { symbol: "INRZAR", name: "Indian Rupee / ZAR", assetType: "forex", basePrice: 0.1753 },
  { symbol: "MXNZAR", name: "Mexican Peso / ZAR", assetType: "forex", basePrice: 0.952 },
  { symbol: "BRZAR",  name: "Brazilian Real / ZAR",  assetType: "forex", basePrice: 3.348 },

  // ── Precious Metals (priced in ZAR per troy oz) ─────────────────────────
  { symbol: "XAUZAR", name: "Gold / oz (ZAR)", assetType: "gold", basePrice: 76671 },
  { symbol: "XAGZAR", name: "Silver / oz (ZAR)", assetType: "gold", basePrice: 633 },
  { symbol: "XPTZAR", name: "Platinum / oz (ZAR)", assetType: "gold", basePrice: 15820 },
  { symbol: "XPDZAR", name: "Palladium / oz (ZAR)", assetType: "gold", basePrice: 15820 },
  { symbol: "KRUG",   name: "Krugerrand (1 oz gold)", assetType: "gold", basePrice: 76500 },

  // ── Crypto in ZAR ────────────────────────────────────────────────────────
  { symbol: "BTCZAR",  name: "Bitcoin / ZAR",         assetType: "crypto", basePrice: 1305000 },
  { symbol: "ETHZAR",  name: "Ethereum / ZAR",        assetType: "crypto", basePrice: 38300 },
  { symbol: "BNBZAR",  name: "BNB / ZAR",             assetType: "crypto", basePrice: 10300 },
  { symbol: "SOLZAR",  name: "Solana / ZAR",          assetType: "crypto", basePrice: 1400 },
  { symbol: "XRPZAR",  name: "XRP / ZAR",             assetType: "crypto", basePrice: 23.10 },
  { symbol: "ADAZAR",  name: "Cardano / ZAR",         assetType: "crypto", basePrice: 4.15 },
  { symbol: "AVAXZAR", name: "Avalanche / ZAR",       assetType: "crypto", basePrice: 151 },
  { symbol: "DOTZAR",  name: "Polkadot / ZAR",        assetType: "crypto", basePrice: 20.20 },
  { symbol: "LINKZAR", name: "Chainlink / ZAR",       assetType: "crypto", basePrice: 152 },
  { symbol: "LTCZAR",  name: "Litecoin / ZAR",        assetType: "crypto", basePrice: 925 },
  { symbol: "XLMZAR",  name: "Stellar / ZAR",         assetType: "crypto", basePrice: 2.67 },
  { symbol: "DOGEZAR", name: "Dogecoin / ZAR",        assetType: "crypto", basePrice: 1.81 },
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
