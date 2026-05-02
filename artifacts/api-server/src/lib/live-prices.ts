/**
 * Live market prices for all bot-tradable pairs (global, USD-quoted).
 *
 * Sources (free, no API key required):
 *   open.er-api.com  — all forex pairs (ECB/mid-market daily rates, USD base)
 *   CoinGecko        — crypto in USD + gold (XAUT Tether Gold ≈ 1 troy oz)
 *
 * Silver (XAGUSD), Platinum (XPTUSD) and Palladium (XPDUSD) derive from the
 * live gold USD price using typical spot ratios when gold is available,
 * otherwise fall back to static values.
 *
 * open.er-api responses are USD-base, so `rates[XYZ]` = how many XYZ per 1 USD:
 *   USDXYZ   = rates[XYZ]
 *   XYZUSD   = 1 / rates[XYZ]
 *   XYZABC   = rates[ABC] / rates[XYZ]   (cross rate)
 *
 * Results are cached for CACHE_TTL_MS to avoid hammering the free APIs.
 */

export interface LiveQuote {
  symbol: string;
  price: number;
  prevPrice: number;
  source: "live" | "derived" | "fallback";
  fetchedAt: string;
}

const CACHE_TTL_MS = 60_000;

interface Cache {
  quotes: Map<string, LiveQuote>;
  fetchedAt: number;
}

let cache: Cache | null = null;

/** Static fallback prices used when the live APIs fail */
const FALLBACK: Record<string, number> = {
  // Forex majors
  EURUSD: 1.0850, GBPUSD: 1.2650, AUDUSD: 0.6630, NZDUSD: 0.6020,
  USDJPY: 152.40, USDCHF: 0.9020, USDCAD: 1.3580,
  // Forex crosses
  EURGBP: 0.8580, EURJPY: 165.40, GBPJPY: 192.80, EURAUD: 1.6360,
  EURCHF: 0.9790, AUDJPY: 101.05, CHFJPY: 168.95, NZDJPY: 91.74,
  // Forex exotics
  USDZAR: 18.65, USDTRY: 32.40, USDMXN: 17.50, USDSGD: 1.3490,
  USDHKD: 7.8200, USDCNH: 7.2350, USDNOK: 10.85, USDSEK: 10.62,
  // Metals (USD per oz)
  XAUUSD: 4115, XAGUSD: 41.15, XPTUSD: 945, XPDUSD: 1015,
  // Crypto (USD)
  BTCUSD: 70000, ETHUSD: 2050, BNBUSD: 555, SOLUSD: 75,
  XRPUSD: 1.24, ADAUSD: 0.225, AVAXUSD: 8.10, DOTUSD: 1.085,
  LINKUSD: 8.15, LTCUSD: 49.65, XLMUSD: 0.143, DOGEUSD: 0.097,
};

/** Pairs where USD is the base (price = rates[code], code is the quote leg) */
const USD_BASE_PAIRS: { symbol: string; code: string }[] = [
  { symbol: "USDJPY", code: "JPY" },
  { symbol: "USDCHF", code: "CHF" },
  { symbol: "USDCAD", code: "CAD" },
  { symbol: "USDZAR", code: "ZAR" },
  { symbol: "USDTRY", code: "TRY" },
  { symbol: "USDMXN", code: "MXN" },
  { symbol: "USDSGD", code: "SGD" },
  { symbol: "USDHKD", code: "HKD" },
  { symbol: "USDCNH", code: "CNY" }, // open.er-api uses CNY for offshore yuan
  { symbol: "USDNOK", code: "NOK" },
  { symbol: "USDSEK", code: "SEK" },
];

/** Pairs where USD is the quote leg (price = 1 / rates[code]) */
const USD_QUOTE_PAIRS: { symbol: string; code: string }[] = [
  { symbol: "EURUSD", code: "EUR" },
  { symbol: "GBPUSD", code: "GBP" },
  { symbol: "AUDUSD", code: "AUD" },
  { symbol: "NZDUSD", code: "NZD" },
];

/**
 * Crosses (no USD leg) — price = rates[quote] / rates[base].
 * For symbol XYZABC: base = XYZ, quote = ABC.
 */
const CROSS_PAIRS: { symbol: string; base: string; quote: string }[] = [
  { symbol: "EURGBP", base: "EUR", quote: "GBP" },
  { symbol: "EURJPY", base: "EUR", quote: "JPY" },
  { symbol: "GBPJPY", base: "GBP", quote: "JPY" },
  { symbol: "EURAUD", base: "EUR", quote: "AUD" },
  { symbol: "EURCHF", base: "EUR", quote: "CHF" },
  { symbol: "AUDJPY", base: "AUD", quote: "JPY" },
  { symbol: "CHFJPY", base: "CHF", quote: "JPY" },
  { symbol: "NZDJPY", base: "NZD", quote: "JPY" },
];

/** CoinGecko coin ID → USD pair symbol */
const CRYPTO_MAP: Record<string, string> = {
  "bitcoin":     "BTCUSD",
  "ethereum":    "ETHUSD",
  "binancecoin": "BNBUSD",
  "solana":      "SOLUSD",
  "ripple":      "XRPUSD",
  "cardano":     "ADAUSD",
  "avalanche-2": "AVAXUSD",
  "polkadot":    "DOTUSD",
  "chainlink":   "LINKUSD",
  "litecoin":    "LTCUSD",
  "stellar":     "XLMUSD",
  "dogecoin":    "DOGEUSD",
  "tether-gold": "XAUUSD",  // 1 token ≈ 1 troy oz gold (USD)
};

/**
 * Symbol-aware tick precision matching MT4/MT5 conventions:
 *   • JPY-quoted pairs (e.g. USDJPY, EURJPY)  → 3 dp  (digits=3, pip=0.01)
 *   • Non-JPY forex (EURUSD, GBPUSD, USDZAR…) → 5 dp  (digits=5, pip=0.0001)
 *   • Metals (XAUUSD/XAGUSD/XPTUSD/XPDUSD)    → 2 dp
 *   • Crypto: scale-dependent (BTC 2 dp, ETH 2 dp, sub-$1 alts 6 dp)
 */
function precisionForSymbol(symbol: string, price: number): number {
  const s = symbol.toUpperCase();
  // JPY-quoted forex pairs trade at 2-3 dp regardless of magnitude.
  if (/JPY$/.test(s) && s.length === 6 && !s.startsWith("BTC") && !s.startsWith("ETH")) return 3;
  // Metals use the XAU/XAG/XPT/XPD prefix.
  if (/^X[A-Z]{2}USD$/.test(s)) return 2;
  // Non-JPY forex (6-char ending in 3-letter ISO code).
  if (/^[A-Z]{6}$/.test(s) && /USD$|^USD/.test(s)) {
    if (price >= 100) return 4; // exotics like USDTRY (~32) — keep 4 dp
    return 5;
  }
  // Crypto / fallback by magnitude.
  if (price >= 1000) return 2;
  if (price >= 10)   return 4;
  if (price >= 1)    return 4;
  if (price >= 0.1)  return 5;
  return 6;
}

async function fetchJson(url: string, timeoutMs = 8_000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchForex(quotes: Map<string, LiveQuote>, now: string): Promise<void> {
  const data = (await fetchJson("https://open.er-api.com/v6/latest/USD")) as {
    rates: Record<string, number>;
  };
  const rates = data.rates ?? {};

  // USD-base pairs: USDXYZ = rates[XYZ]
  for (const { symbol, code } of USD_BASE_PAIRS) {
    const r = rates[code];
    if (r && r > 0) {
      const price = +r.toFixed(precisionForSymbol(symbol, r));
      quotes.set(symbol, { symbol, price, prevPrice: price, source: "live", fetchedAt: now });
    }
  }

  // USD-quote pairs: XYZUSD = 1 / rates[XYZ]
  for (const { symbol, code } of USD_QUOTE_PAIRS) {
    const r = rates[code];
    if (r && r > 0) {
      const p = 1 / r;
      const price = +p.toFixed(precisionForSymbol(symbol, p));
      quotes.set(symbol, { symbol, price, prevPrice: price, source: "live", fetchedAt: now });
    }
  }

  // Crosses: XYZABC = rates[ABC] / rates[XYZ]
  for (const { symbol, base, quote } of CROSS_PAIRS) {
    const rb = rates[base];
    const rq = rates[quote];
    if (rb && rq && rb > 0 && rq > 0) {
      const p = rq / rb;
      const price = +p.toFixed(precisionForSymbol(symbol, p));
      quotes.set(symbol, { symbol, price, prevPrice: price, source: "live", fetchedAt: now });
    }
  }
}

async function fetchCrypto(quotes: Map<string, LiveQuote>, now: string): Promise<void> {
  const ids = Object.keys(CRYPTO_MAP).join(",");
  const data = (await fetchJson(
    `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`,
  )) as Record<string, Record<string, number>>;

  for (const [coinId, symbol] of Object.entries(CRYPTO_MAP)) {
    const price = data[coinId]?.usd;
    if (price && price > 0) {
      const p = +price.toFixed(precisionForSymbol(symbol, price));
      quotes.set(symbol, { symbol, price: p, prevPrice: p, source: "live", fetchedAt: now });
    }
  }
}

/**
 * Silver, platinum and palladium are not on free APIs — derive from live
 * gold (XAUUSD) using approximate spot ratios.
 *   Gold/Silver ratio    ≈ 100   (current ~100)
 *   Gold/Platinum ratio  ≈ 4.4   (current ~4.4)
 *   Gold/Palladium ratio ≈ 4.0   (current ~4.0)
 */
function fillDerivedMetals(quotes: Map<string, LiveQuote>, now: string): void {
  const gold = quotes.get("XAUUSD");

  const metals: { symbol: string; goldRatio: number }[] = [
    { symbol: "XAGUSD", goldRatio: 100 },
    { symbol: "XPTUSD", goldRatio: 4.4 },
    { symbol: "XPDUSD", goldRatio: 4.0 },
  ];

  for (const { symbol, goldRatio } of metals) {
    if (!quotes.has(symbol)) {
      if (gold) {
        const p = gold.price / goldRatio;
        const price = +p.toFixed(precisionForSymbol(symbol, p));
        quotes.set(symbol, { symbol, price, prevPrice: price, source: "derived", fetchedAt: now });
      } else {
        const fb = FALLBACK[symbol] ?? 0;
        quotes.set(symbol, { symbol, price: fb, prevPrice: fb, source: "fallback", fetchedAt: now });
      }
    }
  }
}

async function fetchAllQuotes(): Promise<Map<string, LiveQuote>> {
  const now = new Date().toISOString();
  const quotes = new Map<string, LiveQuote>();

  await Promise.allSettled([
    fetchForex(quotes, now),
    fetchCrypto(quotes, now),
  ]);

  fillDerivedMetals(quotes, now);

  // Backfill any remaining symbols with static fallback prices
  for (const [sym, fb] of Object.entries(FALLBACK)) {
    if (!quotes.has(sym)) {
      quotes.set(sym, { symbol: sym, price: fb, prevPrice: fb, source: "fallback", fetchedAt: now });
    }
  }

  return quotes;
}

/** Returns live quotes, using the cache while still fresh. */
export async function getLiveQuotes(): Promise<LiveQuote[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return Array.from(cache.quotes.values());
  }

  const prevQuotes = cache?.quotes;
  const quotes = await fetchAllQuotes();

  // Use the previous cycle's price as prevPrice so changePct is a real Δ.
  // First load: prevPrice = current → Δ = 0 (avoids spurious huge moves vs fallback).
  for (const q of quotes.values()) {
    const prev = prevQuotes?.get(q.symbol);
    q.prevPrice = (prev && prev.source !== "fallback") ? prev.price : q.price;
  }

  cache = { quotes, fetchedAt: Date.now() };
  return Array.from(quotes.values());
}

/** Get a single symbol's live USD price, or null if unavailable. */
export async function getLivePrice(symbol: string): Promise<number | null> {
  const quotes = await getLiveQuotes();
  return quotes.find((q) => q.symbol === symbol)?.price ?? null;
}
