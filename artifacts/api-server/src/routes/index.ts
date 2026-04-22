import { Router, type IRouter } from "express";
import healthRouter from "./health";
import holdingsRouter from "./holdings";
import pricesRouter from "./prices";
import portfolioRouter from "./portfolio";
import goalsRouter from "./goals";
import insightsRouter from "./insights";

const router: IRouter = Router();

router.use(healthRouter);
router.use(holdingsRouter);
router.use(pricesRouter);
router.use(portfolioRouter);
router.use(goalsRouter);
router.use(insightsRouter);

export default router;
