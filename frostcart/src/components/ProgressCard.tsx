import { CheckCircle2, Gift, Package, Users, Wallet } from 'lucide-react';
import type { Group } from '../types';
import { inr, progress, received } from '../lib/rewards';

export function MiniProgress({ g }: { g: Group }) {
  const p = progress(g);
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-ice-100">
        <div className="h-full rounded-full bg-gradient-to-r from-ice-400 to-mint-500 transition-all duration-700" style={{ width: `${p.pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {p.next ? <>{inr(p.remaining)} to <b className="text-navy-800">{p.next.label}</b></> : <span className="font-semibold text-mint-600">All rewards unlocked 🎉</span>}
      </p>
    </div>
  );
}

/** Live group progress. Re-renders instantly on any store change (and across tabs). */
export default function ProgressCard({ g }: { g: Group }) {
  const p = progress(g);
  const stat = (Icon: typeof Users, label: string, v: string) => (
    <div className="rounded-xl bg-white/10 p-3"><Icon size={16} className="text-ice-300" /><p className="mt-1 text-lg font-bold">{v}</p><p className="text-xs text-ice-200">{label}</p></div>
  );
  return (
    <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-600 p-5 text-white shadow-xl sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ice-300">Committed cart value</p>
          <p className="text-4xl font-extrabold tracking-tight transition-all">{inr(p.total)}</p>
        </div>
        {p.discountPct > 0 && (
          <div className="rounded-2xl bg-mint-500/20 px-3 py-2 text-right ring-1 ring-mint-400/40">
            <p className="text-xs text-mint-100">Group discount</p><p className="text-xl font-bold text-mint-400">{p.discountPct}% off</p>
          </div>
        )}
      </div>
      <div className="mt-5">
        <div className="mb-2 flex justify-between text-sm">
          <span className="text-ice-200">{p.next ? <>Next: <b className="text-white">{p.next.label}</b> at {inr(p.next.threshold)}</> : 'Top tier reached'}</span>
          <span className="font-bold">{Math.round(p.pct)}%</span>
        </div>
        <div className="h-4 overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-gradient-to-r from-ice-300 to-mint-400 shadow-[0_0_16px_rgba(52,211,153,.6)] transition-all duration-700 ease-out" style={{ width: `${p.pct}%` }} />
        </div>
        <p className="mt-2 text-sm font-semibold text-mint-400">{p.next ? `${inr(p.remaining)} remaining to unlock` : 'You unlocked every reward 🎉'}</p>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {stat(Users, 'members joined', String(g.memberIds.length))}
        {stat(Package, 'items in cart', String(g.items.length))}
        {stat(Gift, 'benefits unlocked', String(p.unlocked.length))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {p.tiers.map(t => {
          const on = p.total >= t.threshold;
          return (
            <span key={t.id} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${on ? 'bg-mint-500 text-white' : 'bg-white/10 text-ice-200'}`}>
              {on && <CheckCircle2 size={12} />}{inr(t.threshold)} · {t.label}
            </span>
          );
        })}
        {p.groupSizeBonusPct > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/40">
            <CheckCircle2 size={12} /> +{p.groupSizeBonusPct}% group-size bonus
          </span>
        )}
        {p.bulkBonusPct > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/20 px-3 py-1 text-xs font-semibold text-sky-200 ring-1 ring-sky-400/40">
            <CheckCircle2 size={12} /> +{p.bulkBonusPct}% bulk-qty bonus
          </span>
        )}
        {p.couponCode && (
          <span className="inline-flex items-center gap-1 rounded-full bg-mint-400/20 px-3 py-1 text-xs font-semibold text-mint-200 ring-1 ring-mint-400/40">
            <CheckCircle2 size={12} /> Coupon {p.couponCode} applied
          </span>
        )}
      </div>
      {g.status !== 'open' && (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/10 p-3 text-sm">
          <Wallet size={16} className="text-ice-300" />
          <span>Payments received <b>{inr(received(g))}</b> of <b>{inr(p.payable)}</b> due <span className="text-ice-300">(committed ≠ paid)</span></span>
        </div>
      )}
    </div>
  );
}
