import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { toDecimal } from '../utils/decimal';
import { generateRefundNumber } from '../utils/saleNumber';

export async function getRefunds(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { status, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const [refunds, total] = await Promise.all([
      prisma.refund.findMany({
        where,
        include: {
          sale: { select: { saleNumber: true } },
          approvedBy: { select: { firstName: true, lastName: true } },
          items: true,
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { requestedAt: 'desc' },
      }),
      prisma.refund.count({ where }),
    ]);
    res.json({ refunds, total });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function requestRefund(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { saleId, reason, refundAmount, currency, paymentMethod, isResellable, notes, items } = req.body as {
      saleId: string;
      reason: string;
      refundAmount: number;
      currency: string;
      paymentMethod?: string;
      isResellable?: boolean;
      notes?: string;
      items: Array<{ saleItemId: string; quantity: number; unitPrice: number }>;
    };

    // Validate sale exists
    const sale = await prisma.sale.findUnique({ where: { id: saleId } });
    if (!sale) {
      res.status(404).json({ error: 'Sale not found' });
      return;
    }

    // Validate refund amount doesn't exceed sale total minus existing refunds
    const existingRefunds = await prisma.refund.aggregate({
      where: { saleId, status: 'APPROVED' },
      _sum: { refundAmount: true },
    });
    const alreadyRefunded = toDecimal(existingRefunds._sum.refundAmount || 0);
    const remaining = toDecimal(sale.total).minus(alreadyRefunded);

    if (toDecimal(refundAmount).greaterThan(remaining)) {
      res.status(400).json({ error: `Refund amount exceeds remaining refundable amount of ${remaining.toFixed(2)}` });
      return;
    }

    const refundNumber = await generateRefundNumber();
    const refund = await prisma.refund.create({
      data: {
        refundNumber,
        saleId,
        requestedById: req.user!.userId,
        reason,
        refundAmount: String(refundAmount),
        currency: currency as 'LRD' | 'USD',
        paymentMethod: paymentMethod as 'CASH' | 'MOBILE_MONEY' | undefined,
        isResellable: isResellable || false,
        notes,
        items: {
          create: items.map(i => ({
            saleItemId: i.saleItemId,
            quantity: String(i.quantity),
            unitPrice: String(i.unitPrice),
            lineTotal: String(i.quantity * i.unitPrice),
          })),
        },
      },
      include: { items: true },
    });

    res.status(201).json(refund);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function reviewRefund(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { action, notes } = req.body as { action: 'APPROVE' | 'REJECT'; notes?: string };

    const refund = await prisma.refund.findUnique({
      where: { id },
      include: { items: true, sale: true },
    });
    if (!refund) { res.status(404).json({ error: 'Refund not found' }); return; }
    if (refund.status !== 'PENDING') {
      res.status(400).json({ error: 'Refund has already been reviewed' });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
      const updated = await tx.refund.update({
        where: { id },
        data: {
          status: newStatus as 'APPROVED' | 'REJECTED',
          approvedById: req.user!.userId,
          reviewedAt: new Date(),
          notes: notes || refund.notes,
        },
      });

      if (action === 'APPROVE') {
        // Restock if resellable
        if (refund.isResellable) {
          for (const item of refund.items) {
            const saleItem = await tx.saleItem.findUnique({
              where: { id: item.saleItemId },
              include: { product: true },
            });
            if (saleItem) {
              const currentStock = toDecimal(saleItem.product.stockQuantity);
              const returnQty = toDecimal(item.quantity);
              const newStock = currentStock.plus(returnQty);
              await tx.product.update({
                where: { id: saleItem.productId },
                data: { stockQuantity: newStock.toFixed(4) },
              });
              await tx.stockMovement.create({
                data: {
                  productId: saleItem.productId,
                  movementType: 'SALE_REFUND',
                  quantity: returnQty.toFixed(4),
                  balanceBefore: currentStock.toFixed(4),
                  balanceAfter: newStock.toFixed(4),
                  referenceType: 'Refund',
                  referenceId: id,
                  createdBy: req.user!.userId,
                },
              });
            }
          }
        }
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: action === 'APPROVE' ? 'APPROVE' : 'REJECT',
          entity: 'Refund',
          entityId: id,
          newValue: { action, notes },
        },
      });

      return updated;
    });

    res.json(result);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}
