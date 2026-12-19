import { Plus, Trash2 } from 'lucide-react';
import type { Tier } from '../types';
import { Button, inputCls } from './ui';

export default function TierEditor({ tiers, onChange, disabled }: { tiers: Tier[]; onChange: (t: Tier[]) => void; disabled?: boolean }) {
  const set = (i: number, patch: Partial<Tier>) => onChange(tiers.map((t, k) => (k === i ? { ...t, ...patch } : t)));
  return (
    <div className="space-y-2">
      {tiers.map((t, i) => (
        <div key={t.id} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2 sm:grid-cols-[110px_90px_1fr_auto]">
          <label className="text-xs text-slate-500">Cart ₹<input disabled={disabled} type="number" min={1} className={inputCls} value={t.threshold || ''} onChange={e => set(i, { threshold: Number(e.target.value) })} /></label>
          <label className="text-xs text-slate-500">Discount %<input disabled={disabled} type="number" min={0} max={50} className={inputCls} value={t.discountPct} onChange={e => set(i, { discountPct: Number(e.target.value) })} /></label>
          <label className="col-span-2 text-xs text-slate-500 sm:col-span-1">Label<input disabled={disabled} className={inputCls} value={t.label} onChange={e => set(i, { label: e.target.value })} /></label>
          <Button type="button" variant="danger" size="sm" disabled={disabled || tiers.length <= 1} onClick={() => onChange(tiers.filter((_, k) => k !== i))} aria-label="Remove tier"><Trash2 size={14} /></Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" disabled={disabled}
        onClick={() => onChange([...tiers, { id: 't' + Math.random().toString(36).slice(2, 7), threshold: (Math.max(0, ...tiers.map(t => t.threshold)) || 0) + 1000, label: '', discountPct: 2 }])}>
        <Plus size={14} />Add tier
      </Button>
    </div>
  );
}
