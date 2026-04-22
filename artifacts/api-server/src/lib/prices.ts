type AssetType = "stock" | "forex" | "crypto" | "gold";

interface PriceInfo {
  symbol: string;
  name: string;
  assetType: AssetType;
  basePrice: number;
}

const CATALOG: PriceInfo[] = [
  { symbol: "AAPL", name: "Apple Inc.", assetType: "stock", basePrice: 232.4 },
  { symbol: "MSFT", name: "Microsoft Corp.", assetType: "stock", basePrice: 438.1 },
  { symbol: "NVDA", name: "NVIDIA Corp.", assetType: "stock", basePrice: 138.6 },
  { symbol: "TSLA", name: "Tesla Inc.", assetType: "stock", basePrice: 248.9 },
  { symbol: "GOOGL", name: "Alphabet Inc.", assetType: "stock", basePrice: 178.3 },
  { symbol: "AMZN", name: "Amazon.com Inc.", assetType: "stock", basePrice: 196.5 },
  { symbol: "BTC", name: "Bitcoin", assetType: "crypto", basePrice: 67890.0 },
  { symbol: "ETH", name: "Ethereum", assetType: "crypto", basePrice: 3540.0 },
  { symbol: "SOL", name: "Solana", assetType: "crypto", basePrice: 168.4 },
  { symbol: "ADA", name: "Cardano", assetType: "crypto", basePrice: 0.42 },
  { symbol: "EURUSD", name: "Euro / US Dollar", assetType: "forex", basePrice: 1.084 },
  { symbol: "GBPUSD", name: "British Pound / US Dollar", assetType: "forex", basePrice: 1.272 },
  { symbol: "USDJPY", name: "US Dollar / Japanese Yen", assetType: "forex", basePrice: 152.4 },
  { symbol: "AUDUSD", name: "Australian Dollar / US Dollar", assetType: "forex", basePrice: 0.661 },
  { symbol: "XAU", name: "Gold (per oz)", assetType: "gold", basePrice: 2654.5 },
  { symbol: "XAG", name: "Silver (per oz)", assetType: "gold", basePrice: 31.2 },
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
  const driftPct = (r() - 0.5) * 0.06; // -3% to +3% from base
  const dayChangePct = (r() - 0.5) * 0.08; // -4% to +4% intraday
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
  // generate from oldest to newest with mean reversion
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
