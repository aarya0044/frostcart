import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useStore } from '../data/store';
import { Avatar, Badge, Button, Card, Empty, Field, Notice, inputCls } from '../components/ui';
import { inr, memberDue, memberSubtotal } from '../lib/rewards';
import { Receipt } from 'lucide-react';
import type { Role } from '../types';

export default function Profile() {
  const s = useStore(); const me = s.users.find(u => u.id === s.currentUserId)!;
  const [f, setF] = useState({ name: me.name, society: me.society, role: me.role });
  const [msg, setMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const rows = s.groups.filter(g => g.memberIds.includes(me.id) && memberSubtotal(g, me.id) > 0 && g.status !== 'open');
  const past = s.groups.flatMap(g => g.history.length && g.memberIds.includes(me.id) ? g.history.map(h => ({ g, h })) : []);
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3"><Avatar name={me.name} size={52} /><div><h1 className="text-2xl font-extrabold">{me.name}</h1><p className="text-sm text-slate-500">{me.email} · <Badge>{me.role}</Badge></p></div></div>
        <div className="rounded-2xl bg-ice-100 px-4 py-2 text-right ring-1 ring-ice-300">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">Loyalty points</p>
          <p className="text-xl font-extrabold text-forest">{me.loyaltyPoints ?? 0} pts</p>
        </div>
      </div>
      <Card className="space-y-3">
        <Field label="Name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <Field label="Society / hostel / office" value={f.society} onChange={e => setF({ ...f, society: e.target.value })} />
        <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.25em]">Role</span><select className={inputCls} value={f.role} onChange={e => setF({ ...f, role: e.target.value as Role })}><option value="member">Member</option><option value="host">Group host</option><option value="vendor">Local vendor</option></select></label>
        {msg && <Notice kind={msg.k}>{msg.t}</Notice>}
        <Button onClick={() => { const r = api.updateProfile(f); setMsg(r ? { k: 'error', t: r } : { k: 'ok', t: 'Profile saved' }); }}>Save profile</Button>
      </Card>
      <Card>
        <h2 className="mb-2 font-bold">Order history</h2>
        {rows.length === 0 && past.length === 0 ? <Empty icon={Receipt} title="No past orders yet" text="Closed orders and completed club cycles show up here." /> : (
          <ul className="divide-y divide-ice-100 text-sm">
            {rows.map(g => <li key={g.id} className="flex items-center justify-between py-2.5"><Link className="font-semibold text-ice-600" to={`/app/groups/${g.id}`}>{g.name}</Link><span>{inr(memberDue(g, me.id))} <Badge tone="amber">{g.status}</Badge></span></li>)}
            {past.map(({ g, h }) => <li key={g.id + h.cycle} className="flex items-center justify-between py-2.5"><span>{g.name} <span className="text-slate-400">· cycle #{h.cycle}</span></span><span>{inr(h.total)} group total</span></li>)}
          </ul>
        )}
      </Card>
      <Card><h2 className="mb-1 font-bold">Demo data</h2><p className="mb-3 text-xs text-slate-500">Prototype data lives in your browser (localStorage). Reset restores the seeded demo and logs you out.</p>
        <Button variant="danger" onClick={() => { if (confirm('Reset all demo data?')) api.resetDemo(); }}>Reset demo data</Button></Card>
    </div>
  );
}
