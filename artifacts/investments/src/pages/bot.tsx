import { useEffect, useMemo, useState } from "react";
import {
  useGetBotConnection,
  useUpdateBotConnection,
  useListBotPositions,
  useGetBotStrategy,
  useUpdateBotStrategy,
  useListEconomicEvents,
  useListBotSignals,
  useGenerateBotSignal,
  useDispatchBotSignal,
  useRunBacktest,
  useListBotPrices,
  type BotSignal,
  type EconomicEvent,
  type BotLiveQuote,
  BotConnectionInputPlatform,
  BotConnectionInputBridge,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Bot, Bell, Calendar, CircuitBoard, Cog, FlaskConical, Plug,
  TrendingUp, TrendingDown, Minus, Send, Sparkles, AlertTriangle, CheckCircle2,
  Activity, ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useToast } from "@/hooks/use-toast";

type Tab = "overview" | "signals" | "calendar" | "backtest" | "connect";
type AssetFilter = "all" | "forex" | "metals" | "crypto";

const ALL_PAIRS: { symbol: string; type: AssetFilter }[] = [
  // Forex majors
  { symbol: "EURUSD", type: "forex" }, { symbol: "GBPUSD", type: "forex" },
  { symbol: "AUDUSD", type: "forex" }, { symbol: "NZDUSD", type: "forex" },
  { symbol: "USDJPY", type: "forex" }, { symbol: "USDCHF", type: "forex" },
  { symbol: "USDCAD", type: "forex" },
  // Forex crosses (minors)
  { symbol: "EURGBP", type: "forex" }, { symbol: "EURJPY", type: "forex" },
  { symbol: "GBPJPY", type: "forex" }, { symbol: "EURAUD", type: "forex" },
  { symbol: "EURCHF", type: "forex" }, { symbol: "AUDJPY", type: "forex" },
  { symbol: "CHFJPY", type: "forex" }, { symbol: "NZDJPY", type: "forex" },
  // Forex exotics
  { symbol: "USDZAR", type: "forex" }, { symbol: "USDTRY", type: "forex" },
  { symbol: "USDMXN", type: "forex" }, { symbol: "USDSGD", type: "forex" },
  { symbol: "USDHKD", type: "forex" }, { symbol: "USDCNH", type: "forex" },
  { symbol: "USDNOK", type: "forex" }, { symbol: "USDSEK", type: "forex" },
  // Metals (USD per troy oz)
  { symbol: "XAUUSD", type: "metals" }, { symbol: "XAGUSD", type: "metals" },
  { symbol: "XPTUSD", type: "metals" }, { symbol: "XPDUSD", type: "metals" },
  // Crypto
  { symbol: "BTCUSD",  type: "crypto" }, { symbol: "ETHUSD",  type: "crypto" },
  { symbol: "BNBUSD",  type: "crypto" }, { symbol: "SOLUSD",  type: "crypto" },
  { symbol: "XRPUSD",  type: "crypto" }, { symbol: "ADAUSD",  type: "crypto" },
  { symbol: "AVAXUSD", type: "crypto" }, { symbol: "DOTUSD",  type: "crypto" },
  { symbol: "LINKUSD", type: "crypto" }, { symbol: "LTCUSD",  type: "crypto" },
  { symbol: "XLMUSD",  type: "crypto" }, { symbol: "DOGEUSD", type: "crypto" },
];

/**
 * Symbol-aware price formatter matching MT4/MT5 conventions:
 *   • JPY-quoted forex pairs → 3 dp (USDJPY 157.081)
 *   • Non-JPY forex          → 5 dp (EURUSD 1.17244)
 *   • Metals (XAU/XAG/XPT/XPD) → 2 dp
 *   • Crypto / fallback by magnitude
 */
function fmtPrice(price: number, symbol?: string): string {
  const s = (symbol ?? "").toUpperCase();
  // JPY-quoted forex: 3 decimals (5-digit MT4/MT5 standard)
  if (/JPY$/.test(s) && s.length === 6 && !s.startsWith("BTC") && !s.startsWith("ETH")) {
    return Number(price).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  }
  // Metals: 2 decimals
  if (/^X[A-Z]{2}USD$/.test(s)) {
    return Number(price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  // Non-JPY forex: 5 decimals
  if (/^[A-Z]{6}$/.test(s) && /USD$|^USD/.test(s) && !s.startsWith("BTC") && !s.startsWith("ETH")) {
    if (price >= 100) return Number(price).toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    return Number(price).toLocaleString("en-US", { minimumFractionDigits: 5, maximumFractionDigits: 5 });
  }
  // Crypto / fallback by magnitude
  if (price >= 10_000) return Number(price).toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (price >= 100)    return Number(price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (price >= 1)      return Number(price).toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 5 });
  return Number(price).toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 6 });
}

const ASSET_FILTER_LABELS: Record<AssetFilter, string> = {
  all: "All", forex: "Forex", metals: "Metals", crypto: "Crypto",
};

function PricesTicker() {
  const [filter, setFilter] = useState<AssetFilter>("all");
  const { data: quotes, refetch } = useListBotPrices();

  // Auto-refresh every 60 s to pick up new live prices from the server cache
  useEffect(() => {
    const id = setInterval(() => { void refetch(); }, 60_000);
    return () => clearInterval(id);
  }, [refetch]);

  const quoteMap = useMemo(() => {
    const m = new Map<string, BotLiveQuote>();
    (quotes ?? []).forEach((q) => m.set(q.symbol, q));
    return m;
  }, [quotes]);

  const visible = ALL_PAIRS.filter((p) => filter === "all" || p.type === filter);

  const liveCount = quotes?.filter((q) => q.source === "live").length ?? 0;
  const totalCount = quotes?.length ?? 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1 bg-secondary/30 p-0.5 rounded-sm">
          {(["all", "forex", "metals", "crypto"] as AssetFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 text-[10px] uppercase font-mono tracking-wider rounded-sm ${filter === f ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {ASSET_FILTER_LABELS[f]}
            </button>
          ))}
        </div>
        {quotes && (
          <Badge variant="outline" className={`text-[9px] uppercase font-mono ${liveCount === totalCount ? "border-[#00c853]/50 text-[#00c853]" : "border-yellow-500/50 text-yellow-400"}`}>
            {liveCount === totalCount ? "● All Live" : `● ${liveCount}/${totalCount} Live`}
          </Badge>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
        {!quotes &&
          visible.slice(0, 8).map((p) => <Skeleton key={p.symbol} className="h-[72px] w-28 shrink-0" />)
        }
        {quotes && visible.map((p) => {
          const q = quoteMap.get(p.symbol);
          if (!q) return null;
          const up = q.changePct > 0;
          const down = q.changePct < 0;
          const colour = up ? "text-[#00c853]" : down ? "text-[#ff3b30]" : "text-muted-foreground";
          return (
            <div key={q.symbol} className="shrink-0 bg-secondary/40 border border-border/30 rounded-sm px-3 py-2 min-w-[120px] hover:border-border/70 transition-colors">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[10px] font-mono text-muted-foreground uppercase">{q.symbol}</span>
                <span className="text-[8px] font-mono text-muted-foreground/60 uppercase">{q.source === "live" ? "●" : q.source === "derived" ? "◈" : "○"}</span>
              </div>
              <div className="text-sm font-mono font-medium tab-nums leading-tight">{fmtPrice(q.price, q.symbol)}</div>
              <div className={`text-[10px] font-mono mt-0.5 ${colour}`}>
                {q.changePct === 0 ? "—" : `${up ? "▲" : "▼"} ${Math.abs(q.changePct).toFixed(3)}%`}
              </div>
            </div>
          );
        })}
      </div>
      <div className="text-[9px] font-mono text-muted-foreground/50 flex gap-3">
        <span>● Live  ◈ Gold-derived  ○ Estimated</span>
      </div>
    </div>
  );
}

export default function BotPage() {
  const [tab, setTab] = useState<Tab>("overview");

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: CircuitBoard },
    { id: "signals", label: "Signals", icon: Sparkles },
    { id: "calendar", label: "Calendar", icon: Calendar },
    { id: "backtest", label: "Backtest", icon: FlaskConical },
    { id: "connect", label: "Connect", icon: Plug },
  ];

  return (
    <div className="space-y-6">
      <section className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Bot size={24} className="text-primary" />
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight uppercase">Trading Bot</h1>
            <Badge variant="outline" className="text-[9px] uppercase border-primary/40 text-primary font-mono">MT4 / MT5</Badge>
          </div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-mono">
            Global FX • Metals • Crypto — hybrid macro + technical engine, AI reads the calendar
          </p>
        </div>
      </section>

      <PricesTicker />

      <div className="flex gap-1 bg-secondary/40 p-1 rounded-md overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-mono uppercase tracking-wider rounded-sm transition-colors whitespace-nowrap ${active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Icon size={12} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" && <Overview goto={setTab} />}
      {tab === "signals" && <Signals />}
      {tab === "calendar" && <CalendarView />}
      {tab === "backtest" && <Backtest />}
      {tab === "connect" && <Connect />}
    </div>
  );
}

/* ────── OVERVIEW ────── */
function Overview({ goto }: { goto: (t: Tab) => void }) {
  const { data: conn } = useGetBotConnection();
  const { data: positions } = useListBotPositions();
  const { data: signals } = useListBotSignals();
  const { data: events } = useListEconomicEvents();

  const openPnL = useMemo(() => (positions ?? []).reduce((s, p) => s + p.profit, 0), [positions]);
  const upcoming = useMemo(() => (events ?? []).filter((e) => new Date(e.time).getTime() > Date.now()).slice(0, 4), [events]);
  const pendingSignals = useMemo(() => (signals ?? []).filter((s) => s.status === "pending").slice(0, 5), [signals]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <StatCard label="Bridge" value={conn?.connected ? "Live" : "Offline"} sub={`${conn?.platform?.toUpperCase() ?? "MT5"} • ${conn?.bridge ?? "metaapi"}`} tone={conn?.connected ? "good" : "bad"} icon={Plug} />
        <StatCard label="Equity" value={conn ? `${conn.currency} ${conn.equity.toLocaleString()}` : "—"} sub={`Bal ${conn?.balance.toLocaleString() ?? "—"}`} icon={Activity} />
        <StatCard label="Open P&L" value={`${openPnL >= 0 ? "+" : ""}${openPnL.toFixed(2)}`} sub={`${positions?.length ?? 0} positions`} tone={openPnL >= 0 ? "good" : "bad"} icon={openPnL >= 0 ? ArrowUpRight : ArrowDownRight} />
        <StatCard label="Signals (24h)" value={String(signals?.filter((s) => Date.now() - new Date(s.createdAt).getTime() < 86400_000).length ?? 0)} sub={`${pendingSignals.length} pending review`} icon={Sparkles} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card className="border-border bg-card/50 shadow-none">
          <CardHeader className="py-3 px-4 border-b border-border/50 flex flex-row items-center justify-between">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
              <Bell size={14} className="text-primary" /> Latest Signals
            </CardTitle>
            <button onClick={() => goto("signals")} className="text-[10px] uppercase font-mono text-primary hover:underline">Open feed →</button>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-border/30">
            {!signals && [1, 2, 3].map((i) => <Skeleton key={i} className="h-14 m-3" />)}
            {signals && !signals.length && <div className="p-6 text-xs text-center text-muted-foreground font-mono uppercase">No signals yet — generate one in Signals tab</div>}
            {signals?.slice(0, 4).map((s) => <SignalRow key={s.id} signal={s} />)}
          </CardContent>
        </Card>

        <Card className="border-border bg-card/50 shadow-none">
          <CardHeader className="py-3 px-4 border-b border-border/50 flex flex-row items-center justify-between">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
              <Calendar size={14} className="text-primary" /> Upcoming Events
            </CardTitle>
            <button onClick={() => goto("calendar")} className="text-[10px] uppercase font-mono text-primary hover:underline">Full calendar →</button>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-border/30">
            {!events && [1, 2, 3].map((i) => <Skeleton key={i} className="h-12 m-3" />)}
            {upcoming.map((e) => <EventRow key={e.id} event={e} compact />)}
            {events && !upcoming.length && <div className="p-6 text-xs text-center text-muted-foreground font-mono uppercase">No upcoming events</div>}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-card/50 shadow-none">
        <CardHeader className="py-3 px-4 border-b border-border/50">
          <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Open Positions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!positions && <div className="p-3"><Skeleton className="h-20 w-full" /></div>}
          {positions && !positions.length && <div className="p-6 text-xs text-center text-muted-foreground font-mono uppercase">No open trades — dispatch a signal to open one</div>}
          {positions && !!positions.length && (
            <table className="w-full text-xs font-mono">
              <thead className="text-[10px] uppercase text-muted-foreground tracking-wider">
                <tr className="border-b border-border/30">
                  <th className="text-left p-3">Ticket</th>
                  <th className="text-left p-3">Symbol</th>
                  <th className="text-left p-3">Side</th>
                  <th className="text-right p-3">Vol</th>
                  <th className="text-right p-3">Open</th>
                  <th className="text-right p-3">Now</th>
                  <th className="text-right p-3">P&L</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((p) => (
                  <tr key={p.ticket} className="border-b border-border/20 hover:bg-secondary/20">
                    <td className="p-3 text-muted-foreground">#{p.ticket}</td>
                    <td className="p-3 font-bold">{p.symbol}</td>
                    <td className={`p-3 uppercase font-bold ${p.side === "buy" ? "text-[#00c853]" : "text-[#ff3b30]"}`}>{p.side}</td>
                    <td className="p-3 text-right tab-nums">{p.volume.toFixed(2)}</td>
                    <td className="p-3 text-right tab-nums">{fmtPrice(p.openPrice, p.symbol)}</td>
                    <td className="p-3 text-right tab-nums">{fmtPrice(p.currentPrice, p.symbol)}</td>
                    <td className={`p-3 text-right tab-nums font-bold ${p.profit >= 0 ? "text-[#00c853]" : "text-[#ff3b30]"}`}>{p.profit >= 0 ? "+" : ""}{p.profit.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, sub, tone, icon: Icon }: { label: string; value: string; sub: string; tone?: "good" | "bad"; icon: React.ComponentType<{ size?: number; className?: string }> }) {
  const colour = tone === "good" ? "text-[#00c853]" : tone === "bad" ? "text-[#ff3b30]" : "";
  return (
    <Card className="border-border bg-card/50 shadow-none">
      <CardContent className="p-3 md:p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">{label}</span>
          <Icon size={12} className="text-primary/60" />
        </div>
        <div className={`text-lg md:text-2xl font-mono font-medium tab-nums ${colour}`}>{value}</div>
        <div className="text-[10px] text-muted-foreground font-mono uppercase mt-1 truncate">{sub}</div>
      </CardContent>
    </Card>
  );
}

/* ────── SIGNALS ────── */
const PAIR_GROUPS: { label: string; type: AssetFilter; pairs: string[] }[] = [
  { label: "Forex Majors",  type: "forex",  pairs: ["EURUSD","GBPUSD","AUDUSD","NZDUSD","USDJPY","USDCHF","USDCAD"] },
  { label: "Forex Crosses", type: "forex",  pairs: ["EURGBP","EURJPY","GBPJPY","EURAUD","EURCHF","AUDJPY","CHFJPY","NZDJPY"] },
  { label: "Forex Exotics", type: "forex",  pairs: ["USDZAR","USDTRY","USDMXN","USDSGD","USDHKD","USDCNH","USDNOK","USDSEK"] },
  { label: "Precious Metals", type: "metals", pairs: ["XAUUSD","XAGUSD","XPTUSD","XPDUSD"] },
  { label: "Crypto", type: "crypto", pairs: ["BTCUSD","ETHUSD","BNBUSD","SOLUSD","XRPUSD","ADAUSD","AVAXUSD","DOTUSD","LINKUSD","LTCUSD","XLMUSD","DOGEUSD"] },
];

function PairSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-secondary/40 border border-border/40 rounded-sm px-2 py-2 text-xs font-mono"
    >
      {PAIR_GROUPS.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.pairs.map((p) => <option key={p} value={p}>{p}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

function Signals() {
  const { data: signals, refetch } = useListBotSignals();
  const generate = useGenerateBotSignal();
  const dispatch = useDispatchBotSignal();
  const { toast } = useToast();
  const [symbol, setSymbol] = useState("EURUSD");
  const [timeframe, setTimeframe] = useState<"intraday" | "swing" | "position">("swing");

  const onGenerate = async () => {
    try {
      await generate.mutateAsync({ data: { symbol, timeframe } });
      await refetch();
      toast({ title: "Signal generated", description: `${symbol} ${timeframe} analysis complete` });
    } catch {
      toast({ title: "Generation failed", description: "Check the server logs", variant: "destructive" });
    }
  };
  const onDispatch = async (signalId: string) => {
    try {
      const r = await dispatch.mutateAsync({ data: { signalId } });
      await refetch();
      toast({ title: r.ok ? "Order sent" : "Bridge offline", description: r.message, variant: r.ok ? "default" : "destructive" });
    } catch {
      toast({ title: "Dispatch failed", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-border bg-card/50 shadow-none">
        <CardHeader className="py-3 px-4 border-b border-border/50">
          <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
            <Sparkles size={14} className="text-primary" /> Generate AI Signal
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
            <Field label="Symbol">
              <PairSelect value={symbol} onChange={setSymbol} />
            </Field>
            <Field label="Timeframe">
              <div className="flex gap-1 bg-secondary/40 p-1 rounded-sm">
                {(["intraday", "swing", "position"] as const).map((t) => (
                  <button key={t} onClick={() => setTimeframe(t)} className={`flex-1 text-[10px] uppercase font-mono py-1.5 rounded-sm ${timeframe === t ? "bg-background text-foreground" : "text-muted-foreground"}`}>{t}</button>
                ))}
              </div>
            </Field>
            <button
              onClick={onGenerate}
              disabled={generate.isPending}
              className="bg-primary text-primary-foreground px-4 py-2 text-xs uppercase font-mono font-bold tracking-wider rounded-sm hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2 justify-center"
            >
              <Sparkles size={12} />
              {generate.isPending ? "Analysing…" : "Run AI"}
            </button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card/50 shadow-none">
        <CardHeader className="py-3 px-4 border-b border-border/50">
          <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Signal Feed</CardTitle>
        </CardHeader>
        <CardContent className="p-0 divide-y divide-border/30">
          {!signals && [1, 2, 3].map((i) => <Skeleton key={i} className="h-24 m-3" />)}
          {signals && !signals.length && <div className="p-6 text-xs text-center text-muted-foreground font-mono uppercase">No signals yet — run the AI above</div>}
          {signals?.map((s) => <SignalRow key={s.id} signal={s} onDispatch={onDispatch} expanded />)}
        </CardContent>
      </Card>
    </div>
  );
}

function SignalRow({ signal, onDispatch, expanded }: { signal: BotSignal; onDispatch?: (id: string) => void; expanded?: boolean }) {
  const isBuy = signal.action === "buy";
  const isSell = signal.action === "sell";
  const colour = isBuy ? "text-[#00c853]" : isSell ? "text-[#ff3b30]" : "text-muted-foreground";
  const Icon = isBuy ? TrendingUp : isSell ? TrendingDown : Minus;
  return (
    <div className="p-3 md:p-4 hover:bg-secondary/20">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon size={16} className={colour} />
          <span className="font-mono font-bold text-sm">{signal.symbol}</span>
          <span className={`text-[10px] uppercase font-bold tracking-wider ${colour}`}>{signal.action}</span>
          <Badge variant="outline" className="text-[9px] uppercase border-border/50 font-mono">{signal.timeframe}</Badge>
          <Badge variant="outline" className="text-[9px] uppercase border-primary/40 text-primary font-mono">{signal.confidence}% conf</Badge>
          {signal.status === "sent" && <Badge variant="outline" className="text-[9px] uppercase border-[#00c853]/50 text-[#00c853] font-mono">Sent</Badge>}
        </div>
        <span className="text-[10px] font-mono text-muted-foreground shrink-0">{new Date(signal.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}</span>
      </div>
      <div className="grid grid-cols-3 md:grid-cols-5 gap-2 text-[11px] font-mono mb-2">
        <Mini label="Entry" value={fmtPrice(signal.entry, signal.symbol)} />
        <Mini label="Stop" value={fmtPrice(signal.stopLoss, signal.symbol)} tone="bad" />
        <Mini label="Target" value={fmtPrice(signal.takeProfit, signal.symbol)} tone="good" />
        <Mini label="Tech" value={`${signal.techScore >= 0 ? "+" : ""}${signal.techScore}`} tone={signal.techScore >= 0 ? "good" : "bad"} />
        <Mini label="Macro" value={`${signal.macroScore >= 0 ? "+" : ""}${signal.macroScore}`} tone={signal.macroScore >= 0 ? "good" : "bad"} />
      </div>
      {expanded && (
        <>
          <p className="text-xs text-foreground/85 leading-relaxed">{signal.reasoning}</p>
          {!!signal.events.length && (
            <div className="flex flex-wrap gap-1 mt-2">
              {signal.events.map((e) => (
                <Badge key={e.id} variant="outline" className="text-[9px] uppercase font-mono border-border/50">
                  <span className={`mr-1 ${e.impact === "high" ? "text-[#ff3b30]" : e.impact === "medium" ? "text-yellow-400" : "text-muted-foreground"}`}>●</span>
                  {e.title}
                </Badge>
              ))}
            </div>
          )}
          {onDispatch && signal.status !== "sent" && signal.action !== "hold" && (
            <button
              onClick={() => onDispatch(signal.id)}
              className="mt-3 flex items-center gap-1.5 text-[10px] uppercase font-mono font-bold tracking-wider px-3 py-1.5 rounded-sm border border-primary/40 text-primary hover:bg-primary/10"
            >
              <Send size={10} /> Send to MT bridge
            </button>
          )}
        </>
      )}
    </div>
  );
}

function Mini({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  const c = tone === "good" ? "text-[#00c853]" : tone === "bad" ? "text-[#ff3b30]" : "";
  return (
    <div>
      <div className="text-[9px] uppercase text-muted-foreground tracking-wider">{label}</div>
      <div className={`tab-nums ${c}`}>{value}</div>
    </div>
  );
}

/* ────── CALENDAR ────── */
function CalendarView() {
  const { data: events } = useListEconomicEvents();
  const grouped = useMemo(() => {
    const out = new Map<string, EconomicEvent[]>();
    (events ?? []).forEach((e) => {
      const day = new Date(e.time).toISOString().slice(0, 10);
      const arr = out.get(day) ?? [];
      arr.push(e);
      out.set(day, arr);
    });
    return Array.from(out.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [events]);

  return (
    <div className="space-y-4">
      {!events && <Skeleton className="h-64 w-full" />}
      {grouped.map(([day, items]) => {
        const date = new Date(day);
        const isPast = date.getTime() < Date.now() - 86400_000;
        const isToday = day === new Date().toISOString().slice(0, 10);
        return (
          <Card key={day} className={`border-border bg-card/50 shadow-none ${isPast ? "opacity-60" : ""}`}>
            <CardHeader className="py-2 px-4 border-b border-border/50 flex flex-row items-center justify-between">
              <CardTitle className="text-xs uppercase tracking-widest font-semibold flex items-center gap-2">
                <span className="text-primary">{date.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" })}</span>
                {isToday && <Badge variant="outline" className="text-[9px] uppercase border-primary text-primary font-mono">Today</Badge>}
              </CardTitle>
              <span className="text-[10px] text-muted-foreground font-mono uppercase">{items.length} events</span>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-border/30">
              {items.map((e) => <EventRow key={e.id} event={e} />)}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function EventRow({ event, compact }: { event: EconomicEvent; compact?: boolean }) {
  const impactColour = event.impact === "high" ? "text-[#ff3b30] border-[#ff3b30]/40" : event.impact === "medium" ? "text-yellow-400 border-yellow-400/40" : "text-muted-foreground border-border/40";
  return (
    <div className="p-3 hover:bg-secondary/20 flex items-start gap-3">
      <div className="text-[10px] font-mono text-muted-foreground tab-nums w-12 shrink-0">{new Date(event.time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[10px] font-mono font-bold">{event.country}</span>
          <Badge variant="outline" className="text-[9px] uppercase font-mono border-border/40">{event.currency}</Badge>
          <Badge variant="outline" className={`text-[9px] uppercase font-mono ${impactColour}`}>● {event.impact}</Badge>
        </div>
        <div className="text-xs font-medium truncate">{event.title}</div>
        {!compact && (event.forecast || event.previous) && (
          <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
            Fcst <span className="text-foreground">{event.forecast ?? "—"}</span> • Prev <span className="text-foreground">{event.previous ?? "—"}</span>
          </div>
        )}
      </div>
      {!compact && !!(event.affects ?? []).length && (
        <div className="hidden md:flex flex-wrap gap-1 max-w-[200px] justify-end">
          {(event.affects ?? []).slice(0, 3).map((a) => (
            <Badge key={a} variant="outline" className="text-[9px] uppercase font-mono border-border/40 text-muted-foreground">{a}</Badge>
          ))}
        </div>
      )}
    </div>
  );
}

/* ────── BACKTEST ────── */
function Backtest() {
  const [symbol, setSymbol] = useState("EURUSD");
  const [days, setDays] = useState(180);
  const run = useRunBacktest();
  const result = run.data;

  const onRun = () => run.mutate({ data: { symbol, days } });

  return (
    <div className="space-y-4">
      <Card className="border-border bg-card/50 shadow-none">
        <CardHeader className="py-3 px-4 border-b border-border/50">
          <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
            <FlaskConical size={14} className="text-primary" /> Event-Driven Backtest
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
          <Field label="Symbol">
            <PairSelect value={symbol} onChange={setSymbol} />
          </Field>
          <Field label={`Window (${days} days)`}>
            <input type="range" min={30} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full" />
          </Field>
          <button onClick={onRun} disabled={run.isPending} className="bg-primary text-primary-foreground px-4 py-2 text-xs uppercase font-mono font-bold tracking-wider rounded-sm hover:bg-primary/90 disabled:opacity-50">
            {run.isPending ? "Running…" : "Run Backtest"}
          </button>
        </CardContent>
      </Card>

      {result && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            <StatCard label="Trades" value={String(result.trades)} sub={`${result.days}-day window`} icon={Activity} />
            <StatCard label="Win Rate" value={`${result.winRate}%`} sub={`${result.symbol}`} tone={result.winRate >= 50 ? "good" : "bad"} icon={CheckCircle2} />
            <StatCard label="Total Return" value={`${result.totalReturnPct >= 0 ? "+" : ""}${result.totalReturnPct}%`} sub="Compounded" tone={result.totalReturnPct >= 0 ? "good" : "bad"} icon={result.totalReturnPct >= 0 ? ArrowUpRight : ArrowDownRight} />
            <StatCard label="Max Drawdown" value={`-${result.maxDrawdownPct}%`} sub="Peak-to-trough" tone="bad" icon={AlertTriangle} />
          </div>

          <Card className="border-border bg-card/50 shadow-none">
            <CardHeader className="py-3 px-4 border-b border-border/50">
              <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Equity Curve</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.equityCurve}>
                    <defs>
                      <linearGradient id="bteq" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00c853" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#00c853" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" hide />
                    <YAxis orientation="right" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" }} axisLine={false} tickLine={false} width={60} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", fontFamily: "monospace", fontSize: 12 }} />
                    <Area type="monotone" dataKey="equity" stroke="#00c853" fill="url(#bteq)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card/50 shadow-none">
            <CardHeader className="py-3 px-4 border-b border-border/50">
              <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Trade Log</CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-80 overflow-y-auto">
              <table className="w-full text-xs font-mono">
                <thead className="text-[10px] uppercase text-muted-foreground tracking-wider sticky top-0 bg-card">
                  <tr className="border-b border-border/30">
                    <th className="text-left p-3">Date</th>
                    <th className="text-left p-3">Side</th>
                    <th className="text-right p-3">Entry</th>
                    <th className="text-right p-3">Exit</th>
                    <th className="text-right p-3">PnL</th>
                    <th className="text-left p-3">Trigger</th>
                  </tr>
                </thead>
                <tbody>
                  {result.tradeLog.map((t, i) => (
                    <tr key={i} className="border-b border-border/20">
                      <td className="p-3 text-muted-foreground">{t.date}</td>
                      <td className={`p-3 uppercase font-bold ${t.side === "buy" ? "text-[#00c853]" : "text-[#ff3b30]"}`}>{t.side}</td>
                      <td className="p-3 text-right tab-nums">{fmtPrice(t.entry, result.symbol)}</td>
                      <td className="p-3 text-right tab-nums">{fmtPrice(t.exit, result.symbol)}</td>
                      <td className={`p-3 text-right tab-nums font-bold ${t.pnlPct >= 0 ? "text-[#00c853]" : "text-[#ff3b30]"}`}>{t.pnlPct >= 0 ? "+" : ""}{t.pnlPct.toFixed(2)}%</td>
                      <td className="p-3 text-muted-foreground truncate max-w-[200px]">{t.eventTitle}</td>
                    </tr>
                  ))}
                  {!result.tradeLog.length && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground uppercase">No trades fired in this window</td></tr>}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

/* ────── CONNECT / SETTINGS ────── */
function Connect() {
  const { data: conn, refetch: refetchConn } = useGetBotConnection();
  const { data: strat, refetch: refetchStrat } = useGetBotStrategy();
  const updateConn = useUpdateBotConnection();
  const updateStrat = useUpdateBotStrategy();
  const { toast } = useToast();

  const [form, setForm] = useState<{
    platform: typeof BotConnectionInputPlatform[keyof typeof BotConnectionInputPlatform];
    bridge: typeof BotConnectionInputBridge[keyof typeof BotConnectionInputBridge];
    accountLogin: string; serverName: string; region: string; connected: boolean;
  }>({ platform: BotConnectionInputPlatform.mt5, bridge: BotConnectionInputBridge.metaapi, accountLogin: "", serverName: "", region: "", connected: false });
  const [strForm, setStrForm] = useState({ riskPerTradePct: 1, fastMa: 10, slowMa: 30, rsiPeriod: 14, rsiOverbought: 70, rsiOversold: 30, useFundamentals: true });

  useEffect(() => {
    if (conn) setForm({ platform: conn.platform, bridge: conn.bridge, accountLogin: conn.accountLogin ?? "", serverName: conn.serverName ?? "", region: conn.region ?? "", connected: conn.connected });
  }, [conn]);
  useEffect(() => {
    if (strat) setStrForm({ riskPerTradePct: strat.riskPerTradePct, fastMa: strat.fastMa, slowMa: strat.slowMa, rsiPeriod: strat.rsiPeriod, rsiOverbought: strat.rsiOverbought, rsiOversold: strat.rsiOversold, useFundamentals: strat.useFundamentals });
  }, [strat]);

  const saveConn = async () => {
    await updateConn.mutateAsync({ data: form });
    await refetchConn();
    toast({ title: "Connection saved" });
  };
  const saveStrat = async () => {
    await updateStrat.mutateAsync({ data: strForm });
    await refetchStrat();
    toast({ title: "Strategy saved" });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      <Card className="border-border bg-card/50 shadow-none">
        <CardHeader className="py-3 px-4 border-b border-border/50">
          <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
            <Plug size={14} className="text-primary" /> MT4 / MT5 Bridge
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <Field label="Platform">
            <div className="flex gap-1 bg-secondary/40 p-1 rounded-sm">
              {(["mt4", "mt5"] as const).map((p) => (
                <button key={p} onClick={() => setForm({ ...form, platform: p })} className={`flex-1 text-[10px] uppercase font-mono py-2 rounded-sm ${form.platform === p ? "bg-background" : "text-muted-foreground"}`}>{p.toUpperCase()}</button>
              ))}
            </div>
          </Field>
          <Field label="Bridge">
            <div className="flex gap-1 bg-secondary/40 p-1 rounded-sm">
              {(["metaapi", "zmq", "none"] as const).map((b) => (
                <button key={b} onClick={() => setForm({ ...form, bridge: b })} className={`flex-1 text-[10px] uppercase font-mono py-2 rounded-sm ${form.bridge === b ? "bg-background" : "text-muted-foreground"}`}>{b}</button>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Account login">
              <input value={form.accountLogin} onChange={(e) => setForm({ ...form, accountLogin: e.target.value })} placeholder="e.g. 51234567" className="w-full bg-secondary/40 border border-border/40 rounded-sm px-2 py-2 text-xs font-mono" />
            </Field>
            <Field label="Broker server">
              <input value={form.serverName} onChange={(e) => setForm({ ...form, serverName: e.target.value })} placeholder="e.g. ICMarkets-Live22" className="w-full bg-secondary/40 border border-border/40 rounded-sm px-2 py-2 text-xs font-mono" />
            </Field>
          </div>
          <Field label="Region">
            <input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="e.g. london, new-york-bsl" className="w-full bg-secondary/40 border border-border/40 rounded-sm px-2 py-2 text-xs font-mono" />
          </Field>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={form.connected} onChange={(e) => setForm({ ...form, connected: e.target.checked })} className="accent-primary" />
            <span className="font-mono uppercase tracking-wider">Bridge enabled (live dispatch)</span>
          </label>
          <button onClick={saveConn} disabled={updateConn.isPending} className="w-full bg-primary text-primary-foreground py-2 text-xs uppercase font-mono font-bold tracking-wider rounded-sm hover:bg-primary/90 disabled:opacity-50">
            {updateConn.isPending ? "Saving…" : "Save Connection"}
          </button>
          <p className="text-[10px] text-muted-foreground font-mono leading-relaxed">
            Heads up — MetaTrader runs on Windows. To send orders from this dashboard you need a bridge service (MetaApi cloud, or your own ZMQ EA). Without it, signals are still generated and you can copy them into MT manually.
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card/50 shadow-none">
        <CardHeader className="py-3 px-4 border-b border-border/50">
          <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
            <Cog size={14} className="text-primary" /> Strategy Parameters
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <NumField label="Risk per trade %" value={strForm.riskPerTradePct} step={0.25} onChange={(v) => setStrForm({ ...strForm, riskPerTradePct: v })} />
          <div className="grid grid-cols-2 gap-3">
            <NumField label="Fast MA" value={strForm.fastMa} onChange={(v) => setStrForm({ ...strForm, fastMa: v })} />
            <NumField label="Slow MA" value={strForm.slowMa} onChange={(v) => setStrForm({ ...strForm, slowMa: v })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <NumField label="RSI period" value={strForm.rsiPeriod} onChange={(v) => setStrForm({ ...strForm, rsiPeriod: v })} />
            <NumField label="Overbought" value={strForm.rsiOverbought} onChange={(v) => setStrForm({ ...strForm, rsiOverbought: v })} />
            <NumField label="Oversold" value={strForm.rsiOversold} onChange={(v) => setStrForm({ ...strForm, rsiOversold: v })} />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={strForm.useFundamentals} onChange={(e) => setStrForm({ ...strForm, useFundamentals: e.target.checked })} className="accent-primary" />
            <span className="font-mono uppercase tracking-wider">Use AI fundamentals (economic calendar)</span>
          </label>
          <button onClick={saveStrat} disabled={updateStrat.isPending} className="w-full bg-primary text-primary-foreground py-2 text-xs uppercase font-mono font-bold tracking-wider rounded-sm hover:bg-primary/90 disabled:opacity-50">
            {updateStrat.isPending ? "Saving…" : "Save Strategy"}
          </button>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono mb-1">{label}</div>
      {children}
    </div>
  );
}
function NumField({ label, value, step = 1, onChange }: { label: string; value: number; step?: number; onChange: (v: number) => void }) {
  return (
    <Field label={label}>
      <input type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full bg-secondary/40 border border-border/40 rounded-sm px-2 py-2 text-xs font-mono tab-nums" />
    </Field>
  );
}
