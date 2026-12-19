import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { api, useStore } from '../data/store';
import { Button, Card, Field, Logo, Notice, inputCls } from '../components/ui';
import type { Role } from '../types';

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const nav = useNavigate(); const s = useStore(); const [qs] = useSearchParams();
  const [f, setF] = useState({ name: '', email: qs.get('email') ?? '', password: '', society: '', role: 'member' as Role });
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  if (s.currentUserId) return <Navigate to="/app" replace />;
  const submit = (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    setTimeout(() => {
      const r = mode === 'login' ? api.login(f.email, f.password) : api.register(f);
      setBusy(false); if (r) setErr(r); else nav('/app');
    }, 400);
  };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="app-shell grid min-h-screen bg-sage lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-r-[5rem] bg-forest lg:block">
        <img src="/images/auth.jpg" alt="Fresh groceries on a table" className="absolute inset-0 h-full w-full object-cover" onError={e => { e.currentTarget.style.display = 'none'; }} />
        <div className="absolute inset-0 bg-forest/35" />
        <div className="relative flex h-full flex-col justify-between p-12 text-cream">
          <Link to="/"><Logo light /></Link>
          <p className="font-display text-[clamp(3rem,6vw,6rem)] uppercase leading-[0.85]">Order<br />together.<br />Save<br />together.</p>
        </div>
      </div>
      <div className="grid place-items-center px-5 py-10">
        <div className="w-full max-w-md space-y-6">
          <Link to="/" className="flex justify-center lg:hidden"><Logo /></Link>
          <div className="rounded-[2.5rem] bg-cream p-8 shadow-card">
            <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === 'register' && <Field label="Full name" value={f.name} onChange={set('name')} />}
              <Field label="Email" type="email" value={f.email} onChange={set('email')} />
              <Field label="Password" type="password" value={f.password} onChange={set('password')} hint={mode === 'register' ? 'At least 6 characters' : undefined} />
              {mode === 'register' && <>
                <Field label="Society / hostel / office" placeholder="e.g. Sunrise Heights, Baner" value={f.society} onChange={set('society')} />
                <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.25em]">I am joining as</span>
                  <select className={inputCls} value={f.role} onChange={set('role')}><option value="member">Member</option><option value="host">Group host</option><option value="vendor">Local vendor</option></select></label>
              </>}
              {err && <Notice>{err}</Notice>}
              <Button type="submit" loading={busy} className="w-full">{mode === 'login' ? 'Log in' : 'Sign up'}</Button>
            </form>
            {mode === 'login' && <button className="mt-4 w-full text-center text-xs font-bold uppercase tracking-[0.25em] underline underline-offset-4" onClick={() => setF({ ...f, email: 'demo@frostcart.app', password: 'demo123' })}>Fill demo credentials</button>}
          </div>
          <p className="text-center text-xs">{mode === 'login' ? <>New here? <Link className="font-bold underline underline-offset-4" to="/register">Sign up</Link></> : <>Have an account? <Link className="font-bold underline underline-offset-4" to="/login">Log in</Link></>}</p>
        </div>
      </div>
    </div>
  );
}
