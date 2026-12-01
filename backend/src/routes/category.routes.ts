import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { AuthRequest } from '../middleware/auth.middleware';
import { Response } from 'express';

const router = Router();
router.use(authenticate);

router.get('/', async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
    res.json(categories);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

router.post('/', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const category = await prisma.category.create({ data: req.body });
    res.status(201).json(category);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

router.put('/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const category = await prisma.category.update({ where: { id: req.params.id }, data: req.body });
    res.json(category);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

export default router;
