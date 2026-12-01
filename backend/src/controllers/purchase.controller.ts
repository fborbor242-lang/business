import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { toDecimal, calculateWeightedAverage } from '../utils/decimal';
import { generatePurchaseNumber } from '../utils/saleNumber';

export async function getPurchases(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { page = '1', limit = '50', supplierId, status } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const where: Record<string, unknown> = {};
    if (supplierId) where.supplierId = supplierId;
    if (status) where.status = status;

    const [purchases, total] = await Promise.all([
      prisma.purchase.findMany({
        where,
        include: { supplier: true, items: { include: { product: true } }, createdBy: { select: { firstName: true, lastName: true } } },
        skip,
        take: parseInt(limit as string),
        orderBy: { purchaseDate: 'desc' },
      }),
      prisma.purchase.count({ where }),
    ]);
    res.json({ purchases, total });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function createPurchase(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { supplierId, currency, purchaseDate, expectedDate, notes, items } = req.body as {
      supplierId?: string;
      currency: string;
      purchaseDate: string;
      expectedDate?: string;
      notes?: string;
      items: Array<{ productId: string; orderedQty: number; unitCost: number }>;
    };

    const subtotal = items.reduce((sum, i) => sum + i.orderedQty * i.unitCost, 0);
    const purchaseNumber = await generatePurchaseNumber();

    const purchase = await prisma.purchase.create({
      data: {
        purchaseNumber,
        supplierId,
        currency: currency as 'LRD' | 'USD',
        subtotal: String(subtotal),
        total: String(subtotal),
        purchaseDate: new Date(purchaseDate),
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        notes,
        createdById: req.user!.userId,
        items: {
          create: items.map(i => ({
            productId: i.productId,
            orderedQty: String(i.orderedQty),
            unitCost: String(i.unitCost),
            lineTotal: String(i.orderedQty * i.unitCost),
          })),
        },
      },
      include: { items: { include: { product: true } }, supplier: true },
    });

    res.status(201).json(purchase);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function receivePurchase(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { receivedItems } = req.body as {
      receivedItems: Array<{ itemId: string; receivedQty: number }>;
    };

    const result = await prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.findUnique({
        where: { id },
        include: { items: { include: { product: true } } },
      });
      if (!purchase) throw new Error('Purchase not found');

      for (const received of receivedItems) {
        const item = purchase.items.find(i => i.id === received.itemId);
        if (!item) continue;

        const newReceivedQty = toDecimal(item.receivedQty).plus(toDecimal(received.receivedQty));
        await tx.purchaseItem.update({
          where: { id: item.id },
          data: { receivedQty: newReceivedQty.toFixed(4) },
        });

        // Update product stock and weighted average cost
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { stockQuantity: true, averageCost: true },
        });
        if (product) {
          const existingQty = toDecimal(product.stockQuantity);
          const existingCost = toDecimal(product.averageCost);
          const newQty = toDecimal(received.receivedQty);
          const newCost = toDecimal(item.unitCost);
          const newAvgCost = calculateWeightedAverage(existingQty, existingCost, newQty, newCost);
          const newStock = existingQty.plus(newQty);

          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: newStock.toFixed(4),
              averageCost: newAvgCost.toFixed(4),
              purchasePrice: newCost.toFixed(4),
            },
          });

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              movementType: 'PURCHASE_RECEIVED',
              quantity: newQty.toFixed(4),
              balanceBefore: existingQty.toFixed(4),
              balanceAfter: newStock.toFixed(4),
              unitCost: newCost.toFixed(4),
              referenceType: 'Purchase',
              referenceId: id,
              createdBy: req.user!.userId,
            },
          });
        }
      }

      // Update purchase status
      const updatedPurchase = await tx.purchase.findUnique({
        where: { id },
        include: { items: true },
      });
      if (updatedPurchase) {
        const allReceived = updatedPurchase.items.every(i =>
          toDecimal(i.receivedQty).greaterThanOrEqualTo(toDecimal(i.orderedQty))
        );
        const anyReceived = updatedPurchase.items.some(i =>
          toDecimal(i.receivedQty).greaterThan(0)
        );
        const status = allReceived ? 'RECEIVED' : anyReceived ? 'PARTIAL' : 'ORDERED';
        await tx.purchase.update({
          where: { id },
          data: { status, receivedDate: allReceived ? new Date() : undefined },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'UPDATE',
          entity: 'Purchase',
          entityId: id,
          newValue: { action: 'goods_received', receivedItems },
        },
      });

      return tx.purchase.findUnique({ where: { id }, include: { items: { include: { product: true } } } });
    });

    res.json(result);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}
