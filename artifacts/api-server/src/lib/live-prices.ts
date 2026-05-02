/**
 * Live market prices for the trading-bot pairs.
 * Sources (all free, no API key):
 *   - https://open.er-api.com   — forex cross rates (ECB/Fed daily)
 *   - https://api.coingecko.com — crypto + gold (Tether Gold XAUT ≈ 1 troy oz)
 * Results are cached for CACHE_TTL_MS to avoid hammering free APIs.
 */

export interface LiveQuote {
  symbol: string;
  price: number;
  /** Change since last cache miss (can be 0 if first fetch) */
  prevPrice: number;
  source: "live" | "fallback";
  fetchedAt: string;
}

const CACHE_TTL_MS = 60_000;

interface Cache {
  quotes: Map<string, LiveQuote>;
  fetchedAt: number;
}

let cache: Cache | null = null;

/** Static fallbacks (roughly current levels) used when APIs fail */
const FALLBACK: Record<string, number> = {
  USDZAR: 18.42,
  EURZAR: 19.95,
  GBPZAR: 23.41,
  AUDZAR: 12.18,
  XAUZAR: 48920,
  BTCZAR: 1250000,
  ETHZAR: 65200,
};

async function fetchJson(url: string, timeoutMs = 8000): Promise<unknown> {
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

async function fetchLiveQuotes(): Promise<Map<string, LiveQuote>> {
  const now = new Date().toISOString();
  const quotes = new Map<string, LiveQuote>();

  // ── 1. Forex via open.er-api.com ─────────────────────────────────────────
  try {
    const data = (await fetchJson("https://open.er-api.com/v6/latest/USD")) as {
      rates: Record<string, number>;
    };
    const rates = data.rates ?? {};
    const zarPerUsd = rates["ZAR"];
    if (zarPerUsd && zarPerUsd > 0) {
      // USDZAR
      quotes.set("USDZAR", { symbol: "USDZAR", price: +zarPerUsd.toFixed(4), prevPrice: FALLBACK["USDZAR"], source: "live", fetchedAt: now });
      // Cross rates: XXZAR = ZAR_per_USD / XXX_per_USD
      for (const [foreign, pair] of [["EUR", "EURZAR"], ["GBP", "GBPZAR"], ["AUD", "AUDZAR"]] as const) {
        const rate = rates[foreign];
        if (rate && rate > 0) {
          const cross = +(zarPerUsd / rate).toFixed(4);
          quotes.set(pair, { symbol: pair, price: cross, prevPrice: FALLBACK[pair], source: "live", fetchedAt: now });
        }
      }
    }
  } catch {
    // fallback added below
  }

  // ── 2. Crypto + Gold via CoinGecko ────────────────────────────────────────
  try {
    const data = (await fetchJson(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether-gold&vs_currencies=zar",
    )) as Record<string, Record<string, number>>;

    if (data.bitcoin?.zar) quotes.set("BTCZAR", { symbol: "BTCZAR", price: data.bitcoin.zar, prevPrice: FALLBACK["BTCZAR"], source: "live", fetchedAt: now });
    if (data.ethereum?.zar) quotes.set("ETHZAR", { symbol: "ETHZAR", price: data.ethereum.zar, prevPrice: FALLBACK["ETHZAR"], source: "live", fetchedAt: now });
    // tether-gold = XAUT ≈ 1 troy oz of gold
    if (data["tether-gold"]?.zar) quotes.set("XAUZAR", { symbol: "XAUZAR", price: data["tether-gold"].zar, prevPrice: FALLBACK["XAUZAR"], source: "live", fetchedAt: now });
  } catch {
    // fallback added below
  }

  // ── Fill any missing pairs with fallback ────────────────────────────────
  for (const [sym, fb] of Object.entries(FALLBACK)) {
    if (!quotes.has(sym)) {
      quotes.set(sym, { symbol: sym, price: fb, prevPrice: fb, source: "fallback", fetchedAt: now });
    }
  }

  return quotes;
}

/** Returns live quotes, hitting the cache when fresh. */
export async function getLiveQuotes(): Promise<LiveQuote[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return Array.from(cache.quotes.values());
  }
  const prevQuotes = cache?.quotes;
  const quotes = await fetchLiveQuotes();

  // carry forward previous live price for Δ display
  // If there's no prior live reading, set prevPrice = current so Δ = 0 on first load
  for (const q of quotes.values()) {
    const prev = prevQuotes?.get(q.symbol);
    q.prevPrice = (prev?.source === "live" ? prev.price : null) ?? q.price;
  }

  cache = { quotes, fetchedAt: Date.now() };
  return Array.from(quotes.values());
}

/** Convenience: get a single symbol's live price (ZAR) or null. */
export async function getLivePrice(symbol: string): Promise<number | null> {
  const quotes = await getLiveQuotes();
  return quotes.find((q) => q.symbol === symbol)?.price ?? null;
}
