import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { toDecimal } from '../utils/decimal';

function dateRange(period: string) {
  const now = new Date();
  const start = new Date();
  switch (period) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      break;
    case 'week':
      start.setDate(now.getDate() - 7);
      break;
    case 'month':
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      break;
    case 'year':
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      break;
    default:
      start.setHours(0, 0, 0, 0);
  }
  return { gte: start, lte: now };
}

export async function getDashboard(req: AuthRequest, res: Response): Promise<void> {
  try {
    const period = (req.query.period as string) || 'today';
    const range = dateRange(period);

    const [
      salesAgg,
      salesAggUSD,
      expensesAgg,
      expensesAggUSD,
      purchasesAgg,
      totalCustomerDebtLRD,
      totalCustomerDebtUSD,
      totalSupplierBalLRD,
      totalSupplierBalUSD,
      recentSales,
      lowStockCount,
      outOfStockCount,
      pendingRefunds,
      activeShifts,
      koolaidRawInv,
      topProducts,
      salesByPayment,
    ] = await Promise.all([
      prisma.sale.aggregate({ where: { saleDate: range, currency: 'LRD' }, _sum: { total: true, amountPaid: true }, _count: true }),
      prisma.sale.aggregate({ where: { saleDate: range, currency: 'USD' }, _sum: { total: true, amountPaid: true }, _count: true }),
      prisma.expense.aggregate({ where: { expenseDate: range, currency: 'LRD' }, _sum: { amount: true } }),
      prisma.expense.aggregate({ where: { expenseDate: range, currency: 'USD' }, _sum: { amount: true } }),
      prisma.purchaseItem.aggregate({
        where: { purchase: { purchaseDate: range } },
        _sum: { lineTotal: true },
      }),
      prisma.customer.aggregate({ _sum: { totalDebtLRD: true } }),
      prisma.customer.aggregate({ _sum: { totalDebtUSD: true } }),
      prisma.supplier.aggregate({ _sum: { balanceLRD: true } }),
      prisma.supplier.aggregate({ _sum: { balanceUSD: true } }),
      prisma.sale.findMany({
        where: { saleDate: range },
        include: {
          cashier: { select: { firstName: true, lastName: true } },
          customer: { select: { name: true } },
          items: { include: { product: { select: { name: true } } } },
        },
        orderBy: { saleDate: 'desc' },
        take: 10,
      }),
      prisma.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*) as count FROM "Product"
        WHERE "isActive" = true AND "stockQuantity" > 0 AND "stockQuantity" <= "minStockLevel"
      `,
      prisma.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*) as count FROM "Product"
        WHERE "isActive" = true AND "stockQuantity" <= 0
      `,
      prisma.refund.count({ where: { status: 'PENDING' } }),
      prisma.cashierShift.findMany({
        where: { status: 'OPEN' },
        include: { cashier: { select: { firstName: true, lastName: true } } },
      }),
      prisma.koolaidRawInventory.findMany({ include: { flavour: true } }),
      prisma.saleItem.groupBy({
        by: ['productId'],
        where: { sale: { saleDate: range } },
        _sum: { quantity: true, lineTotal: true },
        orderBy: { _sum: { lineTotal: 'desc' } },
        take: 5,
      }),
      prisma.sale.groupBy({
        by: ['paymentMethod', 'currency'],
        where: { saleDate: range },
        _sum: { total: true },
        _count: true,
      }),
    ]);

    // Enrich top products with names
    const topProductIds = topProducts.map(t => t.productId);
    const topProductDetails = await prisma.product.findMany({
      where: { id: { in: topProductIds } },
      select: { id: true, name: true, unit: true },
    });

    const enrichedTopProducts = topProducts.map(t => ({
      ...t,
      product: topProductDetails.find(p => p.id === t.productId),
    }));

    // Inventory valuation
    const inventoryVal = await prisma.$queryRaw<[{ lrd_value: string; usd_value: string }]>`
      SELECT
        SUM(CASE WHEN currency = 'LRD' THEN "stockQuantity" * "averageCost" ELSE 0 END) as lrd_value,
        SUM(CASE WHEN currency = 'USD' THEN "stockQuantity" * "averageCost" ELSE 0 END) as usd_value
      FROM "Product" WHERE "isActive" = true
    `;

    const salesRevenueLRD = toDecimal(salesAgg._sum.total || 0);
    const salesRevenueUSD = toDecimal(salesAggUSD._sum.total || 0);
    const expLRD = toDecimal(expensesAgg._sum.amount || 0);
    const expUSD = toDecimal(expensesAggUSD._sum.amount || 0);

    res.json({
      period,
      sales: {
        countLRD: salesAgg._count,
        countUSD: salesAggUSD._count,
        totalLRD: salesRevenueLRD.toFixed(2),
        totalUSD: salesRevenueUSD.toFixed(2),
      },
      expenses: {
        totalLRD: expLRD.toFixed(2),
        totalUSD: expUSD.toFixed(2),
      },
      netProfitLRD: salesRevenueLRD.minus(expLRD).toFixed(2),
      netProfitUSD: salesRevenueUSD.minus(expUSD).toFixed(2),
      customers: {
        totalDebtLRD: toDecimal(totalCustomerDebtLRD._sum.totalDebtLRD || 0).toFixed(2),
        totalDebtUSD: toDecimal(totalCustomerDebtUSD._sum.totalDebtUSD || 0).toFixed(2),
      },
      suppliers: {
        balanceLRD: toDecimal(totalSupplierBalLRD._sum.balanceLRD || 0).toFixed(2),
        balanceUSD: toDecimal(totalSupplierBalUSD._sum.balanceUSD || 0).toFixed(2),
      },
      inventory: {
        lowStockCount: Number(lowStockCount[0].count),
        outOfStockCount: Number(outOfStockCount[0].count),
        valuationLRD: toDecimal(inventoryVal[0]?.lrd_value || 0).toFixed(2),
        valuationUSD: toDecimal(inventoryVal[0]?.usd_value || 0).toFixed(2),
      },
      koolaid: {
        rawInventory: koolaidRawInv,
      },
      pendingRefunds,
      activeShifts,
      recentSales,
      topProducts: enrichedTopProducts,
      salesByPayment,
    });
  } catch (error) {
    logger.error('getDashboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
