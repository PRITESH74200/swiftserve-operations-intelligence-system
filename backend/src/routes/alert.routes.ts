import { Router } from "express";
import { getAlerts, acknowledgeAlert, resolveAlert } from "../controllers/alert.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticateJWT as any);

router.get("/", getAlerts);
router.put("/:id/acknowledge", acknowledgeAlert);
router.put("/:id/resolve", resolveAlert);

export default router;
