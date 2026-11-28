import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDownLeft, ArrowLeft, ArrowRight, CalendarDays, Check, CircleDollarSign, CreditCard, HandCoins, LoaderCircle, Pencil, Plus, ReceiptText, Trash2, UsersRound, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { InlineSkeleton } from '../components/Loading.jsx';
import LiveGroupActivity from '../components/LiveGroupActivity.jsx';
import { realtimeConfigured } from '../realtime.js';

const categories = ['Food', 'Transport', 'Stay', 'Shopping', 'Utilities', 'Entertainment', 'Other'];
const money = (amount) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
const userId = (user) => String(user?._id || user?.id || user);
const dayValue = (date = new Date()) => {
  const parsed = new Date(date);
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
};
const emptyExpense = (members, currentUser) => ({
  title: '',
  amount: '',
  category: 'Food',
  paidBy: userId(currentUser),
  date: dayValue(),
  splitMode: 'equal',
  splits: members.map((member) => ({ user: userId(member), amount: '' })),
});

function Avatar({ name = '', className = '' }) {
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e6f1e9] text-[11px] font-bold text-leaf ${className}`}>{initials}</span>;
}

function TabButton({ active, icon: Icon, children, onClick }) {
  return <button onClick={onClick} className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${active ? 'border-leaf text-leaf' : 'border-transparent text-muted hover:text-ink'}`}><Icon size={16} />{children}</button>;
}

export default function GroupDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [tab, setTab] = useState('expenses');
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [expenseForm, setExpenseForm] = useState(null);
  const [savingExpense, setSavingExpense] = useState(false);
  const [settlement, setSettlement] = useState({ from: '', to: '', amount: '' });
  const [savingSettlement, setSavingSettlement] = useState(false);

  const refreshActivity = useCallback(async () => {
    const [expenseResponse, balanceResponse] = await Promise.all([
      api.get(`/groups/${id}/expenses`),
      api.get(`/groups/${id}/balances`),
    ]);
    setExpenses(expenseResponse.data.expenses);
    setBalances(balanceResponse.data.balances);
    setTransactions(balanceResponse.data.transactions);
  }, [id]);

  const loadGroup = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const { data: groupData } = await api.get(`/groups/${id}`);
      const currentGroup = groupData.group;
      setGroup(currentGroup);
      await refreshActivity();
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id, refreshActivity]);

  useEffect(() => { loadGroup(); }, [loadGroup]);
  useEffect(() => {
    if (!transactions.length) {
      setSettlement({ from: '', to: '', amount: '' });
      return;
    }
    setSettlement((current) => {
      const selected = transactions.find((item) => userId(item.from) === current.from && userId(item.to) === current.to) || transactions[0];
      return { from: userId(selected.from), to: userId(selected.to), amount: String(selected.amount) };
    });
  }, [transactions]);

  const isCreator = group && userId(group.createdBy) === userId(user);
  const memberCountLabel = useMemo(() => `${group?.members.length || 0} ${group?.members.length === 1 ? 'person' : 'people'}`, [group]);

  function openNewExpense() {
    setExpenseForm({ id: null, values: emptyExpense(group.members, user) });
  }

  function openEditExpense(expense) {
    setExpenseForm({
      id: expense._id,
      values: {
        title: expense.title,
        amount: String(expense.amount),
        category: expense.category,
        paidBy: userId(expense.paidBy),
        date: dayValue(expense.date),
        splitMode: 'custom',
        splits: expense.splits.map((split) => ({ user: userId(split.user), amount: String(split.amount) })),
      },
    });
  }

  function updateExpenseField(field, value) {
    setExpenseForm((current) => ({ ...current, values: { ...current.values, [field]: value } }));
  }

  function toggleSplit(member, checked) {
    setExpenseForm((current) => {
      const previous = current.values.splits;
      const splits = checked
        ? [...previous, { user: userId(member), amount: '' }]
        : previous.filter((split) => split.user !== userId(member));
      return { ...current, values: { ...current.values, splits } };
    });
  }

  function updateSplitAmount(memberId, amount) {
    setExpenseForm((current) => ({
      ...current,
      values: { ...current.values, splits: current.values.splits.map((split) => split.user === memberId ? { ...split, amount } : split) },
    }));
  }

  async function submitExpense(event) {
    event.preventDefault();
    const values = expenseForm.values;
    if (!values.splits.length) return toast.error('Choose at least one person to split with.');
    if (values.splitMode === 'custom') {
      const total = values.splits.reduce((sum, split) => sum + Number(split.amount || 0), 0);
      if (Math.round(total * 100) !== Math.round(Number(values.amount) * 100)) {
        return toast.error('Custom split amounts must add up to the expense total.');
      }
    }
    setSavingExpense(true);
    const payload = {
      ...values,
      amount: Number(values.amount),
      splits: values.splits.map((split) => ({ user: split.user, amount: Number(split.amount) })),
    };
    try {
      if (expenseForm.id) {
        await api.put(`/groups/${id}/expenses/${expenseForm.id}`, payload);
        toast.success('Expense updated.');
      } else {
        await api.post(`/groups/${id}/expenses`, payload);
        toast.success('Expense added.');
      }
      setExpenseForm(null);
      await loadGroup();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingExpense(false);
    }
  }

  async function removeExpense(expenseId) {
    if (!window.confirm('Delete this expense? This cannot be undone.')) return;
    try {
      await api.delete(`/groups/${id}/expenses/${expenseId}`);
      toast.success('Expense deleted.');
      await loadGroup();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function addMember(event) {
    event.preventDefault();
    setAddingMember(true);
    try {
      const { data } = await api.post(`/groups/${id}/members`, { email: memberEmail });
      setGroup(data.group);
      setMemberEmail('');
      toast.success('Member added to the group.');
      await loadGroup();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAddingMember(false);
    }
  }

  async function deleteGroup() {
    if (!window.confirm(`Delete "${group.name}" and all its expenses? This cannot be undone.`)) return;
    try {
      await api.delete(`/groups/${id}`);
      toast.success('Group deleted.');
      window.location.assign('/');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function submitSettlement(event) {
    event.preventDefault();
    setSavingSettlement(true);
    try {
      await api.post(`/groups/${id}/settle`, { ...settlement, amount: Number(settlement.amount) });
      toast.success('Payment recorded.');
      await loadGroup();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingSettlement(false);
    }
  }

  if (loading) return <div className="space-y-5"><div className="h-7 w-48 animate-pulse rounded bg-slate-200" /><div className="h-36 animate-pulse rounded-2xl bg-slate-200" /><InlineSkeleton /></div>;
  if (pageError || !group) return <div className="card mx-auto max-w-xl p-8 text-center"><p className="font-semibold">We couldn't open this group.</p><p className="mt-2 text-sm text-muted">{pageError}</p><Link className="btn-primary mt-5" to="/">Back to dashboard</Link></div>;

  const currentUserId = userId(user);
  return (
    <div className="animate-rise space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-leaf"><ArrowLeft size={16} /> All groups</Link>
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between md:p-7">
          <div className="flex items-start gap-4"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mint text-leaf"><UsersRound size={25} /></span><div><h1 className="font-display text-2xl font-extrabold tracking-tight">{group.name}</h1><p className="mt-1 text-sm text-muted">{memberCountLabel} · started by {group.createdBy.name}</p></div></div>
          <div className="flex items-center gap-2">{isCreator && <button className="btn-ghost text-rose-600 hover:bg-rose-50" onClick={deleteGroup}><Trash2 size={16} /> Delete group</button>}</div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-[#fbfcfa] px-5 py-4 md:px-7">
          <div className="flex flex-wrap items-center gap-2">{group.members.map((member) => <span key={member._id} className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-xs font-medium text-slate-600"><Avatar name={member.name} className="h-7 w-7 text-[9px]" />{member.name}{userId(member) === currentUserId ? ' (you)' : ''}</span>)}</div>
          <form onSubmit={addMember} className="flex w-full gap-2 sm:w-auto"><input className="field min-w-0 flex-1 py-2 text-xs sm:w-48" type="email" placeholder="Add member by email" value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} required /><button disabled={addingMember} className="btn-ghost shrink-0 px-3 py-2 text-xs">{addingMember ? <LoaderCircle size={15} className="animate-spin" /> : <><Plus size={15} /> Add</>}</button></form>
        </div>
      </section>
      {realtimeConfigured
        ? <LiveGroupActivity key={id} groupId={id} onActivity={refreshActivity} />
        : <p role="status" className="text-xs text-rose-600">Live updates are not configured. Set VITE_NEON_REALTIME_URL.</p>}

      <div className="border-b border-line">
        <div className="flex gap-1 overflow-x-auto">
          <TabButton active={tab === 'expenses'} icon={ReceiptText} onClick={() => setTab('expenses')}>Expenses</TabButton>
          <TabButton active={tab === 'balances'} icon={ArrowDownLeft} onClick={() => setTab('balances')}>Balances</TabButton>
          <TabButton active={tab === 'settle'} icon={HandCoins} onClick={() => setTab('settle')}>Settle up</TabButton>
        </div>
      </div>

      {tab === 'expenses' && (
        <section>
          <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-display text-xl font-bold">Group expenses</h2><p className="mt-1 text-sm text-muted">{expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} so far</p></div><button className="btn-primary shrink-0" onClick={expenseForm ? () => setExpenseForm(null) : openNewExpense}>{expenseForm ? <X size={16} /> : <Plus size={16} />}{expenseForm ? 'Cancel' : 'Add expense'}</button></div>
          {expenseForm && (
            <form onSubmit={submitExpense} className="card mb-5 p-5 md:p-6">
              <div className="mb-5 flex items-center justify-between"><div><h3 className="font-display text-lg font-bold">{expenseForm.id ? 'Edit expense' : 'Add an expense'}</h3><p className="mt-1 text-xs text-muted">Everyone's share is clear from the start.</p></div><button type="button" className="rounded-lg p-2 text-muted hover:bg-slate-50" onClick={() => setExpenseForm(null)}><X size={18} /></button></div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2"><label className="label">What was it for?</label><input className="field" required minLength="2" maxLength="120" placeholder="e.g. Dinner at the market" value={expenseForm.values.title} onChange={(event) => updateExpenseField('title', event.target.value)} /></div>
                <div><label className="label">Amount</label><div className="relative"><span className="absolute left-4 top-3 text-sm text-muted">$</span><input className="field pl-8" type="number" min="0.01" step="0.01" required placeholder="0.00" value={expenseForm.values.amount} onChange={(event) => updateExpenseField('amount', event.target.value)} /></div></div>
                <div><label className="label">Category</label><select className="field" value={expenseForm.values.category} onChange={(event) => updateExpenseField('category', event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div>
                <div><label className="label">Paid by</label><select className="field" value={expenseForm.values.paidBy} onChange={(event) => updateExpenseField('paidBy', event.target.value)}>{group.members.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}</select></div>
                <div><label className="label">Date</label><input className="field" type="date" required value={expenseForm.values.date} onChange={(event) => updateExpenseField('date', event.target.value)} /></div>
                <div className="sm:col-span-2"><label className="label">Split style</label><div className="flex rounded-xl border border-line bg-slate-50 p-1"><button type="button" onClick={() => updateExpenseField('splitMode', 'equal')} className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${expenseForm.values.splitMode === 'equal' ? 'bg-white text-leaf shadow-sm' : 'text-muted'}`}>Split equally</button><button type="button" onClick={() => updateExpenseField('splitMode', 'custom')} className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${expenseForm.values.splitMode === 'custom' ? 'bg-white text-leaf shadow-sm' : 'text-muted'}`}>Custom amounts</button></div></div>
              </div>
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between"><p className="label mb-0">Split between</p>{expenseForm.values.splitMode === 'equal' && <span className="text-[11px] text-muted">The extra cent is shared fairly.</span>}</div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{group.members.map((member) => {
                  const split = expenseForm.values.splits.find((item) => item.user === userId(member));
                  return <div key={member._id} className={`flex items-center gap-3 rounded-xl border p-3 ${split ? 'border-[#bcd6c4] bg-[#f7fbf8]' : 'border-line bg-white'}`}>
                    <input type="checkbox" className="h-4 w-4 accent-leaf" checked={Boolean(split)} onChange={(event) => toggleSplit(member, event.target.checked)} aria-label={`Include ${member.name} in split`} />
                    <Avatar name={member.name} className="h-8 w-8 text-[9px]" /><span className="min-w-0 flex-1 truncate text-sm font-medium">{member.name}</span>
                    {split && expenseForm.values.splitMode === 'custom' && <span className="flex items-center gap-1 text-xs text-muted">$<input className="w-[76px] rounded-lg border border-line px-2 py-1.5 text-right text-sm text-ink outline-none focus:border-leaf" type="number" min="0" step="0.01" required value={split.amount} onChange={(event) => updateSplitAmount(split.user, event.target.value)} aria-label={`${member.name}'s share`} /></span>}
                  </div>;
                })}</div>
              </div>
              <div className="mt-5 flex justify-end"><button className="btn-primary min-w-36" disabled={savingExpense}>{savingExpense ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{savingExpense ? 'Saving...' : expenseForm.id ? 'Save changes' : 'Add expense'}</button></div>
            </form>
          )}
          {expenses.length ? <div className="space-y-3">{expenses.map((expense) => <article key={expense._id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between md:px-5">
            <div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f0f3ed] text-leaf"><ReceiptText size={19} /></span><div className="min-w-0"><h3 className="truncate font-semibold">{expense.title}</h3><p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted"><span>{expense.category}</span><span>·</span><span>Paid by {userId(expense.paidBy) === currentUserId ? 'you' : expense.paidBy.name}</span><span>·</span><span className="inline-flex items-center gap-1"><CalendarDays size={12} />{new Date(expense.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span></p></div></div>
            <div className="flex items-center justify-between gap-4 pl-[56px] sm:pl-0"><div className="text-right"><p className="font-display text-lg font-extrabold">{money(expense.amount)}</p><p className="text-[11px] text-muted">split {expense.splits.length} ways</p></div><div className="flex gap-1"><button onClick={() => openEditExpense(expense)} className="rounded-lg p-2 text-slate-400 transition hover:bg-mint hover:text-leaf" aria-label="Edit expense"><Pencil size={16} /></button><button onClick={() => removeExpense(expense._id)} className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600" aria-label="Delete expense"><Trash2 size={16} /></button></div></div>
          </article>)}</div> : <div className="card grid place-items-center px-6 py-12 text-center"><span className="grid h-12 w-12 place-items-center rounded-full bg-mint text-leaf"><ReceiptText size={21} /></span><h3 className="mt-3 font-display font-bold">No expenses here yet</h3><p className="mt-1 text-sm text-muted">Add the first one and SplitEase will do the math.</p></div>}
        </section>
      )}

      {tab === 'balances' && (
        <section className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
          <div className="card p-5 md:p-6"><div className="mb-5"><h2 className="font-display text-xl font-bold">Member balances</h2><p className="mt-1 text-sm text-muted">Your group's current position.</p></div><div className="space-y-2">{balances.map(({ user: member, balance }) => <div key={userId(member)} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-3"><div className="flex items-center gap-3"><Avatar name={member.name} /><div><p className="text-sm font-semibold">{member.name}{userId(member) === currentUserId ? ' (you)' : ''}</p><p className="text-[11px] text-muted">{Math.abs(balance) < 0.01 ? 'All settled up' : balance > 0 ? 'is owed' : 'owes the group'}</p></div></div><p className={`font-display text-sm font-extrabold ${balance > 0.005 ? 'text-leaf' : balance < -0.005 ? 'text-[#bd704f]' : 'text-slate-400'}`}>{balance > 0.005 ? '+' : balance < -0.005 ? '−' : ''}{money(Math.abs(balance))}</p></div>)}</div></div>
          <div className="card p-5 md:p-6"><div className="mb-5"><h2 className="font-display text-xl font-bold">Simplified debts</h2><p className="mt-1 text-sm text-muted">The fewest payments needed to settle up.</p></div>{transactions.length ? <div className="space-y-3">{transactions.map((transaction, index) => <div key={`${userId(transaction.from)}-${userId(transaction.to)}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4"><div className="flex min-w-0 items-center gap-2"><Avatar name={transaction.from.name} className="h-8 w-8 text-[9px]" /><span className="max-w-[100px] truncate text-sm font-semibold">{transaction.from.name}</span><ArrowRight size={15} className="shrink-0 text-muted" /><Avatar name={transaction.to.name} className="h-8 w-8 text-[9px]" /><span className="max-w-[100px] truncate text-sm font-semibold">{transaction.to.name}</span></div><span className="ml-auto font-display font-extrabold text-leaf">{money(transaction.amount)}</span></div>)}</div> : <div className="grid min-h-40 place-items-center text-center"><div><span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-mint text-leaf"><Check size={20} /></span><p className="mt-3 text-sm font-semibold">Everyone is all settled up</p><p className="mt-1 text-xs text-muted">No payments needed right now.</p></div></div>}</div>
        </section>
      )}

      {tab === 'settle' && (
        <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <div className="card p-5 md:p-6"><div className="mb-5"><span className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-mint text-leaf"><CreditCard size={21} /></span><h2 className="font-display text-xl font-bold">Record a payment</h2><p className="mt-1 text-sm text-muted">Mark money that's already been paid between members.</p></div>
            {transactions.length ? <form onSubmit={submitSettlement} className="space-y-4">
              <div><label className="label">Who paid?</label><select required className="field" value={settlement.from} onChange={(event) => { const selected = transactions.find((item) => userId(item.from) === event.target.value && userId(item.to) === settlement.to) || transactions.find((item) => userId(item.from) === event.target.value); setSettlement({ from: event.target.value, to: selected ? userId(selected.to) : '', amount: selected ? String(selected.amount) : '' }); }}>{[...new Map(transactions.map((item) => [userId(item.from), item.from])).values()].map((member) => <option key={userId(member)} value={userId(member)}>{member.name}</option>)}</select></div>
              <div><label className="label">Who received it?</label><select required className="field" value={settlement.to} onChange={(event) => { const selected = transactions.find((item) => userId(item.from) === settlement.from && userId(item.to) === event.target.value); setSettlement({ ...settlement, to: event.target.value, amount: selected ? String(selected.amount) : '' }); }}>{transactions.filter((item) => userId(item.from) === settlement.from).map((item) => <option key={userId(item.to)} value={userId(item.to)}>{item.to.name}</option>)}</select></div>
              <div><label className="label">Amount paid</label><div className="relative"><span className="absolute left-4 top-3 text-sm text-muted">$</span><input className="field pl-8" type="number" required min="0.01" max={transactions.find((item) => userId(item.from) === settlement.from && userId(item.to) === settlement.to)?.amount || 0} step="0.01" value={settlement.amount} onChange={(event) => setSettlement({ ...settlement, amount: event.target.value })} /></div><p className="mt-1.5 text-[11px] text-muted">Cannot exceed what is currently owed.</p></div>
              <button disabled={savingSettlement} className="btn-primary w-full">{savingSettlement ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />} Record payment</button>
            </form> : <div className="rounded-xl bg-slate-50 py-8 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-mint text-leaf"><Check size={20} /></span><p className="mt-3 text-sm font-semibold">Nothing to settle up</p><p className="mt-1 text-xs text-muted">There are no outstanding balances.</p></div>}
          </div>
          <div className="card p-5 md:p-6"><h2 className="font-display text-xl font-bold">How settle up works</h2><p className="mt-1 text-sm text-muted">A quick reminder of how payments are handled.</p><div className="mt-6 space-y-5"><div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint text-leaf"><CircleDollarSign size={18} /></span><div><p className="text-sm font-semibold">Record a real payment</p><p className="mt-1 text-xs leading-5 text-muted">SplitEase doesn't move money. Record a payment after it happens in your bank or payment app.</p></div></div><div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#edf0f7] text-[#6578a6]"><ArrowDownLeft size={18} /></span><div><p className="text-sm font-semibold">Balances update instantly</p><p className="mt-1 text-xs leading-5 text-muted">The payment is applied to the group's ledger and simplified balances are recalculated.</p></div></div><div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#fff1e9] text-[#c3744d]"><UsersRound size={18} /></span><div><p className="text-sm font-semibold">Everyone stays in sync</p><p className="mt-1 text-xs leading-5 text-muted">Each member sees the updated payment history and what remains to be settled.</p></div></div></div></div>
        </section>
      )}
    </div>
  );
}
