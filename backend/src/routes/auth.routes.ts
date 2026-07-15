import { Router } from "express";
import { register, login, getMe, updateSettings } from "../controllers/auth.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticateJWT as any, getMe as any);
router.put("/settings", authenticateJWT as any, updateSettings as any);

export default router;
