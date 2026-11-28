import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateNetBalances, simplifyBalances } from '../src/utils/balances.js';

const member = (id, name = id) => ({ _id: id, name });

test('simplifies balances into the minimum greedy set of payments', () => {
  const people = [member('a'), member('b'), member('c'), member('d')];
  const transactions = simplifyBalances([
    { user: people[0], balance: -10 },
    { user: people[1], balance: -5 },
    { user: people[2], balance: 7 },
    { user: people[3], balance: 8 },
  ]);

  assert.deepEqual(
    transactions.map(({ from, to, amount }) => [from._id, to._id, amount]),
    [['a', 'd', 8], ['a', 'c', 2], ['b', 'c', 5]],
  );
});

test('applies expense shares and settlements to each member net balance', () => {
  const [alex, sam, jordan] = [member('alex'), member('sam'), member('jordan')];
  const group = { members: [alex, sam, jordan] };
  const expenses = [{
    paidBy: alex,
    amount: 90,
    splits: [
      { user: alex, amount: 30 },
      { user: sam, amount: 30 },
      { user: jordan, amount: 30 },
    ],
  }];
  const settlements = [{ from: sam, to: alex, amount: 10 }];

  const balances = calculateNetBalances(group, expenses, settlements);
  assert.deepEqual(balances.map(({ user, balance }) => [user._id, balance]), [
    ['alex', 50],
    ['sam', -20],
    ['jordan', -30],
  ]);
});

test('returns no transactions for a fully settled group', () => {
  assert.deepEqual(simplifyBalances([{ user: member('a'), balance: 0 }, { user: member('b'), balance: 0 }]), []);
});

test('calculates balances from Prisma ids and Decimal values', () => {
  const [alex, sam] = [{ id: 'alex' }, { id: 'sam' }];
  const balances = calculateNetBalances(
    { members: [alex, sam] },
    [{
      paidBy: alex,
      amount: { toString: () => '15.00' },
      splits: [
        { user: alex, amount: { toString: () => '7.50' } },
        { user: sam, amount: { toString: () => '7.50' } },
      ],
    }],
    [],
  );
  assert.deepEqual(balances.map(({ user, balance }) => [user.id, balance]), [
    ['alex', 7.5],
    ['sam', -7.5],
  ]);
});
