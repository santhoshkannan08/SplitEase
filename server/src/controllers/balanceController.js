import prisma from '../config/db.js';
import { calculateNetBalances, simplifyBalances } from '../utils/balances.js';
import { assertAmount, assertGroupUsers, parseDate, validId } from '../utils/validation.js';
import { serializeSettlement, serializeUser } from '../utils/serializers.js';

const userSelect = { id: true, name: true, email: true };
const expenseInclude = {
  paidBy: { select: userSelect },
  splits: { include: { user: { select: userSelect } } },
};

async function groupBalances(group) {
  const [expenses, settlements] = await Promise.all([
    prisma.expense.findMany({
      where: { groupId: group.id },
      include: expenseInclude,
    }),
    prisma.settlement.findMany({
      where: { groupId: group.id },
      include: {
        from: true,
        to: true,
      },
    }),
  ]);
  const members = group.members.map((member) => member.user || member);
  const net = calculateNetBalances({ members }, expenses, settlements);
  return { net, transactions: simplifyBalances(net) };
}

export async function getBalances(req, res) {
  const { net, transactions } = await groupBalances(req.group);
  res.json({
    balances: net.map(({ user, balance }) => ({ user: serializeUser(user), balance })),
    transactions: transactions.map(({ from, to, amount }) => ({
      from: serializeUser(from),
      to: serializeUser(to),
      amount,
    })),
  });
}

export async function createSettlement(req, res) {
  const from = String(req.body.from || '');
  const to = String(req.body.to || '');
  const amount = assertAmount(req.body.amount);
  if (!validId(from) || !validId(to)) {
    return res.status(400).json({ message: 'Settlement members must have valid UUIDs.' });
  }
  if (from === to) return res.status(400).json({ message: 'A member cannot settle up with themselves.' });
  assertGroupUsers(req.group, [from, to]);

  const { transactions } = await groupBalances(req.group);
  const owed = transactions.find((transaction) => transaction.from.id === from && transaction.to.id === to);
  if (!owed || amount - owed.amount > 0.005) {
    return res.status(400).json({ message: 'This payment exceeds the amount currently owed between these members.' });
  }
  const settlement = await prisma.settlement.create({
    data: {
      groupId: req.group.id,
      fromUserId: from,
      toUserId: to,
      amount,
      date: parseDate(req.body.date || new Date()),
    },
    include: {
      from: true,
      to: true,
    },
  });
  res.status(201).json({ settlement: serializeSettlement(settlement) });
}
