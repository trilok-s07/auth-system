// routes/auth.routes.ts
import { Router } from 'express';
import AuthController from '../controllers/auth.controller';
import { requireAuth } from "../middleware/auth.middleware";

const authController = new AuthController;
const router = Router();

router.post('/signup', authController.register);
router.post('/login', authController.login);
router.post('/refresh-token', requireAuth, authController.refresh);
router.post('/logout', requireAuth, authController.logout);

router.get("/me", requireAuth, authController.me);
router.get("/sessions", requireAuth, authController.sessions);
router.delete("/sessions/:sessionId", requireAuth, authController.revokeSession);

export { router as authRouter };