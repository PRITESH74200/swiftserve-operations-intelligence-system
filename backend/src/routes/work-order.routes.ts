import { Router } from "express";
import { getWorkOrders, getWorkOrderById, createWorkOrder, updateWorkOrder } from "../controllers/work-order.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticateJWT as any);

router.get("/", getWorkOrders);
router.get("/:id", getWorkOrderById);
router.post("/", createWorkOrder);
router.put("/:id", updateWorkOrder);

export default router;
