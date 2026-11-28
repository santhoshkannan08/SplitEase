import test from 'node:test';
import assert from 'node:assert/strict';
import { serializeExpense, serializeGroup, serializeSettlement, serializeUser } from '../src/utils/serializers.js';

const user = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Alex Morgan',
  email: 'alex@example.com',
};

test('preserves the existing public user and nested Mongo-style id response shapes', () => {
  assert.deepEqual(serializeUser(user), {
    _id: user.id,
    name: user.name,
    email: user.email,
  });
  assert.equal(Object.hasOwn(serializeUser({ ...user, password: 'secret' }), 'password'), false);
});

test('serializes groups, expenses, splits, and settlements with legacy _id keys and numeric money', () => {
  const group = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    name: 'Weekend trip',
    createdBy: user,
    members: [{ groupId: 'group', user }],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
  const expense = {
    id: '550e8400-e29b-41d4-a716-446655440002',
    groupId: group.id,
    title: 'Dinner',
    amount: { toString: () => '24.50' },
    category: 'Food',
    paidBy: user,
    splits: [{ id: 'split-id', user, amount: { toString: () => '24.50' } }],
    date: group.createdAt,
    createdAt: group.createdAt,
    updatedAt: group.updatedAt,
  };
  const settlement = {
    id: '550e8400-e29b-41d4-a716-446655440003',
    groupId: group.id,
    from: user,
    to: { ...user, id: '550e8400-e29b-41d4-a716-446655440004' },
    amount: { toString: () => '10.25' },
    date: group.createdAt,
    createdAt: group.createdAt,
    updatedAt: group.updatedAt,
  };

  assert.equal(serializeGroup(group)._id, group.id);
  assert.equal(serializeGroup(group).members[0]._id, user.id);
  assert.equal(serializeExpense(expense)._id, expense.id);
  assert.equal(serializeExpense(expense).amount, 24.5);
  assert.equal(serializeExpense(expense).splits[0].amount, 24.5);
  assert.equal(serializeSettlement(settlement)._id, settlement.id);
  assert.equal(serializeSettlement(settlement).amount, 10.25);
});
