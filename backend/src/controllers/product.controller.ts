import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { Decimal, calculateWeightedAverage } from '../utils/decimal';

export async function getProducts(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { categoryId, productType, lowStock, search, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: Record<string, unknown> = { isActive: true };
    if (categoryId) where.categoryId = categoryId;
    if (productType) where.productType = productType;
    if (lowStock === 'true') {
      where.stockQuantity = { lte: prisma.product.fields.minStockLevel };
    }
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { code: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        skip,
        take: parseInt(limit as string),
        orderBy: { name: 'asc' },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({ products, total, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (error) {
    logger.error('getProducts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getProductById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { category: true },
    });
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json(product);
  } catch (error) {
    logger.error('getProductById error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function createProduct(req: AuthRequest, res: Response): Promise<void> {
  try {
    const data = req.body;

    if (data.code) {
      const existing = await prisma.product.findUnique({ where: { code: data.code } });
      if (existing) {
        res.status(409).json({ error: 'Product code already in use' });
        return;
      }
    }

    const product = await prisma.product.create({ data });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'CREATE',
        entity: 'Product',
        entityId: product.id,
        newValue: data,
      },
    });

    res.status(201).json(product);
  } catch (error) {
    logger.error('createProduct error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateProduct(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const product = await prisma.product.update({ where: { id }, data: req.body });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'UPDATE',
        entity: 'Product',
        entityId: id,
        previousValue: {
          name: existing.name,
          retailPrice: existing.retailPrice.toString(),
          wholesalePrice: existing.wholesalePrice.toString(),
          purchasePrice: existing.purchasePrice.toString(),
        },
        newValue: req.body,
      },
    });

    res.json(product);
  } catch (error) {
    logger.error('updateProduct error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getLowStockProducts(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const products = await prisma.$queryRaw`
      SELECT p.*, c.name as "categoryName"
      FROM "Product" p
      LEFT JOIN "Category" c ON p."categoryId" = c.id
      WHERE p."isActive" = true AND p."stockQuantity" <= p."minStockLevel"
      ORDER BY (p."stockQuantity" - p."minStockLevel") ASC
    `;
    res.json(products);
  } catch (error) {
    logger.error('getLowStockProducts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getProductStockMovements(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where: { productId: id },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.stockMovement.count({ where: { productId: id } }),
    ]);

    res.json({ movements, total });
  } catch (error) {
    logger.error('getProductStockMovements error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
