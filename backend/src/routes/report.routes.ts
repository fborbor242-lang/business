import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import {
  salesReport,
  inventoryReport,
  expenseReport,
  profitReport,
  koolaidReport,
  customerDebtReport,
  cashierPerformanceReport,
} from '../controllers/report.controller';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/sales', salesReport);
router.get('/inventory', inventoryReport);
router.get('/expenses', expenseReport);
router.get('/profit', profitReport);
router.get('/koolaid', koolaidReport);
router.get('/customer-debts', customerDebtReport);
router.get('/cashier-performance', cashierPerformanceReport);

export default router;
