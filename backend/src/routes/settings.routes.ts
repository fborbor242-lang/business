import { Router, Response } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { AuthRequest } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', async (_req, res: Response) => {
  try {
    let settings = await prisma.companySettings.findFirst();
    if (!settings) settings = await prisma.companySettings.create({ data: {} });
    res.json(settings);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

router.put('/', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    const updated = settings
      ? await prisma.companySettings.update({ where: { id: settings.id }, data: req.body })
      : await prisma.companySettings.create({ data: req.body });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'UPDATE',
        entity: 'CompanySettings',
        entityId: updated.id,
        newValue: req.body,
      },
    });

    res.json(updated);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

router.get('/exchange-rates', async (_req, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    if (!settings) { res.json([]); return; }
    const rates = await prisma.exchangeRate.findMany({
      where: { companyId: settings.id },
      orderBy: { effectiveAt: 'desc' },
      take: 50,
    });
    res.json(rates);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

router.post('/exchange-rates', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    if (!settings) { res.status(404).json({ error: 'Company settings not found' }); return; }

    const rate = await prisma.exchangeRate.create({
      data: { ...req.body, companyId: settings.id, createdBy: req.user!.userId, effectiveAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'CREATE',
        entity: 'ExchangeRate',
        entityId: rate.id,
        newValue: req.body,
      },
    });

    res.status(201).json(rate);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

export default router;
