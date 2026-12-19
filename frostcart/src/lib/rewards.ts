import type { Frequency, Group, Tier } from '../types';

// Illustrative demo values. Rewards are funded by FrostCart promos / vendors / brand partners — NOT by any retailer.
export const DEFAULT_TIERS: Tier[] = [
  { id: 't1', threshold: 1000, label: 'Base group offer', discountPct: 0, perk: 'Group pricing unlocked' },
  { id: 't2', threshold: 2000, label: '3% group discount', discountPct: 3 },
  { id: 't3', threshold: 3000, label: '5% group discount', discountPct: 5 },
  { id: 't4', threshold: 5000, label: '8% group discount', discountPct: 8 },
];

export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export const initials = (name: string) => name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const toLocalInput = (iso: string) => {
  const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16);
};
export function addCycle(iso: string, f: Frequency): Date {
  const d = new Date(iso);
  if (f === 'weekly') d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1);
  return d;
}

export const itemsTotal = (g: Group) => g.items.reduce((a, i) => a + i.qty * i.price, 0);
export const memberSubtotal = (g: Group, uid: string) =>
  g.items.filter(i => i.userId === uid).reduce((a, i) => a + i.qty * i.price, 0);

/** Committed cart value drives milestones. It is NOT money received. */
export function progress(g: Group) {
  const total = itemsTotal(g);
  const tiers = [...g.tiers].sort((a, b) => a.threshold - b.threshold);
  const unlocked = tiers.filter(t => total >= t.threshold);
  const next = tiers.find(t => total < t.threshold) ?? null;
  const prev = unlocked.length ? unlocked[unlocked.length - 1].threshold : 0;
  const pct = next ? Math.min(100, Math.max(0, ((total - prev) / (next.threshold - prev)) * 100)) : 100;
  const discountPct = unlocked.reduce((m, t) => Math.max(m, t.discountPct), 0);
  return {
    total, tiers, unlocked, next, pct, remaining: next ? next.threshold - total : 0,
    discountPct, discountAmount: (total * discountPct) / 100, payable: total * (1 - discountPct / 100),
  };
}
export const memberDue = (g: Group, uid: string) => memberSubtotal(g, uid) * (1 - progress(g).discountPct / 100);
export const payers = (g: Group) => g.memberIds.filter(id => memberSubtotal(g, id) > 0);
export const isOpen = (g: Group) => g.status === 'open' && new Date(g.closesAt).getTime() > Date.now();
export const received = (g: Group) =>
  payers(g).filter(id => g.payments[id] === 'paid').reduce((a, id) => a + memberDue(g, id), 0);

export function consolidate(g: Group) {
  const m = new Map<string, { name: string; qty: number; total: number }>();
  for (const i of g.items) {
    const k = i.name.trim().toLowerCase();
    const e = m.get(k) ?? { name: i.name.trim(), qty: 0, total: 0 };
    e.qty += i.qty; e.total += i.qty * i.price; m.set(k, e);
  }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
}
