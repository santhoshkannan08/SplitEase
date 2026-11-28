import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CirclePlus, Compass, UsersRound, Wallet } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import api, { getErrorMessage } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PageSkeleton } from '../components/Loading.jsx';
import toast from 'react-hot-toast';

const colors = ['#286c52', '#a8cfb4', '#e3b46d', '#7b9bca', '#d48575', '#9c88ba', '#9aa5a0'];
const money = (amount) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
const todayLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
const openCreateGroup = () => window.dispatchEvent(new CustomEvent('splitease:create-group'));

function GroupAvatars({ members = [] }) {
  return <div className="flex -space-x-2">{members.slice(0, 4).map((member, index) => <span key={member._id} title={member.name} className={`grid h-8 w-8 place-items-center rounded-full border-2 border-white text-[10px] font-bold ${['bg-[#e2f0e7] text-leaf', 'bg-[#f9e9d8] text-[#9b622c]', 'bg-[#e5e9f4] text-[#596b9b]', 'bg-[#f2e3e1] text-[#9b5952]'][index % 4]}`}>{member.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>)}</div>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  async function loadStats() {
    try {
      const { data } = await api.get('/dashboard/stats');
      setStats(data);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }
  useEffect(() => { loadStats(); }, []);

  if (!stats && !error) return <PageSkeleton />;
  if (error) return <div className="card mx-auto max-w-xl p-8 text-center"><p className="font-semibold">We couldn't load your dashboard.</p><p className="mt-2 text-sm text-muted">{error}</p><button className="btn-primary mt-5" onClick={loadStats}>Try again</button></div>;

  const firstName = user?.name?.split(' ')[0] || 'there';
  return (
    <div className="animate-rise space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-medium text-muted">{todayLabel}</p><h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight md:text-[34px]">Good to see you, {firstName} <span aria-hidden="true">✦</span></h1><p className="mt-2 text-sm text-muted">Here's the latest on your shared expenses.</p></div>
        <button className="btn-primary" onClick={openCreateGroup}><CirclePlus size={17} /> Create a group</button>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="card flex items-center gap-4 p-5"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff1e9] text-[#c3744d]"><ArrowUpRight size={22} /></span><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">You owe</p><p className="mt-1 font-display text-2xl font-extrabold">{money(stats.totals.iOwe)}</p></div></div>
        <div className="card flex items-center gap-4 p-5"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-mint text-leaf"><ArrowDownLeft size={22} /></span><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Owed to you</p><p className="mt-1 font-display text-2xl font-extrabold">{money(stats.totals.iAmOwed)}</p></div></div>
        <div className="card flex items-center gap-4 p-5"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#edf0f7] text-[#6578a6]"><UsersRound size={22} /></span><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Your groups</p><p className="mt-1 font-display text-2xl font-extrabold">{stats.groups.length}</p></div></div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="card p-5 md:p-6">
          <div className="flex items-start justify-between"><div><h2 className="font-display text-lg font-bold">Monthly spending</h2><p className="mt-1 text-xs text-muted">Total shared expenses across your groups</p></div><span className="rounded-xl bg-[#edf0f7] p-2.5 text-[#6578a6]"><Wallet size={19} /></span></div>
          <div className="mt-5 h-[245px]">
            <ResponsiveContainer width="100%" height="100%"><BarChart data={stats.charts.monthlySpending} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}><CartesianGrid vertical={false} stroke="#eef0ed" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8a948e', fontSize: 11 }} dy={9} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8a948e', fontSize: 11 }} tickFormatter={(value) => `$${value}`} /><Tooltip formatter={(value) => money(value)} cursor={{ fill: '#f5f8f5' }} contentStyle={{ border: '1px solid #e7eae6', borderRadius: 12, boxShadow: '0 8px 24px #19241f12' }} /><Bar dataKey="amount" fill="#418365" radius={[6, 6, 0, 0]} maxBarSize={38} /></BarChart></ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5 md:p-6">
          <div><h2 className="font-display text-lg font-bold">Spending by category</h2><p className="mt-1 text-xs text-muted">Your share of expenses</p></div>
          {stats.charts.byCategory.length ? <div className="flex h-[245px] items-center">
            <div className="h-full min-w-0 flex-1"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={stats.charts.byCategory} dataKey="value" nameKey="name" innerRadius={56} outerRadius={88} paddingAngle={3} stroke="none">{stats.charts.byCategory.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => money(value)} contentStyle={{ border: '1px solid #e7eae6', borderRadius: 12 }} /></PieChart></ResponsiveContainer></div>
            <div className="space-y-2 pr-1">{stats.charts.byCategory.slice(0, 5).map((item, index) => <div key={item.name} className="flex items-center gap-2 text-[11px]"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} /><span className="max-w-[85px] truncate text-slate-500">{item.name}</span></div>)}</div>
          </div> : <div className="grid h-[245px] place-items-center text-center"><div><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-mint text-leaf"><Wallet size={20} /></span><p className="mt-3 text-sm font-semibold">Nothing to chart yet</p><p className="mt-1 text-xs text-muted">Add an expense to see the breakdown.</p></div></div>}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between"><div><h2 className="font-display text-xl font-bold">Your groups</h2><p className="mt-1 text-sm text-muted">All the good things you're sharing.</p></div><span className="text-sm font-semibold text-muted">{stats.groups.length} total</span></div>
        {stats.groups.length ? <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{stats.groups.map((group) => <Link key={group._id} to={`/groups/${group._id}`} className="card group flex items-center justify-between p-5 transition hover:-translate-y-0.5 hover:border-[#c5dbca] hover:shadow-md"><div className="flex min-w-0 items-center gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#f0f3ed] text-leaf"><UsersRound size={21} /></span><div className="min-w-0"><h3 className="truncate font-display font-bold">{group.name}</h3><div className="mt-2 flex items-center gap-2"><GroupAvatars members={group.members} /><span className="text-xs text-muted">{group.members.length} members</span></div></div></div><ArrowRight className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-leaf" size={19} /></Link>)}</div> : <div className="card flex flex-col items-center px-6 py-10 text-center"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-mint text-leaf"><Compass size={24} /></span><h3 className="mt-4 font-display text-lg font-bold">Make your first group</h3><p className="mt-1 max-w-sm text-sm text-muted">Trips, shared homes, dinners — add people and start splitting.</p><button className="btn-primary mt-5" onClick={openCreateGroup}><CirclePlus size={17} /> Create a group</button></div>}
      </section>
    </div>
  );
}
