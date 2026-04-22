import { Router, type IRouter } from "express";
import { listAllPrices } from "../lib/prices";

const router: IRouter = Router();

router.get("/prices", (_req, res) => {
  res.json(listAllPrices());
});

export default router;
