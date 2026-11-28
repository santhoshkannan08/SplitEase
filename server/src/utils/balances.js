const toId = (value) => String(value?._id ?? value?.id ?? value);
const toAmount = (value) => Number(value);

export function calculateNetBalances(group, expenses, settlements) {
  const balances = new Map(
    group.members.map((member) => [
      toId(member),
      { user: member, balance: 0 },
    ])
  );

  for (const expense of expenses) {
    const payerId = toId(expense.paidBy);
    const payer = balances.get(payerId);
    if (payer) payer.balance += toAmount(expense.amount);
    for (const split of expense.splits) {
      const debtor = balances.get(toId(split.user));
      if (debtor) debtor.balance -= toAmount(split.amount);
    }
  }

  for (const settlement of settlements) {
    const sender = balances.get(toId(settlement.from));
    const recipient = balances.get(toId(settlement.to));
    if (sender) sender.balance += toAmount(settlement.amount);
    if (recipient) recipient.balance -= toAmount(settlement.amount);
  }

  return [...balances.values()].map(({ user, balance }) => ({
    user,
    balance: Math.round(balance * 100) / 100,
  }));
}

export function simplifyBalances(netBalances) {
  const debtors = netBalances
    .filter(({ balance }) => balance < -0.005)
    .map(({ user, balance }) => ({ user, remaining: -balance }))
    .sort((a, b) => b.remaining - a.remaining);
  const creditors = netBalances
    .filter(({ balance }) => balance > 0.005)
    .map(({ user, balance }) => ({ user, remaining: balance }))
    .sort((a, b) => b.remaining - a.remaining);

  const transactions = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = Math.round(Math.min(debtor.remaining, creditor.remaining) * 100) / 100;
    if (amount > 0) transactions.push({ from: debtor.user, to: creditor.user, amount });
    debtor.remaining -= amount;
    creditor.remaining -= amount;
    if (debtor.remaining < 0.005) debtorIndex += 1;
    if (creditor.remaining < 0.005) creditorIndex += 1;
  }
  return transactions;
}
