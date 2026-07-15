import { Router } from "express";
import { getDashboardStats } from "../controllers/dashboard.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", authenticateJWT as any, getDashboardStats);

export default router;
