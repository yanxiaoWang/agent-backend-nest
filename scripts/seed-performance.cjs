const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: './.env' });

const prisma = new PrismaClient();

async function seed() {
  let testUserId = 'test-user-1';
  
  const existingUser = await prisma.user.findFirst({ where: { id: testUserId } });
  if (!existingUser) {
    console.log('Creating test user...');
    const user = await prisma.user.create({
      data: {
        id: testUserId,
        email: 'test@example.com',
        password: 'hashed-password',
        name: '测试用户',
      },
    });
    console.log('Created test user:', user.id);
  }

  const stores = await prisma.store.findMany({ take: 5 });
  
  if (stores.length === 0) {
    console.log('No stores found. Creating a test store...');
    const testStore = await prisma.store.create({
      data: {
        id: 'test-store-1',
        name: '阳光大酒店',
        type: 'HOTEL',
        industry: '酒店',
        ownerId: testUserId,
      },
    });
    stores.push(testStore);
    console.log('Created test store:', testStore.name);
  }

  const today = new Date();
  
  for (const store of stores) {
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      const existing = await prisma.storePerformance.findFirst({
        where: { 
          storeId: store.id, 
          date: { 
            gte: new Date(date.getFullYear(), date.getMonth(), date.getDate()), 
            lt: new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1) 
          } 
        },
      });
      
      if (existing) {
        console.log(`Performance data already exists for ${store.name} on ${date}`);
        continue;
      }

      const revenue = Math.floor(100000 + Math.random() * 150000);
      const orders = Math.floor(200 + Math.random() * 300);
      const avgOrderValue = parseFloat((revenue / orders).toFixed(2));
      const customerCount = Math.floor(150 + Math.random() * 200);
      const conversionRate = parseFloat((0.2 + Math.random() * 0.15).toFixed(4));
      const products = ['奶茶', '咖啡', '甜点', '早餐', '午餐', '晚餐', '客房服务'];
      const shuffled = products.sort(() => 0.5 - Math.random());
      const topProducts = shuffled.slice(0, 3);

      await prisma.storePerformance.create({
        data: {
          storeId: store.id,
          date: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
          revenue,
          orders,
          avgOrderValue,
          customerCount,
          conversionRate,
          topProducts,
          channelData: {
            meituan: Math.floor(revenue * 0.3),
            ctrip: Math.floor(revenue * 0.25),
            direct: Math.floor(revenue * 0.35),
            other: Math.floor(revenue * 0.1),
          },
        },
      });

      console.log(`Created performance data for ${store.name} on ${date.toLocaleDateString()}: ¥${revenue}`);
    }
  }

  console.log('Seeding completed!');
  await prisma.$disconnect();
}

seed().catch(console.error);