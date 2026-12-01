import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { toDecimal } from '../utils/decimal';

export async function getShifts(req: AuthRequest, res: Response): Promise<void> {
  try {
    const where: Record<string, unknown> = {};
    if (req.user!.role === 'CASHIER') where.cashierId = req.user!.userId;

    const shifts = await prisma.cashierShift.findMany({
      where,
      include: { cashier: { select: { firstName: true, lastName: true, username: true } } },
      orderBy: { openedAt: 'desc' },
      take: 50,
    });
    res.json(shifts);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function openShift(req: AuthRequest, res: Response): Promise<void> {
  try {
    // Check no open shift for this cashier
    const existingOpen = await prisma.cashierShift.findFirst({
      where: { cashierId: req.user!.userId, status: 'OPEN' },
    });
    if (existingOpen) {
      res.status(409).json({ error: 'You already have an open shift', shiftId: existingOpen.id });
      return;
    }

    const { openingCashLRD = 0, openingCashUSD = 0 } = req.body;
    const shift = await prisma.cashierShift.create({
      data: {
        cashierId: req.user!.userId,
        openingCashLRD: String(openingCashLRD),
        openingCashUSD: String(openingCashUSD),
      },
    });
    res.status(201).json(shift);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function closeShift(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { actualClosingLRD, actualClosingUSD, notes } = req.body;

    const shift = await prisma.cashierShift.findUnique({ where: { id } });
    if (!shift) { res.status(404).json({ error: 'Shift not found' }); return; }
    if (shift.cashierId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      res.status(403).json({ error: 'Access denied' }); return;
    }
    if (shift.status !== 'OPEN') {
      res.status(400).json({ error: 'Shift is already closed' }); return;
    }

    // Calculate actual totals from sales in this shift
    const sales = await prisma.sale.findMany({
      where: { shiftId: id },
    });

    let cashSalesLRD = toDecimal(0), cashSalesUSD = toDecimal(0);
    let mobileMoneyLRD = toDecimal(0), mobileMoneyUSD = toDecimal(0);

    for (const sale of sales) {
      const paid = toDecimal(sale.amountPaid);
      if (sale.currency === 'LRD') {
        if (sale.paymentMethod === 'CASH') cashSalesLRD = cashSalesLRD.plus(paid);
        else mobileMoneyLRD = mobileMoneyLRD.plus(paid);
      } else {
        if (sale.paymentMethod === 'CASH') cashSalesUSD = cashSalesUSD.plus(paid);
        else mobileMoneyUSD = mobileMoneyUSD.plus(paid);
      }
    }

    const expectedLRD = toDecimal(shift.openingCashLRD).plus(cashSalesLRD);
    const expectedUSD = toDecimal(shift.openingCashUSD).plus(cashSalesUSD);
    const actualLRD = toDecimal(actualClosingLRD || 0);
    const actualUSD = toDecimal(actualClosingUSD || 0);

    const updated = await prisma.cashierShift.update({
      where: { id },
      data: {
        status: 'CLOSED',
        closedAt: new Date(),
        cashSalesLRD: cashSalesLRD.toFixed(4),
        cashSalesUSD: cashSalesUSD.toFixed(4),
        mobileMoneyLRD: mobileMoneyLRD.toFixed(4),
        mobileMoneyUSD: mobileMoneyUSD.toFixed(4),
        expectedClosingLRD: expectedLRD.toFixed(4),
        expectedClosingUSD: expectedUSD.toFixed(4),
        actualClosingLRD: actualLRD.toFixed(4),
        actualClosingUSD: actualUSD.toFixed(4),
        differenceLRD: actualLRD.minus(expectedLRD).toFixed(4),
        differenceUSD: actualUSD.minus(expectedUSD).toFixed(4),
        notes,
      },
    });

    res.json(updated);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function reviewShift(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const shift = await prisma.cashierShift.update({
      where: { id },
      data: { status: 'REVIEWED', reviewedAt: new Date(), reviewedById: req.user!.userId },
    });
    res.json(shift);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}
