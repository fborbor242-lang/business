import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getProducts, getProductById, createProduct, updateProduct, getLowStockProducts, getProductStockMovements } from '../controllers/product.controller';

const router = Router();
router.use(authenticate);

router.get('/', getProducts);
router.get('/low-stock', getLowStockProducts);
router.get('/:id', getProductById);
router.post('/', requireAdmin, createProduct);
router.put('/:id', requireAdmin, updateProduct);
router.get('/:id/movements', requireAdmin, getProductStockMovements);

export default router;
