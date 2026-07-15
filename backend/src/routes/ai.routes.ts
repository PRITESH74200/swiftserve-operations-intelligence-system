import { Router } from "express";
import { generateMorningBrief, askOperationsAi, getLatestReports } from "../controllers/ai.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticateJWT as any);

router.post("/morning-brief", generateMorningBrief);
router.post("/chat", askOperationsAi);
router.get("/reports", getLatestReports);

export default router;
