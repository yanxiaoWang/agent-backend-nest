const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: './.env' });
const { hashPassword } = require('@agent/core');

const prisma = new PrismaClient();

async function seed() {
  try {
    const hashedPassword = await hashPassword('password');
    
    const merchant = await prisma.user.create({
      data: {
        id: 'merchant-1',
        email: 'merchant@example.com',
        password: hashedPassword,
        name: '阳光酒店集团',
        role: 'STORE_ADMIN',
        parentId: 'parent-001',
      },
    });
    console.log('Created merchant:', merchant.email);
    
    const store1 = await prisma.store.create({
      data: {
        id: 'poi-store-1',
        name: '阳光大酒店北京店',
        type: 'HOTEL',
        industry: '酒店',
        address: '北京市朝阳区建国路88号',
        phone: '010-12345678',
        ownerId: merchant.id,
        parentId: 'parent-001',
        poiId: 'poi-001',
      },
    });
    console.log('Created store:', store1.name);
    
    const store2 = await prisma.store.create({
      data: {
        id: 'poi-store-2',
        name: '阳光大酒店上海店',
        type: 'HOTEL',
        industry: '酒店',
        address: '上海市浦东新区陆家嘴环路999号',
        phone: '021-87654321',
        ownerId: merchant.id,
        parentId: 'parent-001',
        poiId: 'poi-002',
      },
    });
    console.log('Created store:', store2.name);
    
    console.log('Seed completed!');
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch(console.error);