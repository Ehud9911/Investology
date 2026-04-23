import { Router, type IRouter } from "express";
import healthRouter from "./health";
import holdingsRouter from "./holdings";
import pricesRouter from "./prices";
import portfolioRouter from "./portfolio";
import goalsRouter from "./goals";
import insightsRouter from "./insights";
import researchRouter from "./research";
import botRouter from "./bot";

const router: IRouter = Router();

router.use(healthRouter);
router.use(holdingsRouter);
router.use(pricesRouter);
router.use(portfolioRouter);
router.use(goalsRouter);
router.use(insightsRouter);
router.use(researchRouter);
router.use(botRouter);

export default router;
