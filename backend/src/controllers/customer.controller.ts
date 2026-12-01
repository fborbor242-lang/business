import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { toDecimal } from '../utils/decimal';

export async function getCustomers(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { search, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const where: Record<string, unknown> = { isActive: true };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }
    const [customers, total] = await Promise.all([
      prisma.customer.findMany({ where, skip, take: parseInt(limit as string), orderBy: { name: 'asc' } }),
      prisma.customer.count({ where }),
    ]);
    res.json({ customers, total });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function getCustomerById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        sales: { orderBy: { saleDate: 'desc' }, take: 20 },
        payments: { orderBy: { paidAt: 'desc' }, take: 20 },
      },
    });
    if (!customer) { res.status(404).json({ error: 'Customer not found' }); return; }
    res.json(customer);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function createCustomer(req: AuthRequest, res: Response): Promise<void> {
  try {
    const customer = await prisma.customer.create({ data: req.body });
    res.status(201).json(customer);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function updateCustomer(req: AuthRequest, res: Response): Promise<void> {
  try {
    const customer = await prisma.customer.update({ where: { id: req.params.id }, data: req.body });
    res.json(customer);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function recordDebtPayment(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { customerId, saleId, amount, currency, paymentMethod, notes } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.debtPayment.create({
        data: {
          customerId,
          saleId,
          amount: String(amount),
          currency,
          paymentMethod,
          notes,
          receivedBy: req.user!.userId,
        },
      });

      // Update customer balance
      const paidField = currency === 'USD' ? 'totalPaidUSD' : 'totalPaidLRD';
      const debtField = currency === 'USD' ? 'totalDebtUSD' : 'totalDebtLRD';
      await tx.customer.update({
        where: { id: customerId },
        data: {
          [paidField]: { increment: toDecimal(amount).toNumber() },
          [debtField]: { decrement: toDecimal(amount).toNumber() },
        },
      });

      // Update sale balance if linked
      if (saleId) {
        const sale = await tx.sale.findUnique({ where: { id: saleId } });
        if (sale) {
          const newAmountPaid = toDecimal(sale.amountPaid).plus(toDecimal(amount));
          const newBalance = toDecimal(sale.balance).minus(toDecimal(amount));
          const paymentStatus = newBalance.lessThanOrEqualTo(0) ? 'PAID' : 'PARTIAL';
          await tx.sale.update({
            where: { id: saleId },
            data: {
              amountPaid: newAmountPaid.toFixed(4),
              balance: newBalance.lessThan(0) ? '0' : newBalance.toFixed(4),
              paymentStatus,
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'CREATE',
          entity: 'DebtPayment',
          entityId: payment.id,
          newValue: { customerId, amount, currency, saleId },
        },
      });

      return payment;
    });

    res.status(201).json(result);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}
