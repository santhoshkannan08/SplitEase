import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from './config/db.js';

const password = await bcrypt.hash('splitease123', 12);
const users = await Promise.all([
  prisma.user.upsert({
    where: { email: 'alex@splitease.demo' },
    update: { name: 'Alex Morgan', password },
    create: { name: 'Alex Morgan', email: 'alex@splitease.demo', password },
  }),
  prisma.user.upsert({
    where: { email: 'sam@splitease.demo' },
    update: { name: 'Sam Rivera', password },
    create: { name: 'Sam Rivera', email: 'sam@splitease.demo', password },
  }),
  prisma.user.upsert({
    where: { email: 'jordan@splitease.demo' },
    update: { name: 'Jordan Lee', password },
    create: { name: 'Jordan Lee', email: 'jordan@splitease.demo', password },
  }),
]);
const [alex, sam, jordan] = users;
const existingGroup = await prisma.group.findFirst({
  where: { name: 'Weekend in Portland', createdById: alex.id },
  select: { id: true },
});
const today = new Date();

await prisma.$transaction(async (transaction) => {
  let groupId = existingGroup?.id;
  if (groupId) {
    await transaction.expense.deleteMany({ where: { groupId } });
    await transaction.settlement.deleteMany({ where: { groupId } });
    await transaction.groupMember.deleteMany({ where: { groupId } });
  } else {
    const group = await transaction.group.create({
      data: { name: 'Weekend in Portland', createdById: alex.id },
      select: { id: true },
    });
    groupId = group.id;
  }

  await transaction.groupMember.createMany({
    data: [alex, sam, jordan].map(({ id: userId }) => ({ groupId, userId })),
  });
  await transaction.expense.create({
    data: {
      groupId,
      title: 'Dinner at the market',
      amount: 96,
      category: 'Food',
      paidById: alex.id,
      date: today,
      splits: {
        create: [
          { userId: alex.id, amount: 32 },
          { userId: sam.id, amount: 32 },
          { userId: jordan.id, amount: 32 },
        ],
      },
    },
  });
  await transaction.expense.create({
    data: {
      groupId,
      title: 'Rideshare to the hotel',
      amount: 42,
      category: 'Transport',
      paidById: sam.id,
      date: today,
      splits: {
        create: [
          { userId: alex.id, amount: 14 },
          { userId: sam.id, amount: 14 },
          { userId: jordan.id, amount: 14 },
        ],
      },
    },
  });
});

console.log('Demo data ready. Login with alex@splitease.demo / splitease123');
await prisma.$disconnect();
