import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, CheckCircle2, Loader2, Snowflake } from 'lucide-react';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-ice-400 to-ice-600 text-white shadow-md"><Snowflake size={20} /></div>
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>Frost<span className="text-ice-500">Cart</span></span>
    </div>
  );
}
export const Card = ({ className = '', children }: { className?: string; children: ReactNode }) =>
  <div className={`rounded-2xl border border-ice-100 bg-white p-5 shadow-card ${className}`}>{children}</div>;

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'mint'; size?: 'sm' | 'md'; loading?: boolean };
export function Button({ variant = 'primary', size = 'md', loading, className = '', children, disabled, ...p }: BtnProps) {
  const v = {
    primary: 'bg-navy-900 text-white hover:bg-navy-700', mint: 'bg-mint-500 text-white hover:bg-mint-600',
    outline: 'border border-ice-200 bg-white text-navy-900 hover:bg-ice-50', ghost: 'text-navy-700 hover:bg-ice-100',
    danger: 'bg-red-50 text-red-700 hover:bg-red-100',
  }[variant];
  return (
    <button {...p} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm'} ${v} ${className}`}>
      {loading && <Loader2 size={16} className="animate-spin" />}{children}
    </button>
  );
}
const tones = { ice: 'bg-ice-100 text-ice-600', mint: 'bg-mint-100 text-mint-700', navy: 'bg-navy-900 text-white', amber: 'bg-amber-100 text-amber-700', gray: 'bg-slate-100 text-slate-600' };
export const Badge = ({ tone = 'ice', children }: { tone?: keyof typeof tones; children: ReactNode }) =>
  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;

export const Notice = ({ kind = 'error', children }: { kind?: 'error' | 'ok'; children: ReactNode }) => (
  <div role="alert" className={`flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${kind === 'error' ? 'bg-red-50 text-red-700' : 'bg-mint-50 text-mint-700'}`}>
    {kind === 'error' ? <AlertCircle size={16} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={16} className="mt-0.5 shrink-0" />}<span>{children}</span>
  </div>
);
export function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-ice-200 bg-white/60 px-6 py-10 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-ice-100 text-ice-500"><Icon size={22} /></div>
      <p className="font-semibold">{title}</p>{text && <p className="max-w-sm text-sm text-slate-500">{text}</p>}{action}
    </div>
  );
}
export const inputCls = 'w-full rounded-xl border border-ice-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-ice-500 focus:ring-2 focus:ring-ice-200';
export function Field({ label, hint, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-navy-800">{label}</span>
      <input {...p} className={inputCls} />{hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}
export const Avatar = ({ name, size = 36 }: { name: string; size?: number }) => (
  <div style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-ice-200 to-ice-400 text-xs font-bold text-navy-900">
    {name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
  </div>
);
