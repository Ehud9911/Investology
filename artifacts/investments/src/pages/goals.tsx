import { useState } from "react";
import { useListGoals, useCreateGoal, useDeleteGoal, getListGoalsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatPercent, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Trash2, Target, CalendarDays } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";

const goalSchema = z.object({
  name: z.string().min(1, "Name is required"),
  targetAmount: z.coerce.number().min(1, "Target must be positive"),
  targetDate: z.string().min(1, "Target date is required"),
});

type GoalFormData = z.infer<typeof goalSchema>;

export default function Goals() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: goals, isLoading } = useListGoals();
  const createMutation = useCreateGoal();
  const deleteMutation = useDeleteGoal();

  const form = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: "",
      targetAmount: 0,
      targetDate: new Date().toISOString().split('T')[0],
    },
  });

  const onSubmit = (data: GoalFormData) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Target set" });
        setIsAddOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Target removed" });
        queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-sans font-semibold tracking-tight uppercase">Capital Targets</h1>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mt-1">Funding Milestones</p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) form.reset();
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-8 rounded-sm gap-1 px-3 text-xs uppercase font-bold tracking-wider shrink-0">
              <Plus size={14} /> New Target
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] border-border bg-card rounded-md">
            <DialogHeader>
              <DialogTitle className="uppercase text-sm tracking-widest text-muted-foreground font-mono">Set Milestone</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Identifier</FormLabel>
                      <FormControl>
                        <Input placeholder="RETIREMENT_Q1" className="text-sm font-mono uppercase" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="targetAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Capital Reqd ($)</FormLabel>
                      <FormControl>
                        <Input type="number" step="1000" className="font-mono" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="targetDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase text-muted-foreground font-mono">Target Date</FormLabel>
                      <FormControl>
                        <Input type="date" className="font-mono" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="pt-2 flex justify-end">
                  <Button type="submit" disabled={createMutation.isPending} className="uppercase text-xs tracking-wider font-bold rounded-sm w-full">
                    Confirm Target
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-md" />)}
        </div>
      ) : goals?.length === 0 ? (
        <div className="p-12 text-center border border-border bg-card/50 text-muted-foreground text-sm uppercase font-mono rounded-md">
          <Target className="mx-auto mb-4 opacity-50" size={32} />
          No targets defined
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {goals?.map((goal, i) => {
              const isCompleted = goal.progressPct >= 100;
              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, delay: i * 0.05 }}
                >
                  <Card className={`relative overflow-hidden shadow-none border rounded-md transition-colors ${isCompleted ? 'border-[#00c853]/50 bg-[#00c853]/5' : 'border-border bg-card/50 hover:border-primary/30'}`}>
                    <CardContent className="p-5 font-mono">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex flex-col">
                          <h3 className="font-bold text-sm tracking-tight font-sans uppercase">{goal.name}</h3>
                          <span className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5">DEADLINE: {formatDate(goal.targetDate)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={`rounded-sm text-[10px] uppercase tracking-wider py-0 px-1.5 h-5 border-0 ${isCompleted ? 'bg-[#00c853]/20 text-[#00c853]' : 'bg-primary/20 text-primary'}`}>
                            {formatPercent(goal.progressPct)}
                          </Badge>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <button className="text-muted-foreground hover:text-destructive transition-colors">
                                <Trash2 size={14} />
                              </button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="border-border bg-card rounded-md max-w-sm">
                              <AlertDialogHeader>
                                <AlertDialogTitle className="uppercase text-sm tracking-widest text-muted-foreground font-mono">Remove Target?</AlertDialogTitle>
                                <AlertDialogDescription className="font-mono text-sm">
                                  Confirm deletion of {goal.name} milestone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="mt-4">
                                <AlertDialogCancel className="rounded-sm font-mono text-xs uppercase h-8">Cancel</AlertDialogCancel>
                                <AlertDialogAction className="rounded-sm font-mono text-xs uppercase h-8 bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => handleDelete(goal.id)}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between text-xs items-end">
                          <span className="text-foreground">{formatCurrency(goal.currentAmount)}</span>
                          <span className="text-muted-foreground">{formatCurrency(goal.targetAmount)}</span>
                        </div>
                        <div className="h-1.5 w-full bg-secondary/50 overflow-hidden flex">
                          <div 
                            className={`h-full transition-all duration-500 ${isCompleted ? 'bg-[#00c853]' : 'bg-primary'}`}
                            style={{ width: `${Math.min(100, goal.progressPct)}%` }}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
