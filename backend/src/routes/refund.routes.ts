import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getRefunds, requestRefund, reviewRefund } from '../controllers/refund.controller';

const router = Router();
router.use(authenticate);

router.get('/', requireAdmin, getRefunds);
router.post('/', requestRefund);
router.patch('/:id/review', requireAdmin, reviewRefund);

export default router;
