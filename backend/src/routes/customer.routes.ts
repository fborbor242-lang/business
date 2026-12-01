import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getCustomers, getCustomerById, createCustomer, updateCustomer, recordDebtPayment } from '../controllers/customer.controller';

const router = Router();
router.use(authenticate);

router.get('/', getCustomers);
router.post('/', createCustomer);
router.get('/:id', getCustomerById);
router.put('/:id', requireAdmin, updateCustomer);
router.post('/payments', requireAdmin, recordDebtPayment);

export default router;
