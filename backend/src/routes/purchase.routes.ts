import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getPurchases, createPurchase, receivePurchase } from '../controllers/purchase.controller';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/', getPurchases);
router.post('/', createPurchase);
router.post('/:id/receive', receivePurchase);

export default router;
