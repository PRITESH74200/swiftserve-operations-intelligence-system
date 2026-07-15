import { Router } from "express";
import { getEquipment, getEquipmentById } from "../controllers/equipment.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticateJWT as any);

router.get("/", getEquipment);
router.get("/:id", getEquipmentById);

export default router;
