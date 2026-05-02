export interface EconomicEvent {
  id: string;
  time: string;
  country: string;
  currency: string;
  title: string;
  impact: "low" | "medium" | "high";
  forecast?: string | null;
  previous?: string | null;
  affects: string[];
}

// Curated rolling economic calendar — recurring events plotted relative to today
// so the calendar always shows a useful upcoming/past window.
const TEMPLATE: Omit<EconomicEvent, "time" | "id">[] = [
  { country: "US", currency: "USD", title: "FOMC Interest Rate Decision", impact: "high",
    forecast: "5.50%", previous: "5.50%",
    affects: ["EURUSD", "GBPUSD", "USDJPY", "USDCHF", "XAUUSD", "BTCUSD"] },
  { country: "US", currency: "USD", title: "Non-Farm Payrolls (NFP)", impact: "high",
    forecast: "+185k", previous: "+196k",
    affects: ["EURUSD", "USDJPY", "GBPUSD", "XAUUSD", "BTCUSD"] },
  { country: "US", currency: "USD", title: "Core CPI (m/m)", impact: "high",
    forecast: "0.3%", previous: "0.3%",
    affects: ["EURUSD", "USDJPY", "XAUUSD", "USDCAD"] },
  { country: "US", currency: "USD", title: "US GDP Advance (q/q)", impact: "high",
    forecast: "2.8%", previous: "2.6%",
    affects: ["EURUSD", "USDJPY", "GBPUSD"] },
  { country: "US", currency: "USD", title: "Initial Jobless Claims", impact: "low",
    forecast: "228k", previous: "231k",
    affects: ["EURUSD", "USDJPY"] },
  { country: "EU", currency: "EUR", title: "ECB Main Refinancing Rate", impact: "high",
    forecast: "4.00%", previous: "4.00%",
    affects: ["EURUSD", "EURGBP", "EURJPY", "EURCHF", "EURAUD"] },
  { country: "EU", currency: "EUR", title: "Eurozone HICP (y/y)", impact: "medium",
    forecast: "2.4%", previous: "2.6%",
    affects: ["EURUSD", "EURGBP", "EURJPY"] },
  { country: "GB", currency: "GBP", title: "BoE Bank Rate", impact: "high",
    forecast: "5.00%", previous: "5.00%",
    affects: ["GBPUSD", "EURGBP", "GBPJPY"] },
  { country: "GB", currency: "GBP", title: "UK CPI (y/y)", impact: "medium",
    forecast: "2.2%", previous: "2.0%",
    affects: ["GBPUSD", "EURGBP", "GBPJPY"] },
  { country: "JP", currency: "JPY", title: "BoJ Policy Rate", impact: "high",
    forecast: "0.25%", previous: "0.25%",
    affects: ["USDJPY", "EURJPY", "GBPJPY", "AUDJPY"] },
  { country: "AU", currency: "AUD", title: "RBA Cash Rate", impact: "medium",
    forecast: "4.10%", previous: "4.10%",
    affects: ["AUDUSD", "EURAUD", "AUDJPY"] },
  { country: "CA", currency: "CAD", title: "BoC Overnight Rate", impact: "medium",
    forecast: "4.25%", previous: "4.50%",
    affects: ["USDCAD"] },
  { country: "CN", currency: "CNY", title: "China Manufacturing PMI", impact: "medium",
    forecast: "50.4", previous: "50.1",
    affects: ["AUDUSD", "USDCNH", "USDSGD"] },
  { country: "ZA", currency: "ZAR", title: "SARB Repo Rate Decision", impact: "medium",
    forecast: "8.00%", previous: "8.25%",
    affects: ["USDZAR"] },
];

export function listEvents(): EconomicEvent[] {
  const now = Date.now();
  // Spread events across -3 to +14 days from "now" using deterministic hours.
  return TEMPLATE.map((t, i) => {
    const dayOffset = ((i * 53) % 18) - 3; // -3..+14 ish
    const hour = (i * 7) % 24;
    const ts = new Date(now);
    ts.setHours(hour, 0, 0, 0);
    ts.setDate(ts.getDate() + dayOffset);
    return {
      id: `evt_${i}_${ts.toISOString().slice(0, 10)}`,
      time: ts.toISOString(),
      ...t,
    };
  }).sort((a, b) => a.time.localeCompare(b.time));
}

export function eventsAffecting(symbol: string): EconomicEvent[] {
  return listEvents().filter((e) => e.affects.includes(symbol.toUpperCase()));
}
