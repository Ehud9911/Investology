/**
 * Live market prices for all bot-tradable pairs.
 *
 * Sources (free, no API key):
 *   open.er-api.com  — all forex pairs (ECB/mid-market daily rates via USD base)
 *   CoinGecko        — crypto in ZAR + gold (XAUT Tether Gold ≈ 1 troy oz)
 *
 * Silver (XAGZAR), Platinum (XPTZAR) and Palladium (XPDZAR) derive from
 * live gold ZAR price using typical spot ratios when gold is available,
 * otherwise fall back to static values.
 *
 * Results are cached for CACHE_TTL_MS to avoid hammering free APIs.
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

/** Static fallback prices (ZAR) used when APIs fail */
const FALLBACK: Record<string, number> = {
  // Majors
  USDZAR: 16.65, EURZAR: 19.53, GBPZAR: 22.59, AUDZAR: 11.99,
  JPYZAR: 0.1060, CHFZAR: 21.30, CADZAR: 12.25, NZDZAR: 9.82,
  // Minors
  SGDZAR: 13.08, HKDZAR: 2.13, CNYZAR: 2.37, NOKZAR: 1.79,
  SEKZAR: 1.81, TRYZAR: 0.369, INRZAR: 0.1753, MXNZAR: 0.952,
  BRZAR: 3.348,
  // Metals
  XAUZAR: 76671, XAGZAR: 633, XPTZAR: 15820, XPDZAR: 15820,
  // Crypto
  BTCZAR: 1305000, ETHZAR: 38300, BNBZAR: 10300, SOLZAR: 1400,
  XRPZAR: 23.10, ADAZAR: 4.15, AVAXZAR: 151, DOTZAR: 20.20,
  LINKZAR: 152, LTCZAR: 925, XLMZAR: 2.67, DOGEZAR: 1.81,
};

/** open.er-api currency code → ZAR pair symbol */
const FOREX_MAP: Record<string, string> = {
  EUR: "EURZAR", GBP: "GBPZAR", AUD: "AUDZAR", JPY: "JPYZAR",
  CHF: "CHFZAR", CAD: "CADZAR", NZD: "NZDZAR", SGD: "SGDZAR",
  HKD: "HKDZAR", CNY: "CNYZAR", NOK: "NOKZAR", SEK: "SEKZAR",
  TRY: "TRYZAR", INR: "INRZAR", MXN: "MXNZAR", BRL: "BRZAR",
};

/** CoinGecko coin ID → ZAR pair symbol */
const CRYPTO_MAP: Record<string, string> = {
  "bitcoin":           "BTCZAR",
  "ethereum":          "ETHZAR",
  "binancecoin":       "BNBZAR",
  "solana":            "SOLZAR",
  "ripple":            "XRPZAR",
  "cardano":           "ADAZAR",
  "avalanche-2":       "AVAXZAR",
  "polkadot":          "DOTZAR",
  "chainlink":         "LINKZAR",
  "litecoin":          "LTCZAR",
  "stellar":           "XLMZAR",
  "dogecoin":          "DOGEZAR",
  "tether-gold":       "XAUZAR",   // 1 troy oz gold
};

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
  const zarPerUsd = rates["ZAR"];
  if (!zarPerUsd || zarPerUsd <= 0) return;

  quotes.set("USDZAR", { symbol: "USDZAR", price: +zarPerUsd.toFixed(4), prevPrice: zarPerUsd, source: "live", fetchedAt: now });

  for (const [code, symbol] of Object.entries(FOREX_MAP)) {
    const rate = rates[code];
    if (rate && rate > 0) {
      // cross rate: how many ZAR per 1 unit of `code`
      const precision = rate > 50 ? 5 : rate > 1 ? 4 : 5;
      const price = +(zarPerUsd / rate).toFixed(precision);
      quotes.set(symbol, { symbol, price, prevPrice: price, source: "live", fetchedAt: now });
    }
  }
}

async function fetchCrypto(quotes: Map<string, LiveQuote>, now: string): Promise<void> {
  const ids = Object.keys(CRYPTO_MAP).join(",");
  const data = (await fetchJson(
    `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=zar`,
  )) as Record<string, Record<string, number>>;

  for (const [coinId, symbol] of Object.entries(CRYPTO_MAP)) {
    const price = data[coinId]?.zar;
    if (price && price > 0) {
      quotes.set(symbol, { symbol, price, prevPrice: price, source: "live", fetchedAt: now });
    }
  }
}

/**
 * Silver, platinum and palladium are not available on free tier APIs.
 * Derive them from live gold price using approximate spot ratios when
 * gold is available, otherwise use fallbacks.
 *   Gold/Silver ratio  ≈ 100 (current ~105)
 *   Gold/Platinum ratio ≈ 5  (current ~4.8)
 *   Gold/Palladium ratio ≈ 5 (current ~4.8)
 */
function fillDerivedMetals(quotes: Map<string, LiveQuote>, now: string): void {
  const gold = quotes.get("XAUZAR");

  const metals: { symbol: string; goldRatio: number }[] = [
    { symbol: "XAGZAR", goldRatio: 100 },
    { symbol: "XPTZAR", goldRatio: 5 },
    { symbol: "XPDZAR", goldRatio: 5 },
  ];

  for (const { symbol, goldRatio } of metals) {
    if (!quotes.has(symbol)) {
      if (gold) {
        const price = +( gold.price / goldRatio).toFixed(0);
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

  // Fill any remaining symbols with fallback
  for (const [sym, fb] of Object.entries(FALLBACK)) {
    if (!quotes.has(sym)) {
      quotes.set(sym, { symbol: sym, price: fb, prevPrice: fb, source: "fallback", fetchedAt: now });
    }
  }

  return quotes;
}

/** Returns live quotes, using the cache when still fresh. */
export async function getLiveQuotes(): Promise<LiveQuote[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return Array.from(cache.quotes.values());
  }

  const prevQuotes = cache?.quotes;
  const quotes = await fetchAllQuotes();

  // Use previous live price as prevPrice for Δ computation.
  // On first load prevPrice = current → Δ = 0 (avoids spurious big moves vs fallback).
  for (const q of quotes.values()) {
    const prev = prevQuotes?.get(q.symbol);
    q.prevPrice = (prev && prev.source !== "fallback") ? prev.price : q.price;
  }

  cache = { quotes, fetchedAt: Date.now() };
  return Array.from(quotes.values());
}

/** Get a single symbol's live price (ZAR), or null if unavailable. */
export async function getLivePrice(symbol: string): Promise<number | null> {
  const quotes = await getLiveQuotes();
  return quotes.find((q) => q.symbol === symbol)?.price ?? null;
}
