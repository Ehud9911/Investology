import { useState } from "react";
import { useListGoals, useCreateGoal, useDeleteGoal, getListGoalsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatPercent, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Trash2, Target, CalendarDays, Trophy } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";

const goalSchema = z.object({
  name: z.string().min(1, "Goal name is required"),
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
        toast({ title: "Goal added successfully" });
        setIsAddOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Error adding goal", description: err.message, variant: "destructive" });
      }
    });
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Goal removed" });
        queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Error removing goal", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-8 pb-10">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-semibold tracking-tight">Financial Goals</h1>
          <p className="text-muted-foreground mt-1">Track your progress towards major milestones.</p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) form.reset();
        }}>
          <DialogTrigger asChild>
            <Button className="shrink-0 gap-2">
              <Plus size={16} />
              Create Goal
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create Financial Goal</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Goal Name</FormLabel>
                      <FormControl>
                        <Input placeholder="House Downpayment" {...field} />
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
                      <FormLabel>Target Amount ($)</FormLabel>
                      <FormControl>
                        <Input type="number" step="1000" {...field} />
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
                      <FormLabel>Target Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="pt-4 flex justify-end">
                  <Button type="submit" disabled={createMutation.isPending}>
                    Create Goal
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-32 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : goals?.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary">
              <Trophy size={32} />
            </div>
            <h3 className="text-xl font-serif font-medium mb-2">No goals set yet</h3>
            <p className="text-muted-foreground max-w-md mb-8">
              Setting clear financial goals is the first step towards achieving them. Create a goal to track your progress automatically.
            </p>
            <Button size="lg" onClick={() => setIsAddOpen(true)}>Create Your First Goal</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnimatePresence mode="popLayout">
            {goals?.map((goal, i) => {
              const isCompleted = goal.progressPct >= 100;
              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2, delay: i * 0.05 }}
                >
                  <Card className={`relative overflow-hidden ${isCompleted ? 'border-primary bg-primary/5' : ''}`}>
                    {isCompleted && (
                      <div className="absolute top-0 right-0 w-16 h-16 bg-primary transform rotate-45 translate-x-8 -translate-y-8 flex items-end justify-center pb-2">
                        <Trophy size={14} className="text-primary-foreground transform -rotate-45" />
                      </div>
                    )}
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl">{goal.name}</CardTitle>
                          <CardDescription className="flex items-center gap-1 mt-1">
                            <CalendarDays size={14} />
                            Target: {formatDate(goal.targetDate)}
                          </CardDescription>
                        </div>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive z-10">
                              <Trash2 size={16} />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Goal?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to remove this goal? Your assets will remain unaffected.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => handleDelete(goal.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-4">
                      <div className="mt-4 space-y-2">
                        <div className="flex justify-between text-sm items-end">
                          <div>
                            <span className="text-2xl font-semibold">{formatCurrency(goal.currentAmount)}</span>
                            <span className="text-muted-foreground ml-1">/ {formatCurrency(goal.targetAmount)}</span>
                          </div>
                          <span className="font-medium text-primary">{formatPercent(goal.progressPct)}</span>
                        </div>
                        <Progress value={goal.progressPct} className="h-3" />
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