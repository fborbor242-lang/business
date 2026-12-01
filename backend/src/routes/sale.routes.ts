import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { createSale, getSales, getSaleById } from '../controllers/sale.controller';

const router = Router();
router.use(authenticate);

router.post('/', createSale);
router.get('/', getSales);
router.get('/:id', getSaleById);

export default router;
