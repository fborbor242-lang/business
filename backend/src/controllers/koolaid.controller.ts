import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { Decimal, toDecimal } from '../utils/decimal';
import { generateBatchNumber } from '../utils/saleNumber';

// ---- Flavours ----
export async function getFlavours(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const flavours = await prisma.koolaidFlavour.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
    res.json(flavours);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function createFlavour(req: AuthRequest, res: Response): Promise<void> {
  try {
    const flavour = await prisma.koolaidFlavour.create({ data: { name: req.body.name } });
    res.status(201).json(flavour);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

// ---- Bottle / Sachet configs ----
export async function getBottleConfigs(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const configs = await prisma.koolaidBottleConfig.findMany({ where: { isActive: true }, include: { product: true }, orderBy: { name: 'asc' } });
    res.json(configs);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function createBottleConfig(req: AuthRequest, res: Response): Promise<void> {
  try {
    const config = await prisma.koolaidBottleConfig.create({ data: req.body });
    res.status(201).json(config);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function updateBottleConfig(req: AuthRequest, res: Response): Promise<void> {
  try {
    const config = await prisma.koolaidBottleConfig.update({ where: { id: req.params.id }, data: req.body });
    res.json(config);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

// ---- Carton Purchases ----
export async function getCartonPurchases(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const purchases = await prisma.koolaidCartonPurchase.findMany({
      include: { flavour: true, supplier: true },
      orderBy: { purchaseDate: 'desc' },
    });
    res.json(purchases);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function recordCartonPurchase(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { flavourId, supplierId, numberOfCartons, packetsPerCarton, purchasePrice, currency, purchaseDate, notes } = req.body;

    const totalPackets = numberOfCartons * packetsPerCarton;

    const result = await prisma.$transaction(async (tx) => {
      const purchase = await tx.koolaidCartonPurchase.create({
        data: {
          flavourId,
          supplierId,
          numberOfCartons,
          packetsPerCarton,
          totalPackets,
          purchasePrice,
          currency,
          purchaseDate: new Date(purchaseDate),
          notes,
          createdBy: req.user!.userId,
        },
      });

      // Update raw inventory
      await tx.koolaidRawInventory.upsert({
        where: { flavourId },
        update: {
          packetsOnHand: { increment: totalPackets },
          totalReceived: { increment: totalPackets },
        },
        create: {
          flavourId,
          packetsOnHand: totalPackets,
          totalReceived: totalPackets,
          totalConsumed: 0,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'CREATE',
          entity: 'KoolaidCartonPurchase',
          entityId: purchase.id,
          newValue: { flavourId, numberOfCartons, packetsPerCarton, totalPackets, purchasePrice, currency },
        },
      });

      return purchase;
    });

    res.status(201).json(result);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

// ---- Raw Inventory ----
export async function getRawInventory(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const inventory = await prisma.koolaidRawInventory.findMany({
      include: { flavour: true },
      orderBy: { flavour: { name: 'asc' } },
    });
    res.json(inventory);
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

// ---- Production ----
export async function getProductions(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { startDate, endDate, flavourId, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: Record<string, unknown> = {};
    if (startDate) where.productionDate = { gte: new Date(startDate as string) };
    if (endDate) where.productionDate = { ...(where.productionDate as object || {}), lte: new Date(endDate as string) };
    if (flavourId) where.flavourId = flavourId;

    const [productions, total] = await Promise.all([
      prisma.koolaidProduction.findMany({
        where,
        include: {
          flavour: true,
          producedBy: { select: { firstName: true, lastName: true } },
          outputs: { include: { config: true } },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { productionDate: 'desc' },
      }),
      prisma.koolaidProduction.count({ where }),
    ]);

    res.json({ productions, total });
  } catch (e) { logger.error(e); res.status(500).json({ error: 'Internal server error' }); }
}

export async function recordProduction(req: AuthRequest, res: Response): Promise<void> {
  try {
    const {
      flavourId,
      productionDate,
      packetsUsed,
      waterQuantityL,
      waterCost,
      packagingCost,
      damagedOutput,
      notes,
      outputs, // Array of { configId, quantity }
    } = req.body as {
      flavourId: string;
      productionDate: string;
      packetsUsed: number;
      waterQuantityL?: number;
      waterCost?: number;
      packagingCost?: number;
      damagedOutput?: number;
      notes?: string;
      outputs: Array<{ configId: string; quantity: number }>;
    };

    if (!outputs || outputs.length === 0) {
      res.status(400).json({ error: 'Production must have at least one output' });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      // Check raw inventory
      const rawInv = await tx.koolaidRawInventory.findUnique({ where: { flavourId } });
      if (!rawInv || rawInv.packetsOnHand < packetsUsed) {
        throw new Error(`Insufficient powder packets. Available: ${rawInv?.packetsOnHand || 0}, Required: ${packetsUsed}`);
      }

      const batchNumber = await generateBatchNumber();
      const totalCost = toDecimal(waterCost || 0).plus(toDecimal(packagingCost || 0));

      const production = await tx.koolaidProduction.create({
        data: {
          batchNumber,
          flavourId,
          productionDate: new Date(productionDate),
          packetsUsed,
          waterQuantityL: waterQuantityL ? String(waterQuantityL) : null,
          waterCost: waterCost ? String(waterCost) : null,
          packagingCost: packagingCost ? String(packagingCost) : null,
          totalCost: totalCost.toFixed(4),
          damagedOutput: damagedOutput || 0,
          notes,
          producedById: req.user!.userId,
          outputs: {
            create: outputs.map(o => ({
              configId: o.configId,
              quantity: o.quantity,
            })),
          },
        },
        include: {
          outputs: { include: { config: { include: { product: true } } } },
          flavour: true,
        },
      });

      // Deduct raw packets
      await tx.koolaidRawInventory.update({
        where: { flavourId },
        data: {
          packetsOnHand: { decrement: packetsUsed },
          totalConsumed: { increment: packetsUsed },
        },
      });

      // Add finished product stock for each output
      const totalUnits = outputs.reduce((sum, o) => sum + o.quantity, 0);
      const unitCost = totalUnits > 0 ? totalCost.div(totalUnits) : new Decimal(0);

      for (const output of production.outputs) {
        if (output.config.productId) {
          const finishedProduct = await tx.product.findUnique({
            where: { id: output.config.productId },
            select: { stockQuantity: true, averageCost: true },
          });
          if (finishedProduct) {
            const existingQty = toDecimal(finishedProduct.stockQuantity);
            const existingCost = toDecimal(finishedProduct.averageCost);
            const newQty = toDecimal(output.quantity);
            const newAvgCost = existingQty.plus(newQty).isZero()
              ? existingCost
              : existingQty.times(existingCost).plus(newQty.times(unitCost)).div(existingQty.plus(newQty));

            const newStock = existingQty.plus(newQty);
            await tx.product.update({
              where: { id: output.config.productId },
              data: {
                stockQuantity: newStock.toFixed(4),
                averageCost: newAvgCost.toFixed(4),
              },
            });

            await tx.stockMovement.create({
              data: {
                productId: output.config.productId,
                movementType: 'PRODUCTION_OUTPUT',
                quantity: newQty.toFixed(4),
                balanceBefore: existingQty.toFixed(4),
                balanceAfter: newStock.toFixed(4),
                unitCost: unitCost.toFixed(4),
                referenceType: 'KoolaidProduction',
                referenceId: production.id,
                createdBy: req.user!.userId,
              },
            });
          }
        }
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'CREATE',
          entity: 'KoolaidProduction',
          entityId: production.id,
          newValue: { batchNumber, flavourId, packetsUsed, totalCost: totalCost.toFixed(2) },
        },
      });

      return production;
    });

    res.status(201).json(result);
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes('Insufficient')) {
      res.status(400).json({ error: error.message });
      return;
    }
    logger.error('recordProduction error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
