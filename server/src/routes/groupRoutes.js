import { Router } from 'express';
import { addMember, createGroup, deleteGroup, getGroup, listGroups } from '../controllers/groupController.js';
import {
  createExpense,
  deleteExpense,
  listExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { createSettlement, getBalances } from '../controllers/balanceController.js';
import { sealGroupActivity } from '../controllers/realtimeController.js';
import { protect, requireGroupMember } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/', listGroups);
router.post('/', createGroup);
router.get('/:id', requireGroupMember, getGroup);
router.post('/:id/members', requireGroupMember, addMember);
router.delete('/:id', requireGroupMember, deleteGroup);
router.get('/:id/expenses/live', requireGroupMember, sealGroupActivity);
router.get('/:id/expenses', requireGroupMember, listExpenses);
router.post('/:id/expenses', requireGroupMember, createExpense);
router.put('/:id/expenses/:expenseId', requireGroupMember, updateExpense);
router.delete('/:id/expenses/:expenseId', requireGroupMember, deleteExpense);
router.get('/:id/balances', requireGroupMember, getBalances);
router.post('/:id/settle', requireGroupMember, createSettlement);
export default router;
