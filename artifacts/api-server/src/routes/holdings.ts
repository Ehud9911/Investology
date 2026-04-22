import { Router, type IRouter } from "express";
import { db, holdingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateHoldingBody,
  UpdateHoldingBody,
  ListHoldingsQueryParams,
} from "@workspace/api-zod";
import { getOrSynthesizePrice } from "../lib/prices";

const router: IRouter = Router();

function serialize(row: typeof holdingsTable.$inferSelect) {
  const qty = Number(row.quantity);
  const cost = Number(row.costBasis);
  const tick = getOrSynthesizePrice(
    row.symbol,
    row.assetType as "stock" | "forex" | "crypto" | "gold",
    row.name,
  );
  const currentValue = qty * tick.price;
  const totalCost = qty * cost;
  const profitLoss = currentValue - totalCost;
  const profitLossPct = totalCost === 0 ? 0 : (profitLoss / totalCost) * 100;
  return {
    id: row.id,
    assetType: row.assetType,
    symbol: row.symbol,
    name: row.name,
    quantity: qty,
    costBasis: cost,
    currentPrice: tick.price,
    currentValue: +currentValue.toFixed(2),
    profitLoss: +profitLoss.toFixed(2),
    profitLossPct: +profitLossPct.toFixed(2),
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

router.get("/holdings", async (req, res) => {
  const params = ListHoldingsQueryParams.parse(req.query);
  const rows = params.assetType
    ? await db.select().from(holdingsTable).where(eq(holdingsTable.assetType, params.assetType))
    : await db.select().from(holdingsTable);
  res.json(rows.map(serialize));
});

router.post("/holdings", async (req, res) => {
  const body = CreateHoldingBody.parse(req.body);
  const [row] = await db
    .insert(holdingsTable)
    .values({
      assetType: body.assetType,
      symbol: body.symbol.toUpperCase(),
      name: body.name,
      quantity: String(body.quantity),
      costBasis: String(body.costBasis),
      notes: body.notes ?? null,
    })
    .returning();
  res.status(201).json(serialize(row));
});

router.get("/holdings/:id", async (req, res) => {
  const [row] = await db.select().from(holdingsTable).where(eq(holdingsTable.id, req.params.id));
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(serialize(row));
});

router.patch("/holdings/:id", async (req, res) => {
  const body = UpdateHoldingBody.parse(req.body);
  const update: Record<string, unknown> = {};
  if (body.quantity !== undefined) update.quantity = String(body.quantity);
  if (body.costBasis !== undefined) update.costBasis = String(body.costBasis);
  if (body.notes !== undefined) update.notes = body.notes;
  const [row] = await db
    .update(holdingsTable)
    .set(update)
    .where(eq(holdingsTable.id, req.params.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(serialize(row));
});

router.delete("/holdings/:id", async (req, res) => {
  await db.delete(holdingsTable).where(eq(holdingsTable.id, req.params.id));
  res.status(204).end();
});

export default router;
