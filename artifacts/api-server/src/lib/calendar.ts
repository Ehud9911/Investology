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
    affects: ["USDZAR", "EURZAR", "GBPZAR", "XAUZAR", "BTCZAR"] },
  { country: "US", currency: "USD", title: "Non-Farm Payrolls (NFP)", impact: "high",
    forecast: "+185k", previous: "+196k",
    affects: ["USDZAR", "XAUZAR", "BTCZAR"] },
  { country: "US", currency: "USD", title: "Core CPI (m/m)", impact: "high",
    forecast: "0.3%", previous: "0.3%",
    affects: ["USDZAR", "XAUZAR"] },
  { country: "ZA", currency: "ZAR", title: "SARB Repo Rate Decision", impact: "high",
    forecast: "8.00%", previous: "8.25%",
    affects: ["USDZAR", "EURZAR", "GBPZAR"] },
  { country: "ZA", currency: "ZAR", title: "SA Headline CPI (y/y)", impact: "high",
    forecast: "5.1%", previous: "5.3%",
    affects: ["USDZAR", "EURZAR"] },
  { country: "ZA", currency: "ZAR", title: "SA Retail Sales (y/y)", impact: "medium",
    forecast: "2.4%", previous: "2.0%",
    affects: ["USDZAR"] },
  { country: "EU", currency: "EUR", title: "ECB Main Refinancing Rate", impact: "high",
    forecast: "4.00%", previous: "4.00%",
    affects: ["EURZAR", "USDZAR"] },
  { country: "GB", currency: "GBP", title: "BoE Bank Rate", impact: "high",
    forecast: "5.00%", previous: "5.00%",
    affects: ["GBPZAR", "EURZAR"] },
  { country: "GB", currency: "GBP", title: "UK CPI (y/y)", impact: "medium",
    forecast: "2.2%", previous: "2.0%",
    affects: ["GBPZAR"] },
  { country: "AU", currency: "AUD", title: "RBA Cash Rate", impact: "medium",
    forecast: "4.10%", previous: "4.10%",
    affects: ["AUDZAR"] },
  { country: "CN", currency: "CNY", title: "China Manufacturing PMI", impact: "medium",
    forecast: "50.4", previous: "50.1",
    affects: ["AUDZAR", "USDZAR"] },
  { country: "US", currency: "USD", title: "Initial Jobless Claims", impact: "low",
    forecast: "228k", previous: "231k",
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
