import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getShifts, openShift, closeShift, reviewShift } from '../controllers/shift.controller';

const router = Router();
router.use(authenticate);

router.get('/', getShifts);
router.post('/', openShift);
router.patch('/:id/close', closeShift);
router.patch('/:id/review', requireAdmin, reviewShift);

export default router;
