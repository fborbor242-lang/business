import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { getUsers, getUserById, createUser, updateUser, changePassword } from '../controllers/user.controller';

const router = Router();

router.use(authenticate);

router.get('/', requireAdmin, getUsers);
router.get('/:id', requireAdmin, getUserById);
router.post('/', requireAdmin, createUser);
router.put('/:id', requireAdmin, updateUser);
router.patch('/:id/password', changePassword);

export default router;
