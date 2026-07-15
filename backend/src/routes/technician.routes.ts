import { Router } from "express";
import { getTechnicians, getTechnicianById } from "../controllers/technician.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticateJWT as any);

router.get("/", getTechnicians);
router.get("/:id", getTechnicianById);

export default router;
