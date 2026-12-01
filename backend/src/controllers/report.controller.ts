import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { toDecimal } from '../utils/decimal';

function parseDateRange(query: Record<string, unknown>) {
  const startDate = query.startDate ? new Date(query.startDate as string) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const endDate = query.endDate ? new Date(query.endDate as string) : new Date();
  return { gte: startDate, lte: endDate };
}

export async function salesReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const range = parseDateRange(req.query);
    const { currency, saleType, groupBy = 'day' } = req.query;

    const where: Record<string, unknown> = { saleDate: range };
    if (currency) where.currency = currency;
    if (saleType) where.saleType = saleType;

    const sales = await prisma.sale.findMany({
      where,
      include: {
        cashier: { select: { firstName: true, lastName: true } },
        customer: { select: { name: true } },
        items: { include: { product: { select: { name: true } } } },
      },
      orderBy: { saleDate: 'desc' },
    });

    const summary = {
      totalSales: sales.length,
      totalRevenueLRD: sales.filter(s => s.currency === 'LRD').reduce((sum, s) => sum + toDecimal(s.total).toNumber(), 0).toFixed(2),
      totalRevenueUSD: sales.filter(s => s.currency === 'USD').reduce((sum, s) => sum + toDecimal(s.total).toNumber(), 0).toFixed(2),
      paidLRD: sales.filter(s => s.currency === 'LRD').reduce((sum, s) => sum + toDecimal(s.amountPaid).toNumber(), 0).toFixed(2),
      paidUSD: sales.filter(s => s.currency === 'USD').reduce((sum, s) => sum + toDecimal(s.amountPaid).toNumber(), 0).toFixed(2),
      creditLRD: sales.filter(s => s.currency === 'LRD' && s.isCredit).reduce((sum, s) => sum + toDecimal(s.balance).toNumber(), 0).toFixed(2),
      creditUSD: sales.filter(s => s.currency === 'USD' && s.isCredit).reduce((sum, s) => sum + toDecimal(s.balance).toNumber(), 0).toFixed(2),
    };

    res.json({ sales, summary });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function inventoryReport(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: { name: 'asc' },
    });

    const valuationLRD = products
      .filter(p => p.currency === 'LRD')
      .reduce((sum, p) => sum + toDecimal(p.stockQuantity).times(toDecimal(p.averageCost)).toNumber(), 0);
    const valuationUSD = products
      .filter(p => p.currency === 'USD')
      .reduce((sum, p) => sum + toDecimal(p.stockQuantity).times(toDecimal(p.averageCost)).toNumber(), 0);

    res.json({ products, valuationLRD: valuationLRD.toFixed(2), valuationUSD: valuationUSD.toFixed(2) });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function expenseReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const range = parseDateRange(req.query);
    const expenses = await prisma.expense.findMany({
      where: { expenseDate: range },
      include: { category: true, recordedBy: { select: { firstName: true, lastName: true } } },
      orderBy: { expenseDate: 'desc' },
    });

    const totalLRD = expenses.filter(e => e.currency === 'LRD').reduce((sum, e) => sum + toDecimal(e.amount).toNumber(), 0);
    const totalUSD = expenses.filter(e => e.currency === 'USD').reduce((sum, e) => sum + toDecimal(e.amount).toNumber(), 0);

    res.json({ expenses, totalLRD: totalLRD.toFixed(2), totalUSD: totalUSD.toFixed(2) });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function profitReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const range = parseDateRange(req.query);

    const [salesItems, expenses] = await Promise.all([
      prisma.saleItem.findMany({
        where: { sale: { saleDate: range } },
        include: { sale: { select: { currency: true, saleDate: true } } },
      }),
      prisma.expense.findMany({ where: { expenseDate: range } }),
    ]);

    // Gross profit = sum(lineTotal - costPrice * quantity)
    const grossProfitLRD = salesItems
      .filter(i => i.sale.currency === 'LRD')
      .reduce((sum, i) => sum + toDecimal(i.lineTotal).minus(toDecimal(i.costPrice).times(toDecimal(i.quantity))).toNumber(), 0);
    const grossProfitUSD = salesItems
      .filter(i => i.sale.currency === 'USD')
      .reduce((sum, i) => sum + toDecimal(i.lineTotal).minus(toDecimal(i.costPrice).times(toDecimal(i.quantity))).toNumber(), 0);

    const expLRD = expenses.filter(e => e.currency === 'LRD').reduce((sum, e) => sum + toDecimal(e.amount).toNumber(), 0);
    const expUSD = expenses.filter(e => e.currency === 'USD').reduce((sum, e) => sum + toDecimal(e.amount).toNumber(), 0);

    res.json({
      grossProfitLRD: grossProfitLRD.toFixed(2),
      grossProfitUSD: grossProfitUSD.toFixed(2),
      expensesLRD: expLRD.toFixed(2),
      expensesUSD: expUSD.toFixed(2),
      netProfitLRD: (grossProfitLRD - expLRD).toFixed(2),
      netProfitUSD: (grossProfitUSD - expUSD).toFixed(2),
    });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function koolaidReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const range = parseDateRange(req.query);

    const [purchases, productions, rawInventory] = await Promise.all([
      prisma.koolaidCartonPurchase.findMany({
        where: { purchaseDate: range },
        include: { flavour: true, supplier: true },
      }),
      prisma.koolaidProduction.findMany({
        where: { productionDate: range },
        include: { flavour: true, outputs: { include: { config: true } }, producedBy: { select: { firstName: true, lastName: true } } },
      }),
      prisma.koolaidRawInventory.findMany({ include: { flavour: true } }),
    ]);

    const totalCartons = purchases.reduce((sum, p) => sum + p.numberOfCartons, 0);
    const totalPacketsReceived = purchases.reduce((sum, p) => sum + p.totalPackets, 0);
    const totalPacketsUsed = productions.reduce((sum, p) => sum + p.packetsUsed, 0);
    const totalProductionCost = productions.reduce((sum, p) => sum + toDecimal(p.totalCost).toNumber(), 0);
    const totalDamaged = productions.reduce((sum, p) => sum + p.damagedOutput, 0);

    res.json({
      purchases,
      productions,
      rawInventory,
      summary: {
        totalCartons,
        totalPacketsReceived,
        totalPacketsUsed,
        totalProductionCost: totalProductionCost.toFixed(2),
        totalDamaged,
        batchCount: productions.length,
      },
    });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function customerDebtReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const customers = await prisma.customer.findMany({
      where: {
        OR: [
          { totalDebtLRD: { gt: 0 } },
          { totalDebtUSD: { gt: 0 } },
        ],
      },
      include: {
        sales: { where: { isCredit: true, paymentStatus: { not: 'PAID' } } },
        payments: { orderBy: { paidAt: 'desc' }, take: 5 },
      },
      orderBy: { totalDebtLRD: 'desc' },
    });

    const totalDebtLRD = customers.reduce((sum, c) => sum + toDecimal(c.totalDebtLRD).toNumber(), 0);
    const totalDebtUSD = customers.reduce((sum, c) => sum + toDecimal(c.totalDebtUSD).toNumber(), 0);

    res.json({ customers, totalDebtLRD: totalDebtLRD.toFixed(2), totalDebtUSD: totalDebtUSD.toFixed(2) });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function cashierPerformanceReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const range = parseDateRange(req.query);

    const performance = await prisma.sale.groupBy({
      by: ['cashierId'],
      where: { saleDate: range },
      _sum: { total: true },
      _count: true,
    });

    const cashierIds = performance.map(p => p.cashierId);
    const cashiers = await prisma.user.findMany({
      where: { id: { in: cashierIds } },
      select: { id: true, firstName: true, lastName: true, username: true },
    });

    const enriched = performance.map(p => ({
      ...p,
      cashier: cashiers.find(c => c.id === p.cashierId),
    }));

    res.json(enriched);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}
