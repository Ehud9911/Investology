import { useListInsights } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Lightbulb, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { motion } from "framer-motion";

export default function Insights() {
  const { data: insights, isLoading } = useListInsights();

  return (
    <div className="space-y-8 pb-10">
      <header>
        <h1 className="text-3xl font-serif font-semibold tracking-tight">Market Insights</h1>
        <p className="text-muted-foreground mt-1">AI-driven analysis of your portfolio assets and global markets.</p>
      </header>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-24 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : insights?.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-16 text-center">
            <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-6">
              <Lightbulb className="text-muted-foreground" size={32} />
            </div>
            <h3 className="text-xl font-serif font-medium mb-2">No insights available</h3>
            <p className="text-muted-foreground max-w-md">
              Market insights will appear here based on your portfolio composition and current market conditions. Check back later.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {insights?.map((insight, i) => {
            const isBullish = insight.sentiment === 'bullish';
            const isBearish = insight.sentiment === 'bearish';
            const isNeutral = insight.sentiment === 'neutral';
            
            return (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.1 }}
              >
                <Card className={`overflow-hidden transition-colors hover:border-primary/20 ${
                  isBullish ? 'bg-[#4CAF50]/5 border-[#4CAF50]/20' : 
                  isBearish ? 'bg-destructive/5 border-destructive/20' : ''
                }`}>
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row gap-6">
                      <div className="shrink-0 flex items-start gap-4 md:w-48">
                        <div className={`p-3 rounded-full ${
                          isBullish ? 'bg-[#4CAF50]/20 text-[#4CAF50]' : 
                          isBearish ? 'bg-destructive/20 text-destructive' : 
                          'bg-muted text-muted-foreground'
                        }`}>
                          {isBullish ? <TrendingUp size={24} /> : 
                           isBearish ? <TrendingDown size={24} /> : 
                           <Minus size={24} />}
                        </div>
                        <div>
                          <div className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            {insight.assetType}
                          </div>
                          <div className={`text-sm font-medium capitalize mt-1 ${
                            isBullish ? 'text-[#4CAF50]' : 
                            isBearish ? 'text-destructive' : 
                            'text-muted-foreground'
                          }`}>
                            {insight.sentiment}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex-1 space-y-2">
                        <h3 className="text-xl font-medium leading-tight">{insight.title}</h3>
                        <p className="text-muted-foreground leading-relaxed">
                          {insight.body}
                        </p>
                        <div className="text-xs text-muted-foreground pt-2">
                          {formatDate(insight.createdAt)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}