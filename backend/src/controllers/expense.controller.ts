import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';

export async function getExpenses(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { startDate, endDate, categoryId, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const where: Record<string, unknown> = {};
    if (startDate) where.expenseDate = { gte: new Date(startDate as string) };
    if (endDate) where.expenseDate = { ...(where.expenseDate as object || {}), lte: new Date(endDate as string) };
    if (categoryId) where.categoryId = categoryId;

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        include: { category: true, recordedBy: { select: { firstName: true, lastName: true } } },
        skip,
        take: parseInt(limit as string),
        orderBy: { expenseDate: 'desc' },
      }),
      prisma.expense.count({ where }),
    ]);
    res.json({ expenses, total });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function createExpense(req: AuthRequest, res: Response): Promise<void> {
  try {
    const expense = await prisma.expense.create({
      data: { ...req.body, recordedById: req.user!.userId, expenseDate: new Date(req.body.expenseDate) },
      include: { category: true },
    });
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'CREATE',
        entity: 'Expense',
        entityId: expense.id,
        newValue: req.body,
      },
    });
    res.status(201).json(expense);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function getExpenseCategories(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const categories = await prisma.expenseCategory.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
    res.json(categories);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function createExpenseCategory(req: AuthRequest, res: Response): Promise<void> {
  try {
    const category = await prisma.expenseCategory.create({ data: req.body });
    res.status(201).json(category);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}
