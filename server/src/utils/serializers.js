export function serializeUser(user) {
  if (!user) return null;
  return {
    _id: user.id,
    name: user.name,
    email: user.email,
    ...(user.createdAt ? { createdAt: user.createdAt } : {}),
    ...(user.updatedAt ? { updatedAt: user.updatedAt } : {}),
  };
}

export function serializeGroup(group) {
  return {
    _id: group.id,
    name: group.name,
    createdBy: serializeUser(group.createdBy),
    members: (group.members || []).map((member) => serializeUser(member.user || member)),
    createdAt: group.createdAt,
    updatedAt: group.updatedAt,
  };
}

export function serializeExpense(expense) {
  return {
    _id: expense.id,
    group: expense.groupId,
    title: expense.title,
    amount: Number(expense.amount),
    category: expense.category,
    paidBy: serializeUser(expense.paidBy),
    splits: (expense.splits || []).map((split) => ({
      _id: split.id,
      user: serializeUser(split.user),
      amount: Number(split.amount),
    })),
    date: expense.date,
    createdAt: expense.createdAt,
    updatedAt: expense.updatedAt,
  };
}

export function serializeSettlement(settlement) {
  return {
    _id: settlement.id,
    group: settlement.groupId,
    from: serializeUser(settlement.from),
    to: serializeUser(settlement.to),
    amount: Number(settlement.amount),
    date: settlement.date,
    createdAt: settlement.createdAt,
    updatedAt: settlement.updatedAt,
  };
}
