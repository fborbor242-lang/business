import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getExpenses, createExpense, getExpenseCategories, createExpenseCategory } from '../controllers/expense.controller';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/categories', getExpenseCategories);
router.post('/categories', createExpenseCategory);
router.get('/', getExpenses);
router.post('/', createExpense);

export default router;
