import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../data/store';
import TierEditor from '../components/TierEditor';
import { Button, Card, Field, Notice, inputCls } from '../components/ui';
import { DEFAULT_TIERS, toLocalInput } from '../lib/rewards';
import type { Frequency, Tier } from '../types';

export default function CreateGroup() {
  const nav = useNavigate(); const [sp] = useSearchParams();
  const [kind, setKind] = useState<'one-time' | 'permanent'>(sp.get('kind') === 'permanent' ? 'permanent' : 'one-time');
  const [f, setF] = useState({ name: '', description: '', location: '', closesAt: toLocalInput(new Date(Date.now() + 48 * 3600e3).toISOString()), societyOnly: false });
  const [freq, setFreq] = useState<Frequency>('monthly');
  const [tiers, setTiers] = useState<Tier[]>(DEFAULT_TIERS.map(t => ({ ...t })));
  const [err, setErr] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = api.createGroup({ ...f, kind, frequency: kind === 'permanent' ? freq : null, tiers });
    if (r.error) return setErr(r.error);
    nav(kind === 'permanent' ? `/app/permanent/${r.id}` : `/app/groups/${r.id}`);
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-extrabold">Create a group</h1>
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1 shadow-card">
        {(['one-time', 'permanent'] as const).map(k => <button type="button" key={k} onClick={() => setKind(k)} className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${kind === k ? 'bg-navy-900 text-white' : 'text-navy-700 hover:bg-ice-100'}`}>{k === 'one-time' ? 'One-time order' : 'Permanent club'}</button>)}
      </div>
      <Card className="space-y-3">
        <Field label="Group name" placeholder={kind === 'permanent' ? 'Monthly Grocery Club' : 'Sunday Staples Run'} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <label className="block"><span className="mb-1 block text-sm font-medium">Description</span><textarea rows={2} className={inputCls} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></label>
        <Field label="Pickup location" placeholder="Tower B lobby" value={f.location} onChange={e => setF({ ...f, location: e.target.value })} />
        <Field label={kind === 'permanent' ? 'First order date' : 'Closing time'} type="datetime-local" value={f.closesAt} onChange={e => setF({ ...f, closesAt: e.target.value })} />
        {kind === 'permanent' && (
          <label className="block"><span className="mb-1 block text-sm font-medium">Ordering frequency</span>
            <select className={inputCls} value={freq} onChange={e => setFreq(e.target.value as Frequency)}><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select>
            <span className="mt-1 block text-xs text-slate-500">Recurring means recurring planning — nothing is charged or ordered automatically. You confirm each cycle.</span></label>
        )}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.societyOnly} onChange={e => setF({ ...f, societyOnly: e.target.checked })} />Society-only (only residents with the same society can join)</label>
      </Card>
      <Card><h2 className="mb-1 font-bold">Reward tiers</h2><p className="mb-3 text-xs text-slate-500">Illustrative demo values — adjust to what your vendor or sponsor offers.</p><TierEditor tiers={tiers} onChange={setTiers} /></Card>
      {err && <Notice>{err}</Notice>}
      <Button type="submit" className="w-full">Create group</Button>
    </form>
  );
}
