import { Router } from "express";
import { getInvoices, getInvoiceById } from "../controllers/invoice.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticateJWT as any);

router.get("/", getInvoices);
router.get("/:id", getInvoiceById);

export default router;
