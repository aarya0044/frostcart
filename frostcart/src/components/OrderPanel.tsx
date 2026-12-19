import { useState } from 'react';
import { Check, ClipboardList, KeyRound, Lock, PackageCheck, ShoppingBag } from 'lucide-react';
import type { Group } from '../types';
import { api, useStore } from '../data/store';
import { Avatar, Badge, Button, Card, Notice } from './ui';
import { consolidate, inr, itemsTotal, payers, progress } from '../lib/rewards';

const steps = [
  { k: 'open', label: 'Open', icon: ShoppingBag }, { k: 'closed', label: 'Closed', icon: Lock },
  { k: 'placed', label: 'Placed', icon: ClipboardList }, { k: 'completed', label: 'Collected', icon: PackageCheck },
] as const;

export default function OrderPanel({ g, meId }: { g: Group; meId: string }) {
  const s = useStore(); const isHost = g.hostId === meId; const p = progress(g);
  const [err, setErr] = useState<string | null>(null);
  const idx = steps.findIndex(x => x.k === g.status);
  const list = consolidate(g); const mine = g.pickup[meId];
  return (
    <div className="space-y-4">
      <Card>
        <ol className="flex items-center justify-between">
          {steps.map((st, i) => (
            <li key={st.k} className="flex flex-1 flex-col items-center gap-1 text-xs font-semibold">
              <div className={`grid h-9 w-9 place-items-center rounded-full transition ${i <= idx ? 'bg-mint-500 text-white' : 'bg-ice-100 text-slate-400'}`}>{i < idx ? <Check size={16} /> : <st.icon size={16} />}</div>
              <span className={i <= idx ? 'text-navy-900' : 'text-slate-400'}>{st.label}</span>
            </li>
          ))}
        </ol>
        {isHost && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-ice-100 pt-4">
            {g.status === 'open' && <Button onClick={() => setErr(api.closeOrder(g.id))}><Lock size={14} />Close order & freeze cart</Button>}
            {g.status === 'closed' && <><Button variant="mint" onClick={() => setErr(api.markPlaced(g.id))}><ClipboardList size={14} />Mark order as placed</Button>
              <Button variant="outline" onClick={() => setErr(api.reopenOrder(g.id))}>Reopen cart</Button></>}
            {g.status === 'placed' && <p className="text-sm text-slate-500">Order placed. Mark members as collected below as they pick up.</p>}
            {g.status === 'completed' && <p className="text-sm font-semibold text-mint-600">All items collected ✓ {g.kind === 'permanent' && 'Start the next cycle from the Schedule page.'}</p>}
          </div>
        )}
        {!isHost && g.status === 'open' && <p className="mt-3 text-sm text-slate-500">The host will close the order and place it on the shopping platform or with a local vendor.</p>}
        {err && <div className="mt-3"><Notice>{err}</Notice></div>}
      </Card>

      {mine && (
        <Card className="border-mint-400 bg-mint-50 text-center">
          <KeyRound className="mx-auto text-mint-600" />
          <p className="mt-1 text-sm text-slate-600">Your pickup code</p>
          <p className="text-3xl font-extrabold tracking-widest text-navy-900">{mine.code}</p>
          <Badge tone={mine.collected ? 'mint' : 'amber'}>{mine.collected ? 'Collected' : 'Not collected yet'}</Badge>
        </Card>
      )}

      <Card>
        <div className="mb-2 flex items-center justify-between"><h3 className="font-bold">Consolidated shopping list</h3><span className="text-sm text-slate-500">{list.length} products</span></div>
        {list.length === 0 ? <p className="text-sm text-slate-500">Nothing in the cart yet.</p> : (
          <>
            <ul className="divide-y divide-ice-100 text-sm">{list.map(l => <li key={l.name} className="flex justify-between py-2"><span>{l.name} <b className="text-ice-600">× {l.qty}</b></span><span>{inr(l.total)}</span></li>)}</ul>
            <div className="mt-3 space-y-1 border-t border-ice-100 pt-3 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Estimated total</span><span>{inr(itemsTotal(g))}</span></div>
              {p.discountPct > 0 && <div className="flex justify-between text-mint-600"><span>Group discount ({p.discountPct}%)</span><span>−{inr(p.discountAmount)}</span></div>}
              <div className="flex justify-between text-base font-extrabold"><span>Final order amount</span><span>{inr(p.payable)}</span></div>
            </div>
          </>
        )}
      </Card>

      {(g.status === 'placed' || g.status === 'completed') && isHost && (
        <Card>
          <h3 className="mb-2 font-bold">Pickup tracker</h3>
          <ul className="divide-y divide-ice-100">
            {payers(g).map(id => {
              const u = s.users.find(x => x.id === id)!; const pk = g.pickup[id];
              return (
                <li key={id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-center gap-2"><Avatar name={u.name} size={30} /><span className="text-sm font-semibold">{u.name}</span><code className="rounded bg-ice-100 px-1.5 text-xs">{pk?.code}</code></div>
                  <Button size="sm" variant={pk?.collected ? 'outline' : 'mint'} onClick={() => setErr(api.markCollected(g.id, id, !pk?.collected))}>{pk?.collected ? 'Undo' : 'Mark collected'}</Button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
