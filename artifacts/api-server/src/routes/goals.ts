import { Router, type IRouter } from "express";
import { db, goalsTable, holdingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateGoalBody } from "@workspace/api-zod";
import { getOrSynthesizePrice } from "../lib/prices";

const router: IRouter = Router();

async function currentPortfolioValue(): Promise<number> {
  const rows = await db.select().from(holdingsTable);
  return rows.reduce((sum, row) => {
    const qty = Number(row.quantity);
    const tick = getOrSynthesizePrice(
      row.symbol,
      row.assetType as "stock" | "forex" | "crypto" | "gold",
      row.name,
    );
    return sum + qty * tick.price;
  }, 0);
}

router.get("/goals", async (_req, res) => {
  const rows = await db.select().from(goalsTable);
  const current = await currentPortfolioValue();
  res.json(
    rows.map((row) => {
      const target = Number(row.targetAmount);
      const progressPct = target === 0 ? 0 : Math.min(100, (current / target) * 100);
      return {
        id: row.id,
        name: row.name,
        targetAmount: target,
        currentAmount: +current.toFixed(2),
        progressPct: +progressPct.toFixed(2),
        targetDate: row.targetDate,
        createdAt: row.createdAt.toISOString(),
      };
    }),
  );
});

router.post("/goals", async (req, res) => {
  const body = CreateGoalBody.parse(req.body);
  const [row] = await db
    .insert(goalsTable)
    .values({
      name: body.name,
      targetAmount: String(body.targetAmount),
      targetDate: body.targetDate.toISOString().slice(0, 10),
    })
    .returning();
  const current = await currentPortfolioValue();
  const target = Number(row.targetAmount);
  res.status(201).json({
    id: row.id,
    name: row.name,
    targetAmount: target,
    currentAmount: +current.toFixed(2),
    progressPct: target === 0 ? 0 : +Math.min(100, (current / target) * 100).toFixed(2),
    targetDate: row.targetDate,
    createdAt: row.createdAt.toISOString(),
  });
});

router.delete("/goals/:id", async (req, res) => {
  await db.delete(goalsTable).where(eq(goalsTable.id, req.params.id));
  res.status(204).end();
});

export default router;
