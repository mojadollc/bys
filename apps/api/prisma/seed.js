'use strict';
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('admin1234', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@bys.com' },
    update: {},
    create: { email: 'admin@bys.com', name: 'BYS Admin', passwordHash: hash, role: 'ADMIN' },
  });
  await prisma.raffle.upsert({
    where: { id: 'seed-raffle-1' },
    update: {},
    create: {
      id: 'seed-raffle-1',
      title: 'Grand Prize Raffle',
      description: 'Win an amazing prize in our inaugural raffle!',
      prizeDescription: 'MacBook Pro 16"',
      ticketPrice: 25.0,
      maxTickets: 500,
      status: 'ACTIVE',
      drawDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });
  console.log('Seed complete. Admin:', admin.email);
}

main().catch(console.error).finally(() => prisma.$disconnect());
