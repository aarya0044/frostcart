/**
 * PROTOTYPE DATA LAYER (localStorage). Not an AWS backend.
 * UI code only talks to `api` + `useStore`. For the AWS phase, re-implement `api` against
 * API Gateway/Lambda/DynamoDB (and Cognito for auth) and keep the same method signatures.
 * Cross-tab sync (storage event) lets you demo "live" updates by opening two browser tabs.
 */
import { useSyncExternalStore } from 'react';
import type { Frequency, Group, Role, State, Tier } from '../types';
import { seedState } from './seed';
import { addCycle, DEMO_COUPONS, DEMO_VENDORS, isOpen, memberSubtotal, payers, progress } from '../lib/rewards';

const KEY = 'frostcart:v1';
const load = (): State => {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as State; } catch { /* fall through */ }
  const s = seedState(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } return s;
};
let state: State = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
function commit(next: State) { state = next; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } emit(); }
window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { state = JSON.parse(e.newValue) as State; emit(); } });
export const useStore = (): State => useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => state);

type Mut = (s: State) => string | void;
function mutate(fn: Mut): string | null {
  const next: State = structuredClone(state);
  const err = fn(next); if (err) return err;
  commit(next); return null;
}
const rid = () => Math.random().toString(36).slice(2, 10);
const rcode = (n = 6, prefix = '') => prefix + Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const find = (s: State, id: string) => s.groups.find(g => g.id === id);
const meOf = (s: State) => s.users.find(u => u.id === s.currentUserId);
function hostGroup(s: State, gid: string): Group | string {
  const u = meOf(s); if (!u) return 'Please log in';
  const g = find(s, gid); if (!g) return 'Group not found';
  return g.hostId === u.id ? g : 'Only the host can do this';
}
function cleanTiers(t: Tier[]): Tier[] | string {
  if (!t.length) return 'Add at least one reward tier';
  const seen = new Set<number>();
  for (const x of t) {
    if (!Number.isFinite(x.threshold) || !(x.threshold > 0)) return 'Each threshold must be greater than ₹0';
    if (!Number.isFinite(x.discountPct) || x.discountPct < 0 || x.discountPct > 50) return 'Discount must be between 0% and 50%';
    if (seen.has(x.threshold)) return 'Two tiers share the same threshold';
    seen.add(x.threshold);
  }
  return [...t].sort((a, b) => a.threshold - b.threshold).map(x => ({ ...x, label: x.label.trim() || `${x.discountPct}% group discount` }));
}

export interface NewGroup { name: string; description: string; location: string; kind: 'one-time' | 'permanent'; closesAt: string; societyOnly: boolean; frequency: Frequency | null; tiers: Tier[] }

export const api = {
  register(i: { name: string; email: string; password: string; society: string; role: Role }) {
    return mutate(s => {
      if (!i.name.trim()) return 'Please enter your name';
      if (!/^\S+@\S+\.\S+$/.test(i.email)) return 'Enter a valid email address';
      if (i.password.length < 6) return 'Password must be at least 6 characters';
      if (!i.society.trim()) return 'Enter your society / hostel / office';
      if (s.users.some(u => u.email.toLowerCase() === i.email.toLowerCase())) return 'That email is already registered';
      const u = { id: 'u_' + rid(), name: i.name.trim(), email: i.email.trim(), password: i.password, society: i.society.trim(), role: i.role };
      s.users.push(u); s.currentUserId = u.id;
    });
  },
  login(email: string, password: string) {
    return mutate(s => {
      const u = s.users.find(x => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password);
      if (!u) return 'Incorrect email or password';
      s.currentUserId = u.id;
    });
  },
  logout() { return mutate(s => { s.currentUserId = null; }); },
  updateProfile(p: { name: string; society: string; role: Role }) {
    return mutate(s => {
      const u = meOf(s); if (!u) return 'Please log in';
      if (!p.name.trim() || !p.society.trim()) return 'Name and society are required';
      u.name = p.name.trim(); u.society = p.society.trim(); u.role = p.role;
    });
  },
  resetDemo() { commit(seedState()); },

  createGroup(i: NewGroup): { error: string | null; id: string | null } {
    let id = '';
    const error = mutate(s => {
      const u = meOf(s); if (!u) return 'Please log in';
      if (!i.name.trim()) return 'Give your group a name';
      if (!i.location.trim()) return 'Add a pickup location';
      if (!i.closesAt || new Date(i.closesAt).getTime() <= Date.now()) return 'Closing / next order time must be in the future';
      if (i.kind === 'permanent' && !i.frequency) return 'Choose weekly or monthly';
      const tiers = cleanTiers(i.tiers); if (typeof tiers === 'string') return tiers;
      const g: Group = {
        id: 'g_' + rid(), name: i.name.trim(), description: i.description.trim(), location: i.location.trim(), society: u.society,
        hostId: u.id, kind: i.kind, code: rcode(6), closesAt: new Date(i.closesAt).toISOString(), status: 'open', tiers,
        memberIds: [u.id], pausedIds: [], items: [], payments: {}, pickup: {}, societyOnly: i.societyOnly,
        frequency: i.kind === 'permanent' ? i.frequency : null, cycle: 1, history: [], upiId: u.name.split(' ')[0].toLowerCase() + '@frostcart',
      };
      s.groups.unshift(g); id = g.id;
    });
    return { error, id: error ? null : id };
  },
  findByCode(code: string) { return state.groups.find(g => g.code === code.trim().toUpperCase()) ?? null; },
  joinGroup(gid: string) {
    return mutate(s => {
      const u = meOf(s); if (!u) return 'Please log in';
      const g = find(s, gid); if (!g) return 'Group not found';
      if (g.memberIds.includes(u.id)) return 'You are already in this group';
      if (g.status !== 'open') return 'This group is no longer accepting members';
      if (g.kind === 'one-time' && !isOpen(g)) return 'This group has closed';
      if (g.societyOnly && g.society.toLowerCase() !== u.society.toLowerCase()) return `This is a society-only group for ${g.society}`;
      g.memberIds.push(u.id);
    });
  },
  leaveGroup(gid: string) {
    return mutate(s => {
      const u = meOf(s); if (!u) return 'Please log in';
      const g = find(s, gid); if (!g || !g.memberIds.includes(u.id)) return 'You are not in this group';
      if (g.hostId === u.id) return 'The host cannot leave. Delete the group instead.';
      if (g.status !== 'open' && memberSubtotal(g, u.id) > 0) return 'The order is closed — you can no longer leave with items in the cart';
      g.memberIds = g.memberIds.filter(x => x !== u.id); g.pausedIds = g.pausedIds.filter(x => x !== u.id);
      g.items = g.items.filter(i => i.userId !== u.id);
    });
  },
  deleteGroup(gid: string) {
    return mutate(s => { const g = hostGroup(s, gid); if (typeof g === 'string') return g; s.groups = s.groups.filter(x => x.id !== gid); });
  },

  addItem(gid: string, i: { name: string; qty: number; price: number }) {
    return mutate(s => {
      const u = meOf(s); const g = find(s, gid); if (!u || !g) return 'Group not found';
      if (!g.memberIds.includes(u.id)) return 'Join the group to add items';
      if (g.pausedIds.includes(u.id)) return 'You paused this group — resume to add items';
      if (!isOpen(g)) return 'The cart is frozen';
      if (!i.name.trim()) return 'Enter a product name';
      if (!Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99) return 'Quantity must be a whole number from 1 to 99';
      if (!(i.price > 0) || i.price > 100000) return 'Enter an estimated price above ₹0';
      g.items.push({ id: 'i' + rid(), userId: u.id, name: i.name.trim(), qty: i.qty, price: Math.round(i.price * 100) / 100 });
    });
  },
  updateItem(gid: string, itemId: string, i: { name: string; qty: number; price: number }) {
    return mutate(s => {
      const u = meOf(s); const g = find(s, gid); if (!u || !g) return 'Group not found';
      const it = g.items.find(x => x.id === itemId); if (!it || it.userId !== u.id) return 'You can only edit your own items';
      if (!isOpen(g)) return 'The cart is frozen';
      if (!i.name.trim()) return 'Enter a product name';
      if (!Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99) return 'Quantity must be a whole number from 1 to 99';
      if (!(i.price > 0) || i.price > 100000) return 'Enter an estimated price above ₹0';
      it.name = i.name.trim(); it.qty = i.qty; it.price = Math.round(i.price * 100) / 100;
    });
  },
  removeItem(gid: string, itemId: string) {
    return mutate(s => {
      const u = meOf(s); const g = find(s, gid); if (!u || !g) return 'Group not found';
      const it = g.items.find(x => x.id === itemId); if (!it || it.userId !== u.id) return 'You can only delete your own items';
      if (!isOpen(g)) return 'The cart is frozen';
      g.items = g.items.filter(x => x.id !== itemId);
    });
  },
  setTiers(gid: string, tiers: Tier[]) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status !== 'open') return 'Rewards are locked once the order closes';
      const t = cleanTiers(tiers); if (typeof t === 'string') return t; g.tiers = t;
    });
  },

  closeOrder(gid: string) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status !== 'open') return 'Already closed';
      if (!g.items.length) return 'Cart is empty — nothing to close';
      g.status = 'closed';
      g.payments = {}; payers(g).forEach(id => { g.payments[id] = 'pending'; });
    });
  },
  reopenOrder(gid: string) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status !== 'closed') return 'Only a closed (not yet placed) order can be reopened';
      if (Object.values(g.payments).includes('paid')) return 'Payments already confirmed — cannot reopen';
      g.status = 'open'; g.payments = {};
      if (new Date(g.closesAt).getTime() <= Date.now()) g.closesAt = new Date(Date.now() + 24 * 3600e3).toISOString();
    });
  },
  markPlaced(gid: string) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status !== 'closed') return 'Close the order first';
      g.status = 'placed'; g.pickup = {};
      const used = new Set<string>();
      payers(g).forEach(id => {
        let c = rcode(4, 'FC-'); while (used.has(c)) c = rcode(4, 'FC-'); used.add(c); g.pickup[id] = { code: c, collected: false };
      });
    });
  },
  setPayment(gid: string, uid: string, status: 'pending' | 'paid') {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status === 'open') return 'Close the order before tracking payments';
      if (!(uid in g.payments)) return 'Member has no amount due';
      g.payments[uid] = status;
    });
  },
  markCollected(gid: string, uid: string, collected: boolean) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status !== 'placed' && g.status !== 'completed') return 'Place the order first';
      if (!g.pickup[uid]) return 'No pickup code for this member';
      g.pickup[uid].collected = collected;
      g.status = Object.values(g.pickup).every(p => p.collected) ? 'completed' : 'placed';
      // Loyalty points are earned once, when the whole order is completed (not when it is merely placed).
      if (g.status === 'completed' && !g.pointsAwarded) {
        g.pointsAwarded = true;
        payers(g).forEach(id => {
          const member = s.users.find(u => u.id === id);
          if (member) member.loyaltyPoints = (member.loyaltyPoints ?? 0) + Math.max(5, Math.floor(memberSubtotal(g, id) / 100));
        });
      }
    });
  },

  setSchedule(gid: string, frequency: Frequency, nextLocal: string) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.kind !== 'permanent') return 'Only permanent groups have a schedule';
      const d = new Date(nextLocal); if (isNaN(d.getTime()) || d.getTime() <= Date.now()) return 'Next order date must be in the future';
      g.frequency = frequency; g.closesAt = d.toISOString();
    });
  },
  togglePause(gid: string) {
    return mutate(s => {
      const u = meOf(s); const g = find(s, gid); if (!u || !g || !g.memberIds.includes(u.id)) return 'You are not in this group';
      g.pausedIds = g.pausedIds.includes(u.id) ? g.pausedIds.filter(x => x !== u.id) : [...g.pausedIds, u.id];
    });
  },
  /** Recurring = recurring *planning*. Host confirms each cycle; nothing is charged or ordered automatically. */
  startNextCycle(gid: string) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.kind !== 'permanent' || !g.frequency) return 'Only permanent groups have cycles';
      if (g.status === 'open') return 'Close the current cycle first';
      const p = progress(g);
      g.history.push({ cycle: g.cycle, closedOn: new Date().toISOString(), total: p.total, discountPct: p.discountPct, items: g.items.length, members: payers(g).length, savedItems: [...g.items] });
      let next = addCycle(g.closesAt, g.frequency);
      while (next.getTime() <= Date.now()) next = addCycle(next.toISOString(), g.frequency);
      g.cycle += 1; g.closesAt = next.toISOString(); g.status = 'open'; g.items = []; g.payments = {}; g.pickup = {}; g.appliedCoupon = null; g.lastReminderAt = null; g.pointsAwarded = false;
    });
  },
  applyCoupon(gid: string, code: string | null) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status !== 'open') return 'Coupons are locked once the order closes';
      if (!code) { g.appliedCoupon = null; return; }
      const c = DEMO_COUPONS.find(x => x.code === code.trim().toUpperCase());
      if (!c) return 'Invalid coupon code';
      if (c.kind === 'vendor' && !g.vendorId) return 'Assign a local vendor first to use this coupon';
      g.appliedCoupon = c.code;
    });
  },
  assignVendor(gid: string, vendorId: string | null, fulfillment: 'pickup' | 'delivery' = 'pickup') {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status !== 'open') return 'Cannot change vendor after closing';
      if (vendorId && !DEMO_VENDORS.some(v => v.id === vendorId)) return 'Vendor not found';
      g.vendorId = vendorId; g.fulfillment = fulfillment;
    });
  },
  sendReminder(gid: string) {
    return mutate(s => {
      const g = hostGroup(s, gid); if (typeof g === 'string') return g;
      if (g.status !== 'open') return 'Order is already closed';
      g.lastReminderAt = new Date().toISOString();
    });
  },
  repeatCycle(gid: string, cycleNum: number) {
    return mutate(s => {
      const u = meOf(s); const g = find(s, gid); if (!u || !g) return 'Group not found';
      if (!g.memberIds.includes(u.id)) return 'Join the group first';
      if (!isOpen(g)) return 'The cart is frozen';
      const rec = g.history.find(h => h.cycle === cycleNum);
      if (!rec || !rec.savedItems?.length) return 'No saved items found for this cycle';
      if (g.pausedIds.includes(u.id)) return 'You paused this group — resume to add items';
      // Only the caller's own items, and never twice: skip anything already in their cart.
      const have = new Set(g.items.filter(i => i.userId === u.id).map(i => i.name.trim().toLowerCase()));
      const toAdd = rec.savedItems.filter(i => i.userId === u.id && !have.has(i.name.trim().toLowerCase()));
      if (!rec.savedItems.some(i => i.userId === u.id)) return 'You had no items in that cycle';
      if (!toAdd.length) return 'Those items are already in your cart';
      toAdd.forEach(i => g.items.push({ id: 'i' + rid(), userId: u.id, name: i.name, qty: i.qty, price: i.price }));
    });
  },
};
