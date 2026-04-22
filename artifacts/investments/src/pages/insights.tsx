import { useListInsights } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Lightbulb } from "lucide-react";

export default function Insights() {
  const { data: insights, isLoading } = useListInsights();

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl md:text-3xl font-sans font-semibold tracking-tight uppercase">Desk Notes</h1>
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Algorithmic Market Intelligence</p>
      </header>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 w-full rounded-md" />)}
        </div>
      ) : insights?.length === 0 ? (
        <div className="p-12 text-center border border-border bg-card/50 text-muted-foreground text-sm uppercase font-mono rounded-md">
          <Lightbulb className="mx-auto mb-4 opacity-50" size={32} />
          No intelligence reports generated
        </div>
      ) : (
        <div className="space-y-3">
          {insights?.map((insight, i) => {
            const isBullish = insight.sentiment === 'bullish';
            const isBearish = insight.sentiment === 'bearish';
            
            return (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: i * 0.05 }}
              >
                <Card className={`overflow-hidden rounded-md shadow-none transition-colors border ${
                  isBullish ? 'bg-[#00c853]/5 border-[#00c853]/20 hover:border-[#00c853]/40' : 
                  isBearish ? 'bg-[#ff3b30]/5 border-[#ff3b30]/20 hover:border-[#ff3b30]/40' : 'bg-card/50 border-border hover:border-primary/30'
                }`}>
                  <CardContent className="p-4 md:p-5 flex flex-col md:flex-row gap-4 md:gap-6">
                    <div className="flex md:flex-col items-center md:items-start justify-between md:justify-start md:w-40 shrink-0 gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-[10px] uppercase rounded-sm border-border/50 py-0 h-5">
                          {insight.assetType}
                        </Badge>
                        <Badge variant="outline" className={`font-mono font-bold tracking-widest text-[9px] uppercase rounded-sm border-0 py-0 h-5 ${
                          isBullish ? 'bg-[#00c853]/20 text-[#00c853]' : 
                          isBearish ? 'bg-[#ff3b30]/20 text-[#ff3b30]' : 
                          'bg-muted text-muted-foreground'
                        }`}>
                          {insight.sentiment}
                        </Badge>
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground uppercase">{formatDate(insight.createdAt)}</span>
                    </div>
                    
                    <div className="flex-1 flex flex-col justify-center">
                      <h3 className="text-sm font-bold uppercase tracking-tight mb-1.5 leading-snug font-sans">{insight.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed font-mono">
                        {insight.body}
                      </p>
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
