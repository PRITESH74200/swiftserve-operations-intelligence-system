import { Router } from "express";
import { getInventory, updateStock } from "../controllers/inventory.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticateJWT as any);

router.get("/", getInventory);
router.put("/:id/stock", updateStock);

export default router;
