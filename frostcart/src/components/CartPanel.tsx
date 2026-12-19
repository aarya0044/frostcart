import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, ShoppingBasket, Trash2, X } from 'lucide-react';
import type { Group, Item } from '../types';
import { api, useStore } from '../data/store';
import { Avatar, Button, Card, Empty, Field, Notice, inputCls } from './ui';
import { inr, isOpen, itemsTotal, memberSubtotal } from '../lib/rewards';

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

const QUICK_ITEMS = [
  { name: 'Amul Taaza Milk 1L', price: 54 },
  { name: 'Brown Bread', price: 45 },
  { name: 'Farm Eggs (6 pcs)', price: 58 },
  { name: 'Aashirvaad Atta 5kg', price: 245 },
  { name: 'Basmati Rice 5kg', price: 460 },
  { name: 'Sunflower Oil 1L', price: 145 },
  { name: 'Fresh Tomatoes 1kg', price: 40 },
  { name: 'Red Onions 2kg', price: 75 },
];

const PRICE_HINTS: [RegExp, number][] = [
  [/lays|kurkure|chips|bingo|doritos/i, 20],
  [/maggi|noodle|yippee/i, 28],
  [/biscuit|oreo|parle|good day|marie/i, 30],
  [/milk|taaza|doodh/i, 54],
  [/bread|pav|bun/i, 45],
  [/egg/i, 58],
  [/curd|dahi|yogurt/i, 40],
  [/paneer/i, 95],
  [/butter|amul/i, 56],
  [/cheese/i, 120],
  [/atta|flour/i, 50],
  [/rice|basmati/i, 95],
  [/dal|toor|moong|masoor/i, 160],
  [/oil|ghee/i, 145],
  [/sugar|salt/i, 45],
  [/tea|chai/i, 130],
  [/coffee/i, 180],
  [/tomato|onion|potato|aloo|pyaz/i, 40],
  [/apple|banana|fruit|mango/i, 80],
  [/coke|pepsi|sprite|juice|frooti/i, 40],
];

function estimatePrice(name: string): string {
  const n = name.trim();
  if (!n) return '';
  let base = 50;
  for (const [re, p] of PRICE_HINTS) {
    if (re.test(n)) { base = p; break; }
  }
  const m = n.match(/(\d+(?:\.\d+)?)\s*(kg|g|l|ml)\b/i);
  if (m) {
    const val = parseFloat(m[1]);
    const unit = m[2].toLowerCase();
    const mult = unit === 'g' || unit === 'ml' ? val / 1000 : val;
    if (mult > 0) base = Math.max(10, Math.round(base * mult));
  }
  return String(base);
}

export default function CartPanel({ g, meId }: { g: Group; meId: string }) {
  const s = useStore();
  const frozen = !isOpen(g); const member = g.memberIds.includes(meId); const paused = g.pausedIds.includes(meId);
  const [f, setF] = useState({ name: '', qty: '1', price: '' }); const [manualPrice, setManualPrice] = useState(false); const [err, setErr] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = api.addItem(g.id, { name: f.name, qty: Number(f.qty), price: Number(f.price) });
    setErr(r); if (!r) { setF({ name: '', qty: '1', price: '' }); setManualPrice(false); }
  };
  const groups = g.memberIds.map(id => ({ user: s.users.find(u => u.id === id)!, items: g.items.filter(i => i.userId === id) })).filter(x => x.user && x.items.length);
  return (
    <div className="space-y-4">
      {member && !frozen && !paused && (
        <Card className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Quick add essentials</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUICK_ITEMS.map(q => (
                <div key={q.name} className="flex flex-col justify-between rounded-xl border border-ice-100 bg-ice-50/50 p-2.5">
                  <div>
                    <p className="text-xs font-semibold text-navy-900 line-clamp-1">{q.name}</p>
                    <p className="text-xs font-bold text-slate-600">{inr(q.price)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErr(api.addItem(g.id, { name: q.name, qty: 1, price: q.price }))}
                    className="mt-2 inline-flex items-center justify-center gap-1 rounded-lg bg-white py-1 text-xs font-bold text-mint-600 ring-1 ring-mint-500/40 hover:bg-mint-50"
                  >
                    <Plus size={12} /> Add
                  </button>
                </div>
              ))}
            </div>
          </div>
          <form onSubmit={submit} className="grid gap-3 border-t border-ice-100 pt-3 sm:grid-cols-[1fr_90px_130px_auto] sm:items-end">
            <Field label="Product" placeholder="e.g. Basmati rice 5 kg" value={f.name} onChange={e => { const name = e.target.value; setF(prev => ({ ...prev, name, price: manualPrice ? prev.price : estimatePrice(name) })); }} />
            <Field label="Qty" type="number" min={1} value={f.qty} onChange={e => setF({ ...f, qty: e.target.value })} />
            <Field label="Est. price (₹)" type="number" min={1} value={f.price} onChange={e => { setManualPrice(true); setF({ ...f, price: e.target.value }); }} />
            <Button type="submit">Add item</Button>
          </form>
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
    </div>
  );
}
