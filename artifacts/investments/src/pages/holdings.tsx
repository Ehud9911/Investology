import { useState } from "react";
import { useListHoldings, useDeleteHolding, getListHoldingsQueryKey, useCreateHolding, useUpdateHolding, getGetPortfolioSummaryQueryKey, getGetAllocationQueryKey, getGetPerformanceQueryKey, getGetTopMoversQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Trash2, Edit2, Search, Filter, ArrowUpRight, ArrowDownRight, Wallet } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";

const holdingSchema = z.object({
  assetType: z.enum(["stock", "forex", "crypto", "gold"]),
  symbol: z.string().min(1, "Symbol is required").toUpperCase(),
  name: z.string().min(1, "Name is required"),
  quantity: z.coerce.number().min(0.000001, "Quantity must be positive"),
  costBasis: z.coerce.number().min(0, "Cost basis must be positive"),
  notes: z.string().optional(),
});

type HoldingFormData = z.infer<typeof holdingSchema>;

export default function Holdings() {
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: holdings, isLoading } = useListHoldings(
    filter !== "all" ? { assetType: filter as any } : undefined
  );

  const createMutation = useCreateHolding();
  const updateMutation = useUpdateHolding();
  const deleteMutation = useDeleteHolding();

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListHoldingsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPortfolioSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAllocationQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPerformanceQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetTopMoversQueryKey() });
  };

  const form = useForm<HoldingFormData>({
    resolver: zodResolver(holdingSchema),
    defaultValues: {
      assetType: "stock",
      symbol: "",
      name: "",
      quantity: 0,
      costBasis: 0,
      notes: "",
    },
  });

  const onSubmit = (data: HoldingFormData) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data }, {
        onSuccess: () => {
          toast({ title: "Holding updated" });
          setIsAddOpen(false);
          setEditingId(null);
          form.reset();
          invalidateQueries();
        },
        onError: (err: any) => {
          toast({ title: "Error updating holding", description: err.message, variant: "destructive" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "Holding added" });
          setIsAddOpen(false);
          form.reset();
          invalidateQueries();
        },
        onError: (err: any) => {
          toast({ title: "Error adding holding", description: err.message, variant: "destructive" });
        }
      });
    }
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Holding removed" });
        invalidateQueries();
      },
      onError: (err: any) => {
        toast({ title: "Error removing holding", description: err.message, variant: "destructive" });
      }
    });
  };

  const handleEdit = (holding: any) => {
    setEditingId(holding.id);
    form.reset({
      assetType: holding.assetType,
      symbol: holding.symbol,
      name: holding.name,
      quantity: holding.quantity,
      costBasis: holding.costBasis,
      notes: holding.notes || "",
    });
    setIsAddOpen(true);
  };

  const filteredHoldings = holdings?.filter(h => 
    h.symbol.toLowerCase().includes(search.toLowerCase()) || 
    h.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-sans font-semibold tracking-tight uppercase">Positions</h1>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mt-1">Current Portfolio Allocations</p>
        </div>

        <div className="flex w-full sm:w-auto items-center gap-2">
          <div className="relative flex-1 sm:w-48">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <Input 
              placeholder="Search ticker..." 
              className="pl-8 h-8 text-xs font-mono bg-card border-border rounded-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-28 h-8 text-xs font-mono bg-card border-border rounded-sm">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ALL</SelectItem>
              <SelectItem value="stock">STOCK</SelectItem>
              <SelectItem value="crypto">CRYPTO</SelectItem>
              <SelectItem value="forex">FOREX</SelectItem>
              <SelectItem value="gold">GOLD</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={isAddOpen} onOpenChange={(open) => {
            setIsAddOpen(open);
            if (!open) {
              setEditingId(null);
              form.reset();
            }
          }}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 rounded-sm gap-1 px-3 text-xs uppercase font-bold tracking-wider">
                <Plus size={14} /> Add
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] border-border bg-card">
              <DialogHeader>
                <DialogTitle className="uppercase tracking-widest text-sm text-muted-foreground">{editingId ? "Edit Position" : "New Position"}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
                  <FormField
                    control={form.control}
                    name="assetType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Asset Class</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!!editingId}>
                          <FormControl>
                            <SelectTrigger className="font-mono text-sm">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="stock">STOCK</SelectItem>
                            <SelectItem value="crypto">CRYPTO</SelectItem>
                            <SelectItem value="forex">FOREX</SelectItem>
                            <SelectItem value="gold">GOLD</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="symbol"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Ticker</FormLabel>
                          <FormControl>
                            <Input placeholder="AAPL" className="font-mono text-sm uppercase" {...field} disabled={!!editingId} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Apple Inc." className="text-sm" {...field} disabled={!!editingId} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="quantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Quantity</FormLabel>
                          <FormControl>
                            <Input type="number" step="any" className="font-mono text-sm" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="costBasis"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Avg Cost</FormLabel>
                          <FormControl>
                            <Input type="number" step="any" className="font-mono text-sm" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Notes</FormLabel>
                        <FormControl>
                          <Input placeholder="..." className="text-sm" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="pt-2 flex justify-end">
                    <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="uppercase text-xs tracking-wider font-bold rounded-sm w-full">
                      {editingId ? "Update Position" : "Execute Entry"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-md border border-border bg-card/50 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/30 text-xs font-mono text-muted-foreground uppercase border-b border-border">
            <tr>
              <th className="py-2.5 px-4 font-semibold text-left">Ticker</th>
              <th className="py-2.5 px-4 font-semibold text-right">Last Price</th>
              <th className="py-2.5 px-4 font-semibold text-right">Qty</th>
              <th className="py-2.5 px-4 font-semibold text-right">Avg Cost</th>
              <th className="py-2.5 px-4 font-semibold text-right">Mkt Value</th>
              <th className="py-2.5 px-4 font-semibold text-right">Tot Return</th>
              <th className="py-2.5 px-4 font-semibold text-center w-16">Act</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 font-mono">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td className="p-4" colSpan={7}><Skeleton className="h-6 w-full" /></td>
                </tr>
              ))
            ) : filteredHoldings?.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground font-sans">No positions found.</td>
              </tr>
            ) : (
              filteredHoldings?.map((h) => {
                const isPositive = h.profitLoss >= 0;
                return (
                  <tr key={h.id} className="hover:bg-secondary/20 transition-colors group">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-[10px] w-14 justify-center border-border/50 bg-secondary/50 rounded-sm py-0 h-5 text-muted-foreground">
                          {h.assetType}
                        </Badge>
                        <div className="flex flex-col">
                          <span className="font-bold text-foreground">{h.symbol}</span>
                          <span className="text-[10px] font-sans text-muted-foreground uppercase truncate max-w-[120px]">{h.name}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{formatCurrency(h.currentPrice)}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{h.quantity.toLocaleString(undefined, { maximumFractionDigits: 6 })}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{formatCurrency(h.costBasis)}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">{formatCurrency(h.currentValue)}</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className={`flex flex-col items-end ${isPositive ? 'text-[#00c853]' : 'text-[#ff3b30]'}`}>
                        <span className="font-medium">{isPositive ? '+' : ''}{formatCurrency(h.profitLoss)}</span>
                        <span className="text-[11px]">{isPositive ? '▲' : '▼'} {formatPercent(Math.abs(h.profitLossPct))}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity gap-1">
                        <button onClick={() => handleEdit(h)} className="p-1.5 text-muted-foreground hover:text-primary transition-colors rounded">
                          <Edit2 size={14} />
                        </button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <button className="p-1.5 text-muted-foreground hover:text-destructive transition-colors rounded">
                              <Trash2 size={14} />
                            </button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="border-border bg-card rounded-md max-w-sm">
                            <AlertDialogHeader>
                              <AlertDialogTitle className="uppercase text-sm tracking-widest text-muted-foreground font-mono">Close Position?</AlertDialogTitle>
                              <AlertDialogDescription className="font-mono text-sm">
                                Confirm removal of {h.symbol} from active holdings. This action is permanent.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="mt-4">
                              <AlertDialogCancel className="rounded-sm font-mono text-xs uppercase h-8">Cancel</AlertDialogCancel>
                              <AlertDialogAction className="rounded-sm font-mono text-xs uppercase h-8 bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => handleDelete(h.id)}>
                                Execute
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="md:hidden space-y-3">
        {isLoading ? (
           Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
        ) : filteredHoldings?.length === 0 ? (
          <div className="p-8 text-center border border-border bg-card/50 text-muted-foreground text-sm uppercase font-mono rounded-md">
            No positions
          </div>
        ) : (
          filteredHoldings?.map((h) => {
            const isPositive = h.profitLoss >= 0;
            return (
              <Card key={h.id} className="border-border bg-card/50 shadow-none rounded-md overflow-hidden">
                <CardContent className="p-4 flex flex-col gap-3 font-mono">
                  <div className="flex justify-between items-start">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base">{h.symbol}</span>
                        <Badge variant="outline" className="text-[9px] py-0 px-1 border-border/50 text-muted-foreground">{h.assetType}</Badge>
                      </div>
                      <span className="text-[10px] font-sans uppercase text-muted-foreground">{h.name}</span>
                    </div>
                    <div className={`text-right flex flex-col items-end ${isPositive ? 'text-[#00c853]' : 'text-[#ff3b30]'}`}>
                      <span className="font-bold">{isPositive ? '+' : ''}{formatCurrency(h.profitLoss)}</span>
                      <span className="text-[10px]">{isPositive ? '▲' : '▼'} {formatPercent(Math.abs(h.profitLossPct))}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 text-xs">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground uppercase">Last Price</span>
                      <span>{formatCurrency(h.currentPrice)}</span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] text-muted-foreground uppercase">Mkt Value</span>
                      <span className="font-bold">{formatCurrency(h.currentValue)}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground uppercase">Qty</span>
                      <span>{h.quantity}</span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] text-muted-foreground uppercase">Avg Cost</span>
                      <span>{formatCurrency(h.costBasis)}</span>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2 border-t border-border/50 mt-1">
                    <button onClick={() => handleEdit(h)} className="p-1.5 bg-secondary text-foreground rounded text-xs px-3 font-bold uppercase">Edit</button>
                    <button onClick={() => handleDelete(h.id)} className="p-1.5 bg-destructive/20 text-destructive rounded text-xs px-3 font-bold uppercase">Close</button>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  );
}
