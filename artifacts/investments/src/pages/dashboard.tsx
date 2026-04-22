import { useGetPortfolioSummary, useGetAllocation, useGetPerformance, useGetTopMovers, useListGoals, useListInsights } from "@workspace/api-client-react";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown, Target, Lightbulb, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetPortfolioSummary();
  const { data: allocation, isLoading: isLoadingAlloc } = useGetAllocation();
  const { data: performance, isLoading: isLoadingPerf } = useGetPerformance({ range: "30d" });
  const { data: movers, isLoading: isLoadingMovers } = useGetTopMovers();
  const { data: goals, isLoading: isLoadingGoals } = useListGoals();
  const { data: insights, isLoading: isLoadingInsights } = useListInsights();

  const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  return (
    <div className="space-y-8 pb-10">
      <header>
        <h1 className="text-3xl font-serif font-semibold tracking-tight">Portfolio Overview</h1>
        <p className="text-muted-foreground mt-1">Your daily investment summary.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Value" 
          value={summary?.totalValue} 
          loading={isLoadingSummary} 
          formatter={formatCurrency}
        />
        <StatCard 
          title="Day Change" 
          value={summary?.dayChange} 
          loading={isLoadingSummary} 
          formatter={formatCurrency}
          subValue={summary?.dayChangePct}
          subFormatter={formatPercent}
          trend
        />
        <StatCard 
          title="Total P/L" 
          value={summary?.totalProfitLoss} 
          loading={isLoadingSummary} 
          formatter={formatCurrency}
          subValue={summary?.totalProfitLossPct}
          subFormatter={formatPercent}
          trend
        />
        <StatCard 
          title="Holdings" 
          value={summary?.holdingsCount} 
          loading={isLoadingSummary} 
          formatter={(v) => v.toString()}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-medium">
              <Activity size={18} className="text-primary" />
              Performance (30d)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingPerf ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={performance || []}>
                    <XAxis dataKey="date" hide />
                    <YAxis domain={['auto', 'auto']} hide />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={() => ''}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                    />
                    <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium">Allocation</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center">
            {isLoadingAlloc ? (
              <Skeleton className="h-[200px] w-[200px] rounded-full" />
            ) : (
              <div className="h-[200px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={allocation || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      nameKey="assetType"
                    >
                      {allocation?.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="w-full mt-4 space-y-2">
              {allocation?.map((slice, i) => (
                <div key={slice.assetType} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="capitalize text-muted-foreground">{slice.assetType}</span>
                  </div>
                  <span className="font-medium">{formatPercent(slice.pct)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg font-medium">
              <TrendingUp size={18} className="text-primary" />
              Top Movers
            </CardTitle>
            <Link href="/holdings" className="text-sm text-primary hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            {isLoadingMovers ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-3">Gainers</h4>
                  <div className="space-y-3">
                    {movers?.gainers.slice(0, 3).map(h => (
                      <div key={h.id} className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{h.symbol}</div>
                          <div className="text-xs text-muted-foreground">{h.name}</div>
                        </div>
                        <div className="text-right">
                          <div>{formatCurrency(h.currentPrice)}</div>
                          <div className="text-sm text-[#4CAF50] flex items-center justify-end gap-1">
                            <ArrowUpRight size={14} />
                            {formatPercent(h.profitLossPct)}
                          </div>
                        </div>
                      </div>
                    ))}
                    {!movers?.gainers.length && <div className="text-sm text-muted-foreground">No gainers today.</div>}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-3">Losers</h4>
                  <div className="space-y-3">
                    {movers?.losers.slice(0, 3).map(h => (
                      <div key={h.id} className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{h.symbol}</div>
                          <div className="text-xs text-muted-foreground">{h.name}</div>
                        </div>
                        <div className="text-right">
                          <div>{formatCurrency(h.currentPrice)}</div>
                          <div className="text-sm text-destructive flex items-center justify-end gap-1">
                            <ArrowDownRight size={14} />
                            {formatPercent(Math.abs(h.profitLossPct))}
                          </div>
                        </div>
                      </div>
                    ))}
                    {!movers?.losers.length && <div className="text-sm text-muted-foreground">No losers today.</div>}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg font-medium">
                <Lightbulb size={18} className="text-primary" />
                Market Insights
              </CardTitle>
              <Link href="/insights" className="text-sm text-primary hover:underline">Read all</Link>
            </CardHeader>
            <CardContent>
              {isLoadingInsights ? (
                <div className="space-y-4">
                  {[1, 2].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                </div>
              ) : (
                <div className="space-y-4">
                  {insights?.slice(0, 2).map(insight => (
                    <div key={insight.id} className="p-4 rounded-lg bg-secondary/50 border border-border">
                      <div className="flex items-start justify-between mb-2">
                        <div className="font-medium">{insight.title}</div>
                        <span className={`text-xs px-2 py-1 rounded-full border ${
                          insight.sentiment === 'bullish' ? 'bg-[#4CAF50]/10 text-[#4CAF50] border-[#4CAF50]/20' :
                          insight.sentiment === 'bearish' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                          'bg-muted text-muted-foreground border-border'
                        }`}>
                          {insight.sentiment}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{insight.body}</p>
                    </div>
                  ))}
                  {!insights?.length && <div className="text-sm text-muted-foreground text-center py-4">No recent insights.</div>}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg font-medium">
                <Target size={18} className="text-primary" />
                Goals Summary
              </CardTitle>
              <Link href="/goals" className="text-sm text-primary hover:underline">Manage</Link>
            </CardHeader>
            <CardContent>
              {isLoadingGoals ? (
                <div className="space-y-4">
                  {[1, 2].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : (
                <div className="space-y-4">
                  {goals?.slice(0, 2).map(goal => (
                    <div key={goal.id} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{goal.name}</span>
                        <span className="text-muted-foreground">{formatPercent(goal.progressPct)}</span>
                      </div>
                      <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, goal.progressPct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {!goals?.length && <div className="text-sm text-muted-foreground text-center py-4">No active goals.</div>}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ 
  title, 
  value, 
  loading, 
  formatter, 
  subValue, 
  subFormatter,
  trend 
}: { 
  title: string;
  value?: number;
  loading: boolean;
  formatter: (v: number) => string;
  subValue?: number;
  subFormatter?: (v: number) => string;
  trend?: boolean;
}) {
  const isPositive = trend && subValue ? subValue >= 0 : false;
  const isNegative = trend && subValue ? subValue < 0 : false;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <div>
              <div className="text-2xl font-semibold">{value !== undefined ? formatter(value) : '-'}</div>
              {subValue !== undefined && subFormatter && (
                <div className={`text-xs mt-1 flex items-center gap-1 ${
                  isPositive ? 'text-[#4CAF50]' : isNegative ? 'text-destructive' : 'text-muted-foreground'
                }`}>
                  {isPositive && <ArrowUpRight size={14} />}
                  {isNegative && <ArrowDownRight size={14} />}
                  {subFormatter(Math.abs(subValue))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
