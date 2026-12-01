import { Router, Response } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { toDecimal } from '../utils/decimal';
import { AuthRequest } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate, requireAdmin);

router.post('/adjust', async (req: AuthRequest, res: Response) => {
  try {
    const { productId, newQuantity, reason, adjustmentType } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw new Error('Product not found');

      const before = toDecimal(product.stockQuantity);
      const after = toDecimal(newQuantity);
      const diff = after.minus(before);

      await tx.product.update({ where: { id: productId }, data: { stockQuantity: after.toFixed(4) } });

      await tx.stockAdjustment.create({
        data: {
          productId,
          adjustmentType,
          quantityBefore: before.toFixed(4),
          quantityAfter: after.toFixed(4),
          difference: diff.toFixed(4),
          reason,
          adjustedById: req.user!.userId,
        },
      });

      await tx.stockMovement.create({
        data: {
          productId,
          movementType: diff.greaterThan(0) ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
          quantity: diff.toFixed(4),
          balanceBefore: before.toFixed(4),
          balanceAfter: after.toFixed(4),
          notes: reason,
          createdBy: req.user!.userId,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'ADJUST',
          entity: 'Product',
          entityId: productId,
          previousValue: { stockQuantity: before.toFixed(4) },
          newValue: { stockQuantity: after.toFixed(4), reason },
        },
      });

      return tx.product.findUnique({ where: { id: productId } });
    });

    res.json(result);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

router.get('/movements', async (req, res: Response) => {
  try {
    const { productId, movementType, startDate, endDate, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const where: Record<string, unknown> = {};
    if (productId) where.productId = productId;
    if (movementType) where.movementType = movementType;
    if (startDate) where.createdAt = { gte: new Date(startDate as string) };
    if (endDate) where.createdAt = { ...(where.createdAt as object || {}), lte: new Date(endDate as string) };

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        include: { product: { select: { name: true, unit: true } } },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.stockMovement.count({ where }),
    ]);

    res.json({ movements, total });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

export default router;
