import { useState } from 'react';
import { CheckCircle2, Copy, Info, Smartphone } from 'lucide-react';
import type { Group } from '../types';
import { api, useStore } from '../data/store';
import { Avatar, Badge, Button, Card, Empty, Notice } from './ui';
import { inr, memberDue, memberSubtotal, payers, progress, received } from '../lib/rewards';
import { Wallet } from 'lucide-react';

export default function PaymentsPanel({ g, meId }: { g: Group; meId: string }) {
  const s = useStore(); const isHost = g.hostId === meId; const p = progress(g);
  const [err, setErr] = useState<string | null>(null); const [copied, setCopied] = useState(false);
  if (g.status === 'open') return <Empty icon={Wallet} title="Payments start after the order closes" text="Dues are final only once the cart is frozen. Until then, amounts shown are committed value, not money received." />;
  const list = payers(g); const mine = list.includes(meId);
  const upiLink = `upi://pay?pa=${encodeURIComponent(g.upiId)}&pn=${encodeURIComponent('FrostCart ' + g.name)}&am=${memberDue(g, meId).toFixed(2)}&cu=INR&tn=${encodeURIComponent('FrostCart ' + g.code)}`;
  const host = s.users.find(u => u.id === g.hostId);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Committed', inr(p.total)], ['Group discount', '−' + inr(p.discountAmount)], ['Total payable', inr(p.payable)], ['Received', inr(received(g))]].map(([l, v]) => (
          <Card key={l} className="!p-4"><p className="text-xs text-slate-500">{l}</p><p className={`text-xl font-extrabold ${l === 'Group discount' ? 'text-mint-600' : ''}`}>{v}</p></Card>
        ))}
      </div>
      {mine && (
        <Card className="border-ice-300 bg-ice-50">
          <div className="flex items-center gap-2 font-bold"><Smartphone size={18} className="text-ice-600" />Your share: {inr(memberDue(g, meId))}
            <Badge tone={g.payments[meId] === 'paid' ? 'mint' : 'amber'}>{g.payments[meId]}</Badge></div>
          <p className="mt-2 text-sm text-slate-600">Pay <b>{host?.name}</b> (host) via UPI to <code className="rounded bg-white px-1.5 py-0.5">{g.upiId}</code> with note <code className="rounded bg-white px-1.5 py-0.5">FrostCart {g.code}</code>.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={upiLink} className="inline-flex items-center rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700">Open UPI app (demo link)</a>
            <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(g.upiId); setCopied(true); setTimeout(() => setCopied(false), 1500); }}><Copy size={14} />{copied ? 'Copied' : 'Copy UPI ID'}</Button>
          </div>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500"><Info size={12} />Demo only — no real payment is processed. The host confirms receipt manually.</p>
        </Card>
      )}
      {err && <Notice>{err}</Notice>}
      <Card>
        <h3 className="mb-2 font-bold">Member contributions</h3>
        <ul className="divide-y divide-ice-100">
          {list.map(id => {
            const u = s.users.find(x => x.id === id)!; const paid = g.payments[id] === 'paid';
            return (
              <li key={id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3"><Avatar name={u.name} /><div>
                  <p className="text-sm font-semibold">{id === meId ? 'You' : u.name}</p>
                  <p className="text-xs text-slate-500">{inr(memberSubtotal(g, id))} items{p.discountPct > 0 && <span className="text-mint-600"> − {p.discountPct}% group discount</span>}</p></div></div>
                <div className="flex items-center gap-2">
                  <b>{inr(memberDue(g, id))}</b>
                  <Badge tone={paid ? 'mint' : 'amber'}>{paid && <CheckCircle2 size={11} />}{paid ? 'Paid' : 'Pending'}</Badge>
                  {isHost && <Button size="sm" variant={paid ? 'outline' : 'mint'} onClick={() => setErr(api.setPayment(g.id, id, paid ? 'pending' : 'paid'))}>{paid ? 'Undo' : 'Confirm paid'}</Button>}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
