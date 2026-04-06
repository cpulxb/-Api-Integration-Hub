import { Router, type IRouter } from "express";
import healthRouter from "./health";
import statsRouter from "./stats";
import toolsRouter from "./tools";

const router: IRouter = Router();

router.use(healthRouter);
router.use(statsRouter);
router.use(toolsRouter);

export default router;
