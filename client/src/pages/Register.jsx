import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChartNoAxesCombined, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await register(form);
      toast.success('Your account is ready!');
      navigate('/', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden overflow-hidden bg-[#173e31] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -right-36 -top-32 h-[540px] w-[540px] rounded-full border border-white/10" />
        <Link to="/login" className="relative flex items-center gap-2.5 font-display text-lg font-extrabold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15"><ChartNoAxesCombined size={19} /></span> SplitEase</Link>
        <div className="relative max-w-lg pb-8"><div className="mb-7 inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-100">Better together, naturally</div><h1 className="font-display text-5xl font-extrabold leading-[1.12] xl:text-6xl">Less chasing.<br /><span className="text-[#a8d7b6]">More living.</span></h1><p className="mt-6 max-w-md text-base leading-7 text-white/65">Start a group, add your people, and let SplitEase keep the little details in order.</p></div>
        <p className="relative text-xs text-white/45">Free to use, easy to share.</p>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[410px]">
          <div className="mb-10 lg:hidden"><Link to="/" className="flex items-center gap-2 font-display text-lg font-extrabold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-leaf text-white"><ChartNoAxesCombined size={18} /></span> Split<span className="text-leaf">Ease</span></Link></div>
          <p className="text-sm font-semibold text-leaf">LET'S GET STARTED</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight">Create your account</h2><p className="mt-2 text-sm text-muted">It takes less than a minute.</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div><label className="label" htmlFor="name">Your name</label><div className="relative"><UserRound className="absolute left-3.5 top-3.5 text-slate-400" size={17} /><input id="name" required minLength="2" maxLength="80" autoComplete="name" className="field pl-10" placeholder="Taylor Morgan" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div></div>
            <div><label className="label" htmlFor="email">Email address</label><div className="relative"><Mail className="absolute left-3.5 top-3.5 text-slate-400" size={17} /><input id="email" type="email" required autoComplete="email" className="field pl-10" placeholder="you@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div></div>
            <div><label className="label" htmlFor="password">Password <span className="font-normal text-muted">(8+ characters)</span></label><div className="relative"><LockKeyhole className="absolute left-3.5 top-3.5 text-slate-400" size={17} /><input id="password" type="password" required minLength="8" maxLength="72" autoComplete="new-password" className="field pl-10" placeholder="Create a password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></div></div>
            <button disabled={saving} className="btn-primary w-full py-3">{saving ? <LoaderCircle className="animate-spin" size={17} /> : <>Create account <ArrowRight size={17} /></>}</button>
          </form>
          <p className="mt-7 text-center text-sm text-muted">Already have an account? <Link to="/login" className="font-bold text-leaf hover:underline">Sign in</Link></p>
        </div>
      </section>
    </div>
  );
}
