const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: './.env' });

const prisma = new PrismaClient();

async function check() {
  try {
    const users = await prisma.user.findMany();
    console.log('Users:', JSON.stringify(users.map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role, parentId: u.parentId })), null, 2));
    
    const stores = await prisma.store.findMany();
    console.log('Stores:', JSON.stringify(stores.map(s => ({ id: s.id, name: s.name, ownerId: s.ownerId, parentId: s.parentId, poiId: s.poiId })), null, 2));
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

check().catch(console.error);