import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getSuppliers, createSupplier, updateSupplier } from '../controllers/supplier.controller';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/', getSuppliers);
router.post('/', createSupplier);
router.put('/:id', updateSupplier);

export default router;
