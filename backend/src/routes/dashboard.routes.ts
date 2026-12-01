import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getDashboard } from '../controllers/dashboard.controller';

const router = Router();
router.use(authenticate, requireAdmin);
router.get('/', getDashboard);

export default router;
