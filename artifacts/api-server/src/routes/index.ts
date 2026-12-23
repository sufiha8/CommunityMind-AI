import { Router, type IRouter } from "express";
import healthRouter from "./health";
import geminiRouter from "./gemini";
import complaintsRouter from "./complaints";
import predictionsRouter from "./predictions";
import dashboardRouter from "./dashboard";
import alertsRouter from "./alerts";
import resourcesRouter from "./resources";
import reportsRouter from "./reports";

const router: IRouter = Router();

router.use(healthRouter);
router.use(geminiRouter);
router.use(resourcesRouter);
router.use(reportsRouter);
router.use(complaintsRouter);
router.use(predictionsRouter);
router.use(dashboardRouter);
router.use(alertsRouter);

export default router;
