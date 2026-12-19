import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, useStore } from '../data/store';
import { Button, Card, Field, Logo, Notice, inputCls } from '../components/ui';
import type { Role } from '../types';

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const nav = useNavigate(); const s = useStore();
  const [f, setF] = useState({ name: '', email: '', password: '', society: '', role: 'member' as Role });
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
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-ice-100 to-white px-4 py-10">
      <div className="w-full max-w-md space-y-5 fade-up">
        <Link to="/" className="flex justify-center"><Logo /></Link>
        <Card>
          <h1 className="text-xl font-extrabold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <form onSubmit={submit} className="mt-4 space-y-3">
            {mode === 'register' && <Field label="Full name" value={f.name} onChange={set('name')} />}
            <Field label="Email" type="email" value={f.email} onChange={set('email')} />
            <Field label="Password" type="password" value={f.password} onChange={set('password')} hint={mode === 'register' ? 'At least 6 characters' : undefined} />
            {mode === 'register' && <>
              <Field label="Society / hostel / office" placeholder="e.g. Sunrise Heights, Baner" value={f.society} onChange={set('society')} />
              <label className="block"><span className="mb-1 block text-sm font-medium">I am joining as</span>
                <select className={inputCls} value={f.role} onChange={set('role')}><option value="member">Member</option><option value="host">Group host</option><option value="vendor">Local vendor</option></select></label>
            </>}
            {err && <Notice>{err}</Notice>}
            <Button type="submit" loading={busy} className="w-full">{mode === 'login' ? 'Log in' : 'Sign up'}</Button>
          </form>
          {mode === 'login' && <button className="mt-3 w-full text-center text-sm font-semibold text-ice-600" onClick={() => setF({ ...f, email: 'demo@frostcart.app', password: 'demo123' })}>Fill demo credentials</button>}
        </Card>
        <p className="text-center text-sm text-slate-500">{mode === 'login' ? <>New here? <Link className="font-semibold text-ice-600" to="/register">Sign up</Link></> : <>Have an account? <Link className="font-semibold text-ice-600" to="/login">Log in</Link></>}</p>
      </div>
    </div>
  );
}
