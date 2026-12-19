import { useEffect, useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, ShoppingBasket, Trash2, X } from 'lucide-react';
import type { Group, Item } from '../types';
import { api, useStore } from '../data/store';
import { Avatar, Button, Card, Empty, Field, Notice, inputCls } from './ui';
import { inr, isOpen, itemsTotal, memberSubtotal } from '../lib/rewards';
import ProductShelf from './ProductShelf';
import { estimatePrice, fetchLivePrice, livePricesEnabled, type LivePrice } from '../lib/prices';

function ItemRow({ g, item, mine, frozen }: { g: Group; item: Item; mine: boolean; frozen: boolean }) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: item.name, qty: String(item.qty), price: String(item.price) });
  const [err, setErr] = useState<string | null>(null);
  if (edit) {
    return (
      <li className="space-y-2 py-2">
        <div className="grid grid-cols-[1fr_64px_88px_auto] gap-2">
          <input className={inputCls} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} aria-label="Product name" />
          <input className={inputCls} type="number" value={f.qty} onChange={e => setF({ ...f, qty: e.target.value })} aria-label="Quantity" />
          <input className={inputCls} type="number" value={f.price} onChange={e => setF({ ...f, price: e.target.value })} aria-label="Price" />
          <div className="flex gap-1">
            <Button size="sm" variant="mint" aria-label="Save" onClick={() => { const r = api.updateItem(g.id, item.id, { name: f.name, qty: Number(f.qty), price: Number(f.price) }); setErr(r); if (!r) setEdit(false); }}><Check size={14} /></Button>
            <Button size="sm" variant="outline" aria-label="Cancel" onClick={() => { setEdit(false); setErr(null); }}><X size={14} /></Button>
          </div>
        </div>
        {err && <Notice>{err}</Notice>}
      </li>
    );
  }
  return (
    <li className="flex items-center justify-between gap-2 py-2 text-sm">
      <span>{item.name} <span className="text-slate-400">× {item.qty} @ {inr(item.price)}</span></span>
      <span className="flex items-center gap-1">
        <b>{inr(item.qty * item.price)}</b>
        {mine && !frozen && (<>
          <button className="rounded-lg p-1.5 text-slate-400 hover:bg-ice-100 hover:text-navy-900" onClick={() => setEdit(true)} aria-label="Edit item"><Pencil size={14} /></button>
          <button className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => api.removeItem(g.id, item.id)} aria-label="Delete item"><Trash2 size={14} /></button>
        </>)}
      </span>
    </li>
  );
}

export default function CartPanel({ g, meId }: { g: Group; meId: string }) {
  const s = useStore();
  const frozen = !isOpen(g); const member = g.memberIds.includes(meId); const paused = g.pausedIds.includes(meId);
  const [f, setF] = useState({ name: '', qty: '1', price: '' }); const [manualPrice, setManualPrice] = useState(false); const [err, setErr] = useState<string | null>(null);
  const [live, setLive] = useState<LivePrice | null>(null);
  // Upgrade the instant estimate with a live ONDC price (debounced). Skipped once the user types a price by hand.
  useEffect(() => {
    setLive(null);
    if (!livePricesEnabled || manualPrice) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      const lp = await fetchLivePrice(f.name, undefined, ctl.signal);
      if (lp && !ctl.signal.aborted) { setLive(lp); setF(prev => ({ ...prev, price: String(lp.price) })); }
    }, 600);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [f.name, manualPrice]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = api.addItem(g.id, { name: f.name, qty: Number(f.qty), price: Number(f.price) });
    setErr(r); if (!r) { setF({ name: '', qty: '1', price: '' }); setManualPrice(false); }
  };
  const groups = g.memberIds.map(id => ({ user: s.users.find(u => u.id === id)!, items: g.items.filter(i => i.userId === id) })).filter(x => x.user && x.items.length);
  return (
    <div className="space-y-4 pb-16">
      {member && !frozen && !paused && (
        <Card className="space-y-4">
          <ProductShelf g={g} meId={meId} onError={setErr} />
          <details className="border-t border-ice-100 pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-navy-700">Add something else</summary>
            <div className="mt-3">
          <form onSubmit={submit} className="grid gap-3 border-t border-ice-100 pt-3 sm:grid-cols-[1fr_90px_130px_auto] sm:items-end">
            <Field label="Product" placeholder="e.g. Basmati rice 5 kg" value={f.name} onChange={e => { const name = e.target.value; setF(prev => ({ ...prev, name, price: manualPrice ? prev.price : estimatePrice(name) })); }} />
            <Field label="Qty" type="number" min={1} value={f.qty} onChange={e => setF({ ...f, qty: e.target.value })} />
            <Field label={live ? "Live price (₹)" : "Est. price (₹)"} type="number" min={1} value={f.price} onChange={e => { setManualPrice(true); setF({ ...f, price: e.target.value }); }} />
            <Button type="submit">Add item</Button>
            {live && <p className="col-span-full text-xs text-emerald-700">Live ONDC price · {live.matchedName} · {live.seller}</p>}
          </form>
            </div>
          </details>
          {err && <div className="mt-3"><Notice>{err}</Notice></div>}
        </Card>
      )}
      {!member && <Notice>Join this group to add items to the shared cart.</Notice>}
      {member && paused && <Notice>You paused this group — resume it from the Clubs page to add items.</Notice>}
      {frozen && <Notice>The cart is frozen — {g.status === 'open' ? 'the closing time has passed.' : `the order is ${g.status}.`}</Notice>}
      {groups.length === 0 ? (
        <Empty icon={ShoppingBasket} title="The shared cart is empty" text="Be the first to add something — everyone's items and subtotals appear here live." />
      ) : (
        <>
          {groups.map(({ user, items }) => (
            <Card key={user.id}>
              <div className="mb-1 flex items-center justify-between">
                <div className="flex items-center gap-2"><Avatar name={user.name} size={30} /><b className="text-sm">{user.id === meId ? 'You' : user.name}</b></div>
                <span className="text-sm text-slate-500">Subtotal <b className="text-navy-900">{inr(memberSubtotal(g, user.id))}</b></span>
              </div>
              <ul className="divide-y divide-ice-100">{items.map(i => <ItemRow key={i.id} g={g} item={i} mine={i.userId === meId} frozen={frozen} />)}</ul>
            </Card>
          ))}
          <div className="flex items-center justify-between rounded-2xl bg-navy-900 px-5 py-4 text-white">
            <span className="text-sm text-ice-200">Combined committed value</span><span className="text-2xl font-extrabold">{inr(itemsTotal(g))}</span>
          </div>
        </>
      )}
      {member && !frozen && !paused && g.items.some(i => i.userId === meId) && (
        <div className="fixed inset-x-0 bottom-16 z-10 px-4 md:bottom-4">
          <div className="mx-auto flex max-w-5xl items-center justify-between rounded-xl bg-navy-800 px-4 py-3 text-white">
            <div className="text-sm"><b>{g.items.filter(i => i.userId === meId).reduce((n, i) => n + i.qty, 0)} items</b><span className="ml-2 text-ice-200">in your cart</span></div>
            <div className="text-sm">Your subtotal <b className="ml-1 text-base">{inr(memberSubtotal(g, meId))}</b></div>
          </div>
        </div>
      )}
    </div>
  );
}
