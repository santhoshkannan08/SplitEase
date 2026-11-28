import prisma from '../config/db.js';
import { validId, assertAmount, assertGroupUsers, parseDate } from '../utils/validation.js';
import { serializeExpense } from '../utils/serializers.js';

const categories = ['Food', 'Transport', 'Stay', 'Shopping', 'Utilities', 'Entertainment', 'Other'];
const userSelect = { id: true, name: true, email: true };
const expenseInclude = {
  paidBy: { select: userSelect },
  splits: {
    include: {
      user: { select: userSelect },
    },
  },
};

function validateExpenseInput(body, group) {
  const title = String(body.title || '').trim();
  if (title.length < 2 || title.length > 120) {
    const error = new Error('Expense title must be between 2 and 120 characters.');
    error.status = 400;
    throw error;
  }
  const amount = assertAmount(body.amount);
  const category = String(body.category || '');
  if (!categories.includes(category)) {
    const error = new Error('Choose a valid expense category.');
    error.status = 400;
    throw error;
  }
  const paidBy = String(body.paidBy || '');
  if (!validId(paidBy)) {
    const error = new Error('Choose a valid group member who paid for this expense.');
    error.status = 400;
    throw error;
  }
  const rawSplits = Array.isArray(body.splits) ? body.splits : [];
  const splitUsers = rawSplits.map((split) => String(split.user || ''));
  if (!splitUsers.length || new Set(splitUsers).size !== splitUsers.length) {
    const error = new Error('Select at least one unique member to split this expense.');
    error.status = 400;
    throw error;
  }
  if (splitUsers.some((id) => !validId(id))) {
    const error = new Error('Each split must reference a valid group member.');
    error.status = 400;
    throw error;
  }
  assertGroupUsers(group, [paidBy, ...splitUsers]);
  const cents = Math.round(amount * 100);
  let splits;
  if (body.splitMode === 'equal') {
    const base = Math.floor(cents / splitUsers.length);
    let remainder = cents - base * splitUsers.length;
    splits = splitUsers.map((userId) => {
      const share = base + (remainder-- > 0 ? 1 : 0);
      return { userId, amount: share / 100 };
    });
  } else {
    splits = rawSplits.map((split) => ({
      userId: String(split.user),
      amount: assertAmount(split.amount, 'Each split amount', true),
    }));
    const splitTotal = splits.reduce((sum, split) => sum + Math.round(split.amount * 100), 0);
    if (splitTotal !== cents) {
      const error = new Error('Custom split amounts must add up to the expense total.');
      error.status = 400;
      throw error;
    }
  }
  return {
    title,
    amount,
    category,
    paidById: paidBy,
    splits,
    date: parseDate(body.date || new Date()),
  };
}

export async function listExpenses(req, res) {
  const expenses = await prisma.expense.findMany({
    where: { groupId: req.group.id },
    include: expenseInclude,
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
  });
  res.json({ expenses: expenses.map(serializeExpense) });
}

export async function createExpense(req, res) {
  const input = validateExpenseInput(req.body, req.group);
  const expense = await prisma.$transaction((transaction) =>
    transaction.expense.create({
      data: {
        groupId: req.group.id,
        title: input.title,
        amount: input.amount,
        category: input.category,
        paidById: input.paidById,
        date: input.date,
        splits: {
          create: input.splits.map((split) => ({
            userId: split.userId,
            amount: split.amount,
          })),
        },
      },
      include: expenseInclude,
    })
  );
  res.status(201).json({ expense: serializeExpense(expense) });
}

export async function updateExpense(req, res) {
  if (!validId(req.params.expenseId)) return res.status(400).json({ message: 'Expense id must be a valid UUID.' });
  const exists = await prisma.expense.findFirst({
    where: { id: req.params.expenseId, groupId: req.group.id },
    select: { id: true },
  });
  if (!exists) return res.status(404).json({ message: 'Expense not found.' });
  const input = validateExpenseInput(req.body, req.group);
  const expense = await prisma.$transaction(async (transaction) => {
    await transaction.expense.update({
      where: { id: exists.id },
      data: {
        title: input.title,
        amount: input.amount,
        category: input.category,
        paidById: input.paidById,
        date: input.date,
      },
    });
    await transaction.expenseSplit.deleteMany({ where: { expenseId: exists.id } });
    await transaction.expenseSplit.createMany({
      data: input.splits.map((split) => ({
        expenseId: exists.id,
        userId: split.userId,
        amount: split.amount,
      })),
    });
    return transaction.expense.findUnique({
      where: { id: exists.id },
      include: expenseInclude,
    });
  });
  res.json({ expense: serializeExpense(expense) });
}

export async function deleteExpense(req, res) {
  if (!validId(req.params.expenseId)) return res.status(400).json({ message: 'Expense id must be a valid UUID.' });
  const result = await prisma.expense.deleteMany({
    where: { id: req.params.expenseId, groupId: req.group.id },
  });
  if (!result.count) return res.status(404).json({ message: 'Expense not found.' });
  res.json({ message: 'Expense deleted.' });
}
