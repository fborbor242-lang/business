/**
 * Development seed — creates a default admin and sample data.
 * DO NOT run in production. Use /api/auth/setup-admin for production.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Company settings
  const settings = await prisma.companySettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      businessName: 'Hamazalo Enterprise',
      location: 'Neezoe Chinese Cold Storage Junction',
      phone: '+231886369536',
      country: 'Liberia',
      currency: 'LRD',
      secondaryCurrency: 'USD',
    },
  });

  // Exchange rate
  await prisma.exchangeRate.create({
    data: {
      fromCurrency: 'USD',
      toCurrency: 'LRD',
      rate: '196.0000',
      createdBy: 'seed',
      companyId: settings.id,
    },
  });

  // Expense categories
  const expCategories = ['Transport', 'Electricity', 'Rent', 'Packaging', 'Labour', 'Maintenance', 'Other'];
  for (const name of expCategories) {
    await prisma.expenseCategory.upsert({ where: { name }, update: {}, create: { name } });
  }

  // Product categories
  const categories = [
    { name: 'Water' },
    { name: 'Kool-Aid Bottles' },
    { name: 'Kool-Aid Sachets' },
    { name: 'Raw Materials' },
    { name: 'Other Beverages' },
    { name: 'Snacks' },
  ];
  const createdCats: Record<string, string> = {};
  for (const cat of categories) {
    const c = await prisma.category.upsert({ where: { name: cat.name }, update: {}, create: cat });
    createdCats[cat.name] = c.id;
  }

  // Admin user
  const passwordHash = await bcrypt.hash('Admin@1234', 12);
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@hamazalo.com',
      passwordHash,
      role: 'ADMIN',
      firstName: 'System',
      lastName: 'Administrator',
    },
  });

  // Cashier user
  const cashierHash = await bcrypt.hash('Cashier@1234', 12);
  await prisma.user.upsert({
    where: { username: 'cashier1' },
    update: {},
    create: {
      username: 'cashier1',
      email: 'cashier1@hamazalo.com',
      passwordHash: cashierHash,
      role: 'CASHIER',
      firstName: 'Jane',
      lastName: 'Doe',
    },
  });

  // Water product
  await prisma.product.upsert({
    where: { code: 'WATER-001' },
    update: {},
    create: {
      name: 'Drinking Water',
      code: 'WATER-001',
      productType: 'WATER',
      categoryId: createdCats['Water'],
      isWater: true,
      plasticPrice: '5.00',
      coldSackPrice: '80.00',
      hotSackPrice: '70.00',
      plasticsPerSack: 20,
      retailPrice: '5.00',
      wholesalePrice: '70.00',
      purchasePrice: '50.00',
      stockQuantity: '500',
      minStockLevel: '50',
      unit: 'plastic',
      currency: 'LRD',
    },
  });

  // Kool-Aid flavours
  const flavours = ['Tropical Punch', 'Cherry', 'Grape', 'Lemon-Lime', 'Orange'];
  const createdFlavours: Record<string, string> = {};
  for (const name of flavours) {
    const f = await prisma.koolaidFlavour.upsert({ where: { name }, update: {}, create: { name } });
    createdFlavours[name] = f.id;
  }

  // Sample supplier
  const supplier = await prisma.supplier.create({
    data: {
      name: 'Monrovia Beverages Ltd',
      phone: '+231555000001',
      address: 'Monrovia, Liberia',
    },
  });

  // Sample Kool-Aid bottle config
  const bottleConfig = await prisma.koolaidBottleConfig.create({
    data: {
      name: '500ml Bottle',
      type: 'BOTTLE',
      size: '500ml',
      retailPrice: '50.00',
      wholesalePrice: '40.00',
      currency: 'LRD',
    },
  });

  const sachetConfig = await prisma.koolaidBottleConfig.create({
    data: {
      name: 'Small Sachet',
      type: 'SACHET',
      size: '100ml',
      retailPrice: '5.00',
      wholesalePrice: '4.00',
      currency: 'LRD',
    },
  });

  console.log('✅ Seed completed successfully!');
  console.log('');
  console.log('Default credentials (CHANGE IN PRODUCTION):');
  console.log('  Admin:   admin / Admin@1234');
  console.log('  Cashier: cashier1 / Cashier@1234');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
