import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { Decimal, toDecimal, calculateWeightedAverage } from '../utils/decimal';
import { generateSaleNumber } from '../utils/saleNumber';

interface SaleItemInput {
  productId: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountAmount?: number;
  saleType?: string;
  waterTemperature?: string;
}

export async function createSale(req: AuthRequest, res: Response): Promise<void> {
  try {
    const {
      customerId,
      saleType,
      currency,
      paymentMethod,
      amountPaid,
      isCredit,
      discountAmount,
      taxAmount,
      items,
      notes,
      shiftId,
    } = req.body as {
      customerId?: string;
      saleType: string;
      currency: string;
      paymentMethod: string;
      amountPaid: number;
      isCredit?: boolean;
      discountAmount?: number;
      taxAmount?: number;
      items: SaleItemInput[];
      notes?: string;
      shiftId?: string;
    };

    if (!items || items.length === 0) {
      res.status(400).json({ error: 'Sale must have at least one item' });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      // Validate and calculate totals
      let subtotal = new Decimal(0);
      const enrichedItems: Array<SaleItemInput & { product: { stockQuantity: Decimal; averageCost: Decimal; allowNegativeStock: boolean; name: string; isWater: boolean; plasticsPerSack?: number | null }; lineTotal: Decimal }> = [];

      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) throw new Error(`Product ${item.productId} not found`);

        const qty = toDecimal(item.quantity);
        const price = toDecimal(item.unitPrice);
        const discount = toDecimal(item.discountAmount || 0);
        const lineTotal = qty.times(price).minus(discount);

        // For water sack sales, deduct plasticsPerSack from stock per sack
        let deductQty = qty;
        if (product.isWater && item.unit === 'SACK' && product.plasticsPerSack) {
          deductQty = qty.times(product.plasticsPerSack);
        }

        // Check stock
        if (!product.allowNegativeStock) {
          const currentStock = toDecimal(product.stockQuantity);
          if (currentStock.lessThan(deductQty)) {
            throw new Error(`Insufficient stock for ${product.name}. Available: ${currentStock.toFixed(2)}, Required: ${deductQty.toFixed(2)}`);
          }
        }

        subtotal = subtotal.plus(lineTotal);
        enrichedItems.push({
          ...item,
          product: {
            stockQuantity: toDecimal(product.stockQuantity),
            averageCost: toDecimal(product.averageCost),
            allowNegativeStock: product.allowNegativeStock,
            name: product.name,
            isWater: product.isWater,
            plasticsPerSack: product.plasticsPerSack,
          },
          lineTotal,
        });
      }

      const disc = toDecimal(discountAmount || 0);
      const tax = toDecimal(taxAmount || 0);
      const total = subtotal.minus(disc).plus(tax);
      const paid = toDecimal(amountPaid || 0);
      const balance = total.minus(paid);

      let paymentStatus: string;
      if (isCredit && balance.greaterThan(0)) {
        paymentStatus = 'PARTIAL';
      } else if (balance.greaterThan(0)) {
        paymentStatus = 'PARTIAL';
      } else {
        paymentStatus = 'PAID';
      }

      const saleNumber = await generateSaleNumber();

      const sale = await tx.sale.create({
        data: {
          saleNumber,
          customerId,
          cashierId: req.user!.userId,
          shiftId,
          saleType: saleType as 'RETAIL' | 'WHOLESALE',
          currency: currency as 'LRD' | 'USD',
          subtotal: subtotal.toFixed(4),
          discountAmount: disc.toFixed(4),
          taxAmount: tax.toFixed(4),
          total: total.toFixed(4),
          amountPaid: paid.toFixed(4),
          balance: balance.lessThan(0) ? '0' : balance.toFixed(4),
          paymentMethod: paymentMethod as 'CASH' | 'MOBILE_MONEY',
          paymentStatus: paymentStatus as 'PAID' | 'PARTIAL',
          isCredit: isCredit || balance.greaterThan(0),
          notes,
          items: {
            create: enrichedItems.map(item => ({
              productId: item.productId,
              quantity: toDecimal(item.quantity).toFixed(4),
              unit: item.unit,
              unitPrice: toDecimal(item.unitPrice).toFixed(4),
              costPrice: item.product.averageCost.toFixed(4),
              discountAmount: toDecimal(item.discountAmount || 0).toFixed(4),
              lineTotal: item.lineTotal.toFixed(4),
              saleType: (item.saleType || saleType) as 'RETAIL' | 'WHOLESALE',
              waterTemperature: item.waterTemperature as 'COLD' | 'HOT' | undefined,
            })),
          },
        },
        include: { items: true, customer: true, cashier: { select: { firstName: true, lastName: true, username: true } } },
      });

      // Deduct stock and record movements
      for (const item of enrichedItems) {
        let deductQty = toDecimal(item.quantity);
        if (item.product.isWater && item.unit === 'SACK' && item.product.plasticsPerSack) {
          deductQty = deductQty.times(item.product.plasticsPerSack);
        }

        const currentStock = toDecimal(
          (await tx.product.findUnique({ where: { id: item.productId }, select: { stockQuantity: true } }))!.stockQuantity
        );
        const newStock = currentStock.minus(deductQty);

        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: newStock.toFixed(4) },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            movementType: 'SALE',
            quantity: deductQty.negated().toFixed(4),
            balanceBefore: currentStock.toFixed(4),
            balanceAfter: newStock.toFixed(4),
            unitCost: item.product.averageCost.toFixed(4),
            referenceType: 'Sale',
            referenceId: sale.id,
            createdBy: req.user!.userId,
          },
        });
      }

      // Update customer debt if credit sale
      if (customerId && balance.greaterThan(0)) {
        const customer = await tx.customer.findUnique({ where: { id: customerId } });
        if (customer) {
          const debtField = currency === 'USD' ? 'totalDebtUSD' : 'totalDebtLRD';
          await tx.customer.update({
            where: { id: customerId },
            data: { [debtField]: { increment: balance.toNumber() } },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'CREATE',
          entity: 'Sale',
          entityId: sale.id,
          newValue: { saleNumber, total: total.toFixed(2), currency, items: items.length },
        },
      });

      return sale;
    });

    res.status(201).json(result);
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes('Insufficient stock')) {
      res.status(400).json({ error: error.message });
      return;
    }
    logger.error('createSale error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getSales(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { startDate, endDate, cashierId, saleType, paymentStatus, page = '1', limit = '50', search } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: Record<string, unknown> = {};
    if (startDate) where.saleDate = { gte: new Date(startDate as string) };
    if (endDate) where.saleDate = { ...(where.saleDate as object || {}), lte: new Date(endDate as string) };
    if (cashierId) where.cashierId = cashierId;
    if (saleType) where.saleType = saleType;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    // Cashiers can only see their own sales
    if (req.user!.role === 'CASHIER') where.cashierId = req.user!.userId;
    if (search) where.saleNumber = { contains: search, mode: 'insensitive' };

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          cashier: { select: { firstName: true, lastName: true, username: true } },
          customer: { select: { name: true, phone: true } },
          items: { include: { product: { select: { name: true, unit: true } } } },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { saleDate: 'desc' },
      }),
      prisma.sale.count({ where }),
    ]);

    res.json({ sales, total, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (error) {
    logger.error('getSales error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getSaleById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const sale = await prisma.sale.findUnique({
      where: { id: req.params.id },
      include: {
        cashier: { select: { firstName: true, lastName: true, username: true } },
        customer: true,
        items: { include: { product: true } },
        refunds: true,
      },
    });
    if (!sale) {
      res.status(404).json({ error: 'Sale not found' });
      return;
    }
    // Cashiers can only view their own sales
    if (req.user!.role === 'CASHIER' && sale.cashierId !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }
    res.json(sale);
  } catch (error) {
    logger.error('getSaleById error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
