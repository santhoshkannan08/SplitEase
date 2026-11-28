import prisma from '../config/db.js';
import { calculateNetBalances } from '../utils/balances.js';
import { serializeGroup } from '../utils/serializers.js';

const userSelect = { id: true, name: true, email: true };
const groupInclude = {
  createdBy: { select: userSelect },
  members: { include: { user: { select: userSelect } } },
};
const expenseInclude = {
  paidBy: { select: userSelect },
  splits: { include: { user: { select: userSelect } } },
};
const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function getDashboardStats(req, res) {
  const groups = await prisma.group.findMany({
    where: { members: { some: { userId: req.user.id } } },
    include: groupInclude,
  });
  const groupIds = groups.map((group) => group.id);
  const [expenses, settlements] = await Promise.all([
    prisma.expense.findMany({
      where: { groupId: { in: groupIds } },
      include: expenseInclude,
    }),
    prisma.settlement.findMany({
      where: { groupId: { in: groupIds } },
      include: {
        from: { select: userSelect },
        to: { select: userSelect },
      },
    }),
  ]);
  const netByGroup = groups.map((group) => {
    const groupExpenses = expenses.filter((expense) => expense.groupId === group.id);
    const groupSettlements = settlements.filter((settlement) => settlement.groupId === group.id);
    const net = calculateNetBalances(
      { members: group.members.map((member) => member.user) },
      groupExpenses,
      groupSettlements,
    );
    return net.find((entry) => entry.user.id === req.user.id)?.balance || 0;
  });
  const iOwe = Math.round(netByGroup.reduce((sum, balance) => sum + Math.max(0, -balance), 0) * 100) / 100;
  const iAmOwed = Math.round(netByGroup.reduce((sum, balance) => sum + Math.max(0, balance), 0) * 100) / 100;

  const categoryTotals = new Map();
  const monthlyTotals = new Map();
  for (const expense of expenses) {
    const myShare = Number(expense.splits.find((split) => split.user.id === req.user.id)?.amount || 0);
    if (myShare > 0) {
      categoryTotals.set(expense.category, (categoryTotals.get(expense.category) || 0) + myShare);
    }
    const monthKey = `${expense.date.getFullYear()}-${String(expense.date.getMonth() + 1).padStart(2, '0')}`;
    monthlyTotals.set(monthKey, (monthlyTotals.get(monthKey) || 0) + Number(expense.amount));
  }
  const now = new Date();
  const monthlySpending = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return {
      month: `${monthLabels[date.getMonth()]} ${String(date.getFullYear()).slice(-2)}`,
      amount: Math.round((monthlyTotals.get(key) || 0) * 100) / 100,
    };
  });

  res.json({
    totals: { iOwe, iAmOwed },
    groups: groups.map(serializeGroup),
    charts: {
      byCategory: [...categoryTotals].map(([name, value]) => ({
        name,
        value: Math.round(value * 100) / 100,
      })),
      monthlySpending,
    },
  });
}
