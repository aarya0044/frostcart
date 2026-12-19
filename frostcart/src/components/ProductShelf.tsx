import { useMemo, useState } from 'react';
import { Minus, Plus, Search } from 'lucide-react';
import type { Group } from '../types';
import { api } from '../data/store';
import { CATALOG, CATEGORIES, CONTAIN, productLabel, type Product } from '../data/catalog';
import { inr } from '../lib/rewards';

const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Product photo from /images/products/<slug>.jpg; falls back to the pack-size tile if the file is missing. */
function Tile({ p }: { p: Product }) {
  const [ok, setOk] = useState(true);
  return (
    <div className={`relative grid h-36 place-items-center overflow-hidden rounded-xl text-lg font-extrabold text-navy-700 ${CONTAIN.has(slug(p.name)) ? 'bg-white' : 'bg-ice-100'}`}>
      {ok ? <img src={`/images/products/${slug(p.name)}.jpg`} alt={p.name} loading="lazy" onError={() => setOk(false)} className={`absolute inset-0 h-full w-full ${CONTAIN.has(slug(p.name)) ? 'object-contain p-0.5' : 'object-cover'}`} /> : p.pack}
    </div>
  );
}

/** Blinkit-style shop: category row, search, product grid with Add -> quantity stepper. */
export default function ProductShelf({ g, meId, onError }: { g: Group; meId: string; onError: (e: string | null) => void }) {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('All');
  const [q, setQ] = useState('');
  const mine = useMemo(() => new Map(g.items.filter(i => i.userId === meId).map(i => [i.name, i])), [g.items, meId]);

  const list = CATALOG.filter(p =>
    (cat === 'All' || p.category === cat) && (!q.trim() || productLabel(p).toLowerCase().includes(q.trim().toLowerCase())));

  const add = (p: Product) => onError(api.addItem(g.id, { name: productLabel(p), qty: 1, price: p.price }));
  const change = (p: Product, delta: number) => {
    const it = mine.get(productLabel(p)); if (!it) return;
    onError(it.qty + delta < 1 ? api.removeItem(g.id, it.id) : api.updateItem(g.id, it.id, { name: it.name, qty: it.qty + delta, price: it.price }));
  };

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 rounded-xl border border-ice-200 bg-ice-50 px-3 py-2.5 focus-within:border-ice-500">
        <Search size={16} className="text-slate-400" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder='Search "atta", "milk", "rice"' aria-label="Search products"
          className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
      </label>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {CATEGORIES.map(c => (
          <button key={c} type="button" onClick={() => setCat(c)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${cat === c ? 'border-navy-800 bg-navy-800 text-white' : 'border-ice-200 bg-white text-slate-600 hover:bg-ice-50'}`}>{c}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ice-200 py-8 text-center text-sm text-slate-500">No match in the shop. Use "Add something else" below.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map(p => {
            const it = mine.get(productLabel(p));
            const off = p.mrp ? Math.round((1 - p.price / p.mrp) * 100) : 0;
            return (
              <div key={productLabel(p)} className="relative flex flex-col rounded-xl border border-ice-100 bg-white p-3">
                {off > 0 && <span className="absolute left-0 top-5 z-10 rounded-r bg-sun-400 px-2 py-0.5 text-[11px] font-extrabold text-navy-950">{off}% OFF</span>}
                <Tile p={p} />
                <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-navy-950">{p.name}</p>
                <p className="text-xs text-slate-500">{p.pack}</p>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div className="leading-tight">
                    <p className="text-sm font-extrabold">{inr(p.price)}</p>
                    {p.mrp && <p className="text-xs text-slate-400 line-through">{inr(p.mrp)}</p>}
                  </div>
                  {it ? (
                    <div className="flex items-center overflow-hidden rounded-lg bg-navy-800 text-white">
                      <button type="button" aria-label={`Remove one ${p.name}`} onClick={() => change(p, -1)} className="px-2 py-1.5 hover:bg-navy-700"><Minus size={14} /></button>
                      <span className="min-w-[1.5rem] text-center text-sm font-bold">{it.qty}</span>
                      <button type="button" aria-label={`Add one ${p.name}`} onClick={() => change(p, 1)} className="px-2 py-1.5 hover:bg-navy-700"><Plus size={14} /></button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => add(p)} className="rounded-lg border border-navy-800 px-4 py-1.5 text-sm font-bold text-navy-800 hover:bg-ice-100">ADD</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-xs text-slate-400">Prices are estimates until live prices are connected.</p>
    </div>
  );
}
