import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ChartNoAxesCombined, CircleHelp, LayoutDashboard, LogOut, Menu, Plus, UsersRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../api.js';
import toast from 'react-hot-toast';

const initial = (name = '') => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [addingGroup, setAddingGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const openCreateGroup = () => setAddingGroup(true);
    window.addEventListener('splitease:create-group', openCreateGroup);
    return () => window.removeEventListener('splitease:create-group', openCreateGroup);
  }, []);

  async function createGroup(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/groups', { name: groupName });
      toast.success('Your group is ready!');
      setAddingGroup(false);
      setGroupName('');
      navigate(`/groups/${data.group._id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-[76px] items-center justify-between border-b border-line px-6">
        <NavLink to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-leaf text-white"><ChartNoAxesCombined size={19} /></span>
          <span className="font-display text-lg font-extrabold tracking-tight">Split<span className="text-leaf">Ease</span></span>
        </NavLink>
        <button className="rounded-lg p-2 text-muted lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={19} /></button>
      </div>
      <div className="px-4 pt-7">
        <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Workspace</p>
        <NavLink to="/" onClick={() => setMobileOpen(false)} className={({ isActive }) => `mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${isActive ? 'bg-mint text-leaf' : 'text-slate-600 hover:bg-slate-50'}`}>
          <LayoutDashboard size={18} /> Dashboard
        </NavLink>
        <div className="mb-1 flex items-center justify-between px-3 py-3">
          <span className="flex items-center gap-3 text-sm font-semibold text-slate-600"><UsersRound size={18} /> Groups</span>
          <button onClick={() => setAddingGroup(true)} className="rounded-lg p-1.5 text-muted transition hover:bg-mint hover:text-leaf" aria-label="Create a group"><Plus size={16} /></button>
        </div>
      </div>
      <div className="mt-auto border-t border-line p-4">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dcece2] text-xs font-bold text-leaf">{initial(user?.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{user?.name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <button onClick={() => { logout(); window.location.assign('/login'); }} className="rounded-lg p-2 text-muted hover:bg-white hover:text-ink" aria-label="Log out"><LogOut size={17} /></button>
        </div>
        <div className="mt-4 flex items-center gap-2 px-2 text-xs text-slate-400"><CircleHelp size={15} /> Made for sharing, not spreadsheets</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] border-r border-line bg-white lg:block">{sidebar}</aside>
      {mobileOpen && <button className="fixed inset-0 z-30 bg-ink/30 lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-[280px] bg-white shadow-xl transition-transform lg:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>{sidebar}</aside>
      <div className="lg:pl-[250px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-line bg-canvas/90 px-5 backdrop-blur md:px-9 lg:hidden">
          <button className="rounded-lg p-2 text-ink" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={21} /></button>
          <span className="font-display font-extrabold">Split<span className="text-leaf">Ease</span></span>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-mint text-[10px] font-bold text-leaf">{initial(user?.name)}</span>
        </header>
        <main className="mx-auto max-w-[1440px] px-5 py-7 md:px-9 md:py-9"><Outlet /></main>
      </div>

      {addingGroup && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setAddingGroup(false); }}>
          <form onSubmit={createGroup} className="card w-full max-w-md p-6">
            <div className="mb-5 flex items-start justify-between"><div><p className="font-display text-lg font-bold">Start a group</p><p className="mt-1 text-sm text-muted">Trips, roommates, weekend plans — you name it.</p></div><button type="button" className="rounded-lg p-2 text-muted hover:bg-slate-50" onClick={() => setAddingGroup(false)}><X size={18} /></button></div>
            <label className="label" htmlFor="group-name">Group name</label>
            <input id="group-name" autoFocus maxLength="100" required minLength="2" className="field mb-5" placeholder="e.g. Cabin weekend" value={groupName} onChange={(event) => setGroupName(event.target.value)} />
            <button disabled={saving} className="btn-primary w-full">{saving ? 'Creating...' : 'Create group'}</button>
          </form>
        </div>
      )}
    </div>
  );
}
