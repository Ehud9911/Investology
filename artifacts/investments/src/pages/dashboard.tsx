import { useState } from "react";
import { useGetPortfolioSummary, useGetAllocation, useGetPerformance, useGetTopMovers, useListGoals, useListInsights, GetPerformanceRange } from "@workspace/api-client-react";
import { formatCurrency, formatPercent, formatCompactZar } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown, Target, Lightbulb, Activity, BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const [range, setRange] = useState<GetPerformanceRange>("30d");

  const { data: summary, isLoading: isLoadingSummary } = useGetPortfolioSummary();
  const { data: allocation, isLoading: isLoadingAlloc } = useGetAllocation();
  const { data: performance, isLoading: isLoadingPerf } = useGetPerformance({ range });
  const { data: movers, isLoading: isLoadingMovers } = useGetTopMovers();
  const { data: goals, isLoading: isLoadingGoals } = useListGoals();
  const { data: insights, isLoading: isLoadingInsights } = useListInsights();

  const PIE_COLORS = ['#00d2ff', '#3a86ff', '#00c853', '#ff9f00', '#9d4edd'];

  const dayChangePositive = summary ? summary.dayChange >= 0 : true;
  const totalPLPositive = summary ? summary.totalProfitLoss >= 0 : true;

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Hero Band */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-1">Total Portfolio Value</h2>
          {isLoadingSummary ? (
            <Skeleton className="h-12 w-48" />
          ) : (
            <div className="flex items-baseline gap-4">
              <h1 className="text-4xl md:text-5xl font-mono font-medium tab-nums tracking-tight">
                {formatCurrency(summary?.totalValue || 0)}
              </h1>
              <div className="flex gap-2 pb-1">
                <Badge variant="outline" className={`font-mono text-xs rounded-sm border-0 ${dayChangePositive ? 'bg-[#00c853]/10 text-[#00c853]' : 'bg-[#ff3b30]/10 text-[#ff3b30]'}`}>
                  {dayChangePositive ? '▲' : '▼'} {formatCurrency(Math.abs(summary?.dayChange || 0))} ({formatPercent(Math.abs(summary?.dayChangePct || 0))}) Today
                </Badge>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Chart */}
      <Card className="border-border bg-card/50 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between py-3 px-4 md:px-6 border-b border-border/50">
          <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
            <Activity size={14} className="text-primary" />
            Performance
          </CardTitle>
          <div className="flex gap-1 bg-secondary/50 p-1 rounded-md">
            {(["7d", "30d", "90d", "1y"] as GetPerformanceRange[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 text-xs font-mono font-medium rounded-sm transition-colors ${range === r ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoadingPerf ? (
            <div className="h-[300px] flex items-center justify-center p-6"><Skeleton className="h-full w-full" /></div>
          ) : (
            <div className="h-[250px] md:h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={performance || []} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" hide />
                  <YAxis domain={['auto', 'auto']} orientation="right" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))', fontFamily: 'monospace' }} tickFormatter={(val) => `R${Number(val).toLocaleString('en-ZA')}`} axisLine={false} tickLine={false} width={80} />
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value), "Value"]}
                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '4px', fontFamily: 'monospace', fontSize: '12px' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3-Column Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {/* Allocation */}
        <Card className="border-border bg-card/50 shadow-none">
          <CardHeader className="py-3 px-4 border-b border-border/50">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
              <BarChart3 size={14} className="text-primary" />
              Allocation
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 flex flex-col justify-center">
            {isLoadingAlloc ? (
              <div className="flex justify-center py-8"><Skeleton className="h-[160px] w-[160px] rounded-full" /></div>
            ) : (
              <>
                <div className="h-[180px] w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={allocation || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={85}
                        paddingAngle={2}
                        dataKey="value"
                        nameKey="assetType"
                        stroke="none"
                      >
                        {allocation?.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', fontFamily: 'monospace', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center Total */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</span>
                    <span className="text-sm font-mono font-medium tab-nums">{summary?.totalValue ? formatCompactZar(summary.totalValue) : '-'}</span>
                  </div>
                </div>
                <div className="w-full mt-2 space-y-1">
                  {allocation?.map((slice, i) => (
                    <div key={slice.assetType} className="flex items-center justify-between text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="uppercase text-muted-foreground">{slice.assetType}</span>
                      </div>
                      <div className="flex gap-3">
                        <span>{formatCurrency(slice.value)}</span>
                        <span className="text-muted-foreground w-10 text-right">{formatPercent(slice.pct)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Top Gainers */}
        <Card className="border-border bg-card/50 shadow-none">
          <CardHeader className="py-3 px-4 border-b border-border/50 flex flex-row items-center justify-between">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
              <TrendingUp size={14} className="text-[#00c853]" />
              Top Gainers
            </CardTitle>
            <Link href="/holdings" className="text-[10px] uppercase text-primary hover:underline">View All</Link>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingMovers ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : movers?.gainers.length ? (
              <div className="divide-y divide-border/50">
                {movers.gainers.slice(0, 4).map(h => (
                  <div key={h.id} className="flex items-center justify-between p-3 hover:bg-secondary/20 transition-colors">
                    <div className="flex flex-col">
                      <span className="font-mono font-bold text-sm">{h.symbol}</span>
                      <span className="text-[10px] text-muted-foreground uppercase truncate max-w-[100px]">{h.name}</span>
                    </div>
                    <div className="w-16 h-8 hidden sm:block">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={[{v: h.currentPrice * 0.9}, {v: h.currentPrice * 0.95}, {v: h.currentPrice}]}>
                          <YAxis domain={['dataMin', 'dataMax']} hide />
                          <Line type="monotone" dataKey="v" stroke="#00c853" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="text-right flex flex-col font-mono">
                      <span className="text-sm">{formatCurrency(h.currentPrice)}</span>
                      <span className="text-[11px] text-[#00c853]">+{formatPercent(h.profitLossPct)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-muted-foreground font-mono">No gainers</div>
            )}
          </CardContent>
        </Card>

        {/* Top Losers */}
        <Card className="border-border bg-card/50 shadow-none">
          <CardHeader className="py-3 px-4 border-b border-border/50 flex flex-row items-center justify-between">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
              <TrendingDown size={14} className="text-[#ff3b30]" />
              Top Losers
            </CardTitle>
            <Link href="/holdings" className="text-[10px] uppercase text-primary hover:underline">View All</Link>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingMovers ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : movers?.losers.length ? (
              <div className="divide-y divide-border/50">
                {movers.losers.slice(0, 4).map(h => (
                  <div key={h.id} className="flex items-center justify-between p-3 hover:bg-secondary/20 transition-colors">
                    <div className="flex flex-col">
                      <span className="font-mono font-bold text-sm">{h.symbol}</span>
                      <span className="text-[10px] text-muted-foreground uppercase truncate max-w-[100px]">{h.name}</span>
                    </div>
                    <div className="w-16 h-8 hidden sm:block">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={[{v: h.currentPrice * 1.1}, {v: h.currentPrice * 1.05}, {v: h.currentPrice}]}>
                          <YAxis domain={['dataMin', 'dataMax']} hide />
                          <Line type="monotone" dataKey="v" stroke="#ff3b30" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="text-right flex flex-col font-mono">
                      <span className="text-sm">{formatCurrency(h.currentPrice)}</span>
                      <span className="text-[11px] text-[#ff3b30]">-{formatPercent(Math.abs(h.profitLossPct))}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-muted-foreground font-mono">No losers</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Strips: Insights & Goals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <Card className="border-border bg-card/50 shadow-none">
          <CardHeader className="py-3 px-4 border-b border-border/50 flex flex-row items-center justify-between">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
              <Lightbulb size={14} className="text-primary" />
              Market Notes
            </CardTitle>
            <Link href="/insights" className="text-[10px] uppercase text-primary hover:underline">Read All</Link>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingInsights ? (
              <div className="p-4 space-y-4">
                {[1, 2].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {insights?.slice(0, 3).map(insight => (
                  <div key={insight.id} className="p-4 hover:bg-secondary/10 transition-colors">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge variant="outline" className="text-[9px] uppercase border-border font-mono">{insight.assetType}</Badge>
                      <span className={`text-[9px] uppercase font-bold tracking-wider ${
                        insight.sentiment === 'bullish' ? 'text-[#00c853]' :
                        insight.sentiment === 'bearish' ? 'text-[#ff3b30]' : 'text-muted-foreground'
                      }`}>{insight.sentiment}</span>
                    </div>
                    <h4 className="text-sm font-medium leading-snug mb-1">{insight.title}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-1">{insight.body}</p>
                  </div>
                ))}
                {!insights?.length && <div className="p-6 text-center text-sm text-muted-foreground font-mono">No active notes</div>}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card/50 shadow-none">
          <CardHeader className="py-3 px-4 border-b border-border/50 flex flex-row items-center justify-between">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold flex items-center gap-2">
              <Target size={14} className="text-primary" />
              Active Targets
            </CardTitle>
            <Link href="/goals" className="text-[10px] uppercase text-primary hover:underline">Manage</Link>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingGoals ? (
              <div className="p-4 space-y-4">
                {[1, 2].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {goals?.slice(0, 4).map(goal => (
                  <div key={goal.id} className="p-4 hover:bg-secondary/10 transition-colors">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-sm font-medium truncate pr-4">{goal.name}</span>
                      <span className="text-xs font-mono font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-sm">{formatPercent(goal.progressPct)}</span>
                    </div>
                    <div className="h-1.5 w-full bg-secondary/50 rounded-none overflow-hidden flex">
                      <div 
                        className="h-full bg-primary"
                        style={{ width: `${Math.min(100, goal.progressPct)}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-1.5 text-[10px] font-mono text-muted-foreground uppercase">
                      <span>{formatCurrency(goal.currentAmount)}</span>
                      <span>Target: {formatCurrency(goal.targetAmount)}</span>
                    </div>
                  </div>
                ))}
                {!goals?.length && <div className="p-6 text-center text-sm text-muted-foreground font-mono">No targets set</div>}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
