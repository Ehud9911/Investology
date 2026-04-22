import { useMemo, useState } from "react";
import { useListResearchCatalog, useGetResearch, GetResearchRange } from "@workspace/api-client-react";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Search, TrendingUp, TrendingDown, Minus, Activity, Info } from "lucide-react";

const ASSET_LABELS: Record<string, string> = {
  stock: "JSE Stock",
  etf: "ETF",
  unit_trust: "Unit Trust",
  retirement: "Retirement",
  forex: "Forex",
  gold: "Gold",
  crypto: "Crypto",
};

export default function Research() {
  const [filter, setFilter] = useState("");
  const [assetFilter, setAssetFilter] = useState<string>("all");
  const [symbol, setSymbol] = useState<string>("NPN");
  const [range, setRange] = useState<GetResearchRange>("90d");

  const { data: catalog, isLoading: isLoadingCatalog } = useListResearchCatalog();
  const { data: research, isLoading: isLoadingResearch } = useGetResearch({ symbol, range });

  const filtered = useMemo(() => {
    if (!catalog) return [];
    return catalog.filter((c) => {
      if (assetFilter !== "all" && c.assetType !== assetFilter) return false;
      if (!filter) return true;
      const q = filter.toLowerCase();
      return c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
    });
  }, [catalog, filter, assetFilter]);

  const assetTypes = useMemo(() => {
    const set = new Set<string>();
    catalog?.forEach((c) => set.add(c.assetType));
    return Array.from(set);
  }, [catalog]);

  const positive = research ? research.changePct24h >= 0 : true;
  const rangePositive = research ? research.rangeReturnPct >= 0 : true;
  const SentimentIcon = research?.sentiment === "bullish" ? TrendingUp : research?.sentiment === "bearish" ? TrendingDown : Minus;
  const sentimentColor = research?.sentiment === "bullish" ? "#00c853" : research?.sentiment === "bearish" ? "#ff3b30" : "var(--muted-foreground)";

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight uppercase">Research</h1>
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-mono mt-1">
          Pick a JSE ticker, ETF or fund — see the chart, the peers, and the things to think about
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4 lg:gap-6">
        {/* Catalog Picker */}
        <Card className="border-border bg-card/50 shadow-none lg:max-h-[calc(100vh-220px)] flex flex-col">
          <CardHeader className="py-3 px-4 border-b border-border/50 space-y-3">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
              <Search size={14} className="text-primary" /> Instruments
            </CardTitle>
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-2.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search ticker..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full bg-secondary/40 border border-border/40 rounded-sm pl-7 pr-2 py-1.5 text-xs font-mono focus:outline-none focus:border-primary"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setAssetFilter("all")}
                className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-sm border transition-colors ${assetFilter === "all" ? "bg-primary/15 text-primary border-primary/40" : "border-border/40 text-muted-foreground hover:text-foreground"}`}
              >
                All
              </button>
              {assetTypes.map((t) => (
                <button
                  key={t}
                  onClick={() => setAssetFilter(t)}
                  className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-sm border transition-colors ${assetFilter === t ? "bg-primary/15 text-primary border-primary/40" : "border-border/40 text-muted-foreground hover:text-foreground"}`}
                >
                  {ASSET_LABELS[t] || t}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-y-auto flex-1">
            {isLoadingCatalog ? (
              <div className="p-3 space-y-2">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
            ) : (
              <ul className="divide-y divide-border/30">
                {filtered.map((item) => {
                  const active = item.symbol === symbol;
                  return (
                    <li key={item.symbol}>
                      <button
                        onClick={() => setSymbol(item.symbol)}
                        className={`w-full text-left px-4 py-2.5 flex items-center justify-between transition-colors ${active ? "bg-primary/10 border-l-2 border-primary" : "border-l-2 border-transparent hover:bg-secondary/20"}`}
                      >
                        <div className="flex flex-col min-w-0">
                          <span className={`font-mono font-bold text-sm ${active ? "text-primary" : ""}`}>{item.symbol}</span>
                          <span className="text-[10px] text-muted-foreground uppercase truncate">{item.name}</span>
                        </div>
                        <Badge variant="outline" className="text-[9px] uppercase border-border/50 font-mono shrink-0 ml-2">
                          {ASSET_LABELS[item.assetType] || item.assetType}
                        </Badge>
                      </button>
                    </li>
                  );
                })}
                {!filtered.length && <li className="p-6 text-xs text-center text-muted-foreground font-mono uppercase">No matches</li>}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Detail Panel */}
        <div className="space-y-4 md:space-y-6 min-w-0">
          {isLoadingResearch || !research ? (
            <Card className="border-border bg-card/50 shadow-none">
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-[200px] w-full" />
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Header */}
              <Card className="border-border bg-card/50 shadow-none">
                <CardContent className="p-4 md:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h2 className="text-2xl md:text-3xl font-mono font-bold tracking-tight">{research.symbol}</h2>
                      <Badge variant="outline" className="text-[10px] uppercase border-border font-mono">{ASSET_LABELS[research.assetType] || research.assetType}</Badge>
                      <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider" style={{ color: sentimentColor }}>
                        <SentimentIcon size={12} /> {research.sentiment}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">{research.name}</p>
                  </div>
                  <div className="flex flex-col md:items-end">
                    <span className="text-3xl md:text-4xl font-mono font-medium tab-nums tracking-tight">{formatCurrency(research.price)}</span>
                    <span className={`text-sm font-mono ${positive ? "text-[#00c853]" : "text-[#ff3b30]"}`}>
                      {positive ? "▲" : "▼"} {formatCurrency(Math.abs(research.change24h))} ({formatPercent(Math.abs(research.changePct24h))}) 24h
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Chart */}
              <Card className="border-border bg-card/50 shadow-none">
                <CardHeader className="flex flex-row items-center justify-between py-3 px-4 border-b border-border/50">
                  <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
                    <Activity size={14} className="text-primary" /> Price History
                  </CardTitle>
                  <div className="flex gap-1 bg-secondary/50 p-1 rounded-md">
                    {(["30d", "90d", "1y"] as GetResearchRange[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => setRange(r)}
                        className={`px-3 py-1 text-xs font-mono font-medium rounded-sm transition-colors ${range === r ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                      >
                        {r.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="h-[260px] md:h-[320px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={research.history} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorR" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={rangePositive ? "#00c853" : "#ff3b30"} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={rangePositive ? "#00c853" : "#ff3b30"} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="date" hide />
                        <YAxis
                          domain={["auto", "auto"]}
                          orientation="right"
                          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}
                          tickFormatter={(val) => `R${Number(val).toLocaleString("en-ZA")}`}
                          axisLine={false}
                          tickLine={false}
                          width={80}
                        />
                        <Tooltip
                          formatter={(value: number) => [formatCurrency(value), "Price"]}
                          labelFormatter={(label) => new Date(label).toLocaleDateString("en-ZA")}
                          contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "4px", fontFamily: "monospace", fontSize: "12px" }}
                        />
                        <Area type="monotone" dataKey="price" stroke={rangePositive ? "#00c853" : "#ff3b30"} strokeWidth={2} fillOpacity={1} fill="url(#colorR)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Stats Grid */}
              <Card className="border-border bg-card/50 shadow-none">
                <CardHeader className="py-3 px-4 border-b border-border/50">
                  <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Key Stats</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y divide-border/30">
                    {research.stats.map((s) => (
                      <div key={s.label} className="p-3 md:p-4">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">{s.label}</div>
                        <div className="text-sm md:text-base font-mono font-medium tab-nums mt-0.5 truncate">{s.value}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Peers + Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <Card className="border-border bg-card/50 shadow-none">
                  <CardHeader className="py-3 px-4 border-b border-border/50">
                    <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Peers in {ASSET_LABELS[research.assetType] || research.assetType}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    {research.peers.length ? (
                      <div className="divide-y divide-border/30">
                        {research.peers.map((p) => {
                          const pos = p.changePct24h >= 0;
                          return (
                            <button
                              key={p.symbol}
                              onClick={() => setSymbol(p.symbol)}
                              className="w-full flex items-center justify-between p-3 hover:bg-secondary/20 transition-colors text-left"
                            >
                              <div className="flex flex-col min-w-0">
                                <span className="font-mono font-bold text-sm">{p.symbol}</span>
                                <span className="text-[10px] text-muted-foreground uppercase truncate max-w-[180px]">{p.name}</span>
                              </div>
                              <div className="text-right font-mono">
                                <div className="text-sm tab-nums">{formatCurrency(p.price)}</div>
                                <div className={`text-[11px] ${pos ? "text-[#00c853]" : "text-[#ff3b30]"}`}>
                                  {pos ? "+" : ""}{formatPercent(p.changePct24h)}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-6 text-center text-xs text-muted-foreground font-mono uppercase">No peers tracked</div>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-border bg-card/50 shadow-none">
                  <CardHeader className="py-3 px-4 border-b border-border/50">
                    <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
                      <Info size={14} className="text-primary" /> Things To Consider
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <ul className="space-y-3">
                      {research.notes.map((n, i) => (
                        <li key={i} className="flex gap-2 text-xs leading-relaxed text-foreground/90">
                          <span className="text-primary font-mono shrink-0">{String(i + 1).padStart(2, "0")}</span>
                          <span>{n}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
