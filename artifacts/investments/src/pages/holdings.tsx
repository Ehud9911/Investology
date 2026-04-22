import { useState } from "react";
import { useListHoldings, useDeleteHolding, getListHoldingsQueryKey, useCreateHolding, useUpdateHolding, getGetPortfolioSummaryQueryKey, getGetAllocationQueryKey, getGetPerformanceQueryKey, getGetTopMoversQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatPercent, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ArrowUpRight, ArrowDownRight, Plus, Trash2, Edit2, Search, Filter } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const holdingSchema = z.object({
  assetType: z.enum(["stock", "forex", "crypto", "gold"]),
  symbol: z.string().min(1, "Symbol is required"),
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
    <div className="space-y-8 pb-10">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-semibold tracking-tight">Holdings</h1>
          <p className="text-muted-foreground mt-1">Manage your investment portfolio.</p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) {
            setEditingId(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button className="shrink-0 gap-2">
              <Plus size={16} />
              Add Asset
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Holding" : "Add New Holding"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="assetType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Asset Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!!editingId}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="stock">Stock</SelectItem>
                          <SelectItem value="crypto">Crypto</SelectItem>
                          <SelectItem value="forex">Forex</SelectItem>
                          <SelectItem value="gold">Gold</SelectItem>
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
                        <FormLabel>Symbol</FormLabel>
                        <FormControl>
                          <Input placeholder="AAPL" {...field} disabled={!!editingId} />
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
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Apple Inc." {...field} disabled={!!editingId} />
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
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input type="number" step="any" {...field} />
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
                        <FormLabel>Avg Cost</FormLabel>
                        <FormControl>
                          <Input type="number" step="any" {...field} />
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
                      <FormLabel>Notes (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Why did you buy?" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="pt-4 flex justify-end">
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                    {editingId ? "Save Changes" : "Add Holding"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </header>

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input 
            placeholder="Search holdings..." 
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-auto flex items-center gap-2">
          <Filter size={16} className="text-muted-foreground" />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="All Assets" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Assets</SelectItem>
              <SelectItem value="stock">Stocks</SelectItem>
              <SelectItem value="crypto">Crypto</SelectItem>
              <SelectItem value="forex">Forex</SelectItem>
              <SelectItem value="gold">Gold</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-16 w-full" /></CardContent></Card>
          ))
        ) : filteredHoldings?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-4">
                <Search className="text-muted-foreground" size={24} />
              </div>
              <h3 className="text-lg font-medium">No holdings found</h3>
              <p className="text-muted-foreground mt-1 max-w-sm">
                {search || filter !== "all" 
                  ? "Try adjusting your search or filters to find what you're looking for."
                  : "You haven't added any assets to your portfolio yet. Add your first holding to get started."}
              </p>
              {!search && filter === "all" && (
                <Button className="mt-6" onClick={() => setIsAddOpen(true)}>Add First Asset</Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredHoldings?.map((holding, i) => {
              const isPositive = holding.profitLoss >= 0;
              return (
                <motion.div 
                  key={holding.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, delay: i * 0.05 }}
                >
                  <Card className="hover:border-primary/30 transition-colors group overflow-hidden">
                    <CardContent className="p-0">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 md:p-6 gap-4">
                        <div className="flex items-center gap-4 w-full md:w-1/4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm
                            ${holding.assetType === 'stock' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                              holding.assetType === 'crypto' ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400' :
                              holding.assetType === 'gold' ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400' :
                              'bg-green-500/10 text-green-600 dark:text-green-400'}`}
                          >
                            {holding.symbol.substring(0, 2)}
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg leading-tight">{holding.symbol}</h3>
                            <p className="text-sm text-muted-foreground capitalize">{holding.name}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full md:w-3/4 items-center">
                          <div className="flex flex-col">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Price</span>
                            <span className="font-medium">{formatCurrency(holding.currentPrice)}</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Holdings</span>
                            <span className="font-medium">{holding.quantity.toLocaleString(undefined, { maximumFractionDigits: 6 })}</span>
                            <span className="text-xs text-muted-foreground">{formatCurrency(holding.currentValue)}</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Avg Cost</span>
                            <span className="font-medium">{formatCurrency(holding.costBasis)}</span>
                          </div>
                          <div className="flex flex-col items-end text-right">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Total P/L</span>
                            <span className={`font-medium ${isPositive ? 'text-[#4CAF50]' : 'text-destructive'}`}>
                              {isPositive ? '+' : ''}{formatCurrency(holding.profitLoss)}
                            </span>
                            <span className={`text-xs flex items-center justify-end gap-0.5 ${isPositive ? 'text-[#4CAF50]' : 'text-destructive'}`}>
                              {isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                              {formatPercent(Math.abs(holding.profitLossPct))}
                            </span>
                          </div>
                        </div>

                        <div className="absolute right-4 top-4 md:relative md:right-0 md:top-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleEdit(holding)}>
                            <Edit2 size={16} />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                <Trash2 size={16} />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Holding?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to remove {holding.symbol} from your portfolio? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => handleDelete(holding.id)}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}