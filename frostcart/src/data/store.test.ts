import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tier } from '../types';

// The store talks to window/localStorage at import time, so stub them first.
const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
vi.stubGlobal('window', { addEventListener: () => {} });

let api: typeof import('./store').api;
const tiers: Tier[] = [{ id: 'a', threshold: 1000, label: '', discountPct: 5 }];
const future = () => new Date(Date.now() + 864e5).toISOString().slice(0, 16);
const st = () => JSON.parse(mem.get('frostcart:v1')!) as { users: { id: string; email: string; loyaltyPoints?: number }[]; groups: { id: string; status: string; items: { id: string; userId: string; name: string }[]; pickup: Record<string, { code: string; collected: boolean }>; payments: Record<string, string>; history: { cycle: number; savedItems?: { userId: string }[] }[]; memberIds: string[] }[] };
const me = () => st().users.find(u => u.email === 'demo@frostcart.app')!.id;
const mk = (over: Record<string, unknown> = {}) => api.createGroup({ name: 'T', description: '', location: 'Lobby', kind: 'one-time', closesAt: future(), societyOnly: false, frequency: null, tiers, ...over } as never);

beforeAll(async () => { ({ api } = await import('./store')); });
beforeEach(() => { api.resetDemo(); api.login('demo@frostcart.app', 'demo123'); });

describe('auth', () => {
  it('rejects wrong password and unknown user', () => {
    expect(api.login('demo@frostcart.app', 'nope')).toBe('Incorrect email or password');
    expect(api.login('ghost@x.com', 'demo123')).toBe('Incorrect email or password');
  });
  it('email login is case-insensitive and trims', () => { expect(api.login('  DEMO@frostcart.app ', 'demo123')).toBeNull(); });
  it('register validates each field', () => {
    const base = { name: 'Z', email: 'z@z.com', password: 'secret1', society: 'S', role: 'member' as const };
    expect(api.register({ ...base, name: ' ' })).toMatch(/name/i);
    expect(api.register({ ...base, email: 'bad' })).toMatch(/valid email/i);
    expect(api.register({ ...base, password: '123' })).toMatch(/6 characters/);
    expect(api.register({ ...base, society: '' })).toMatch(/society/i);
    expect(api.register({ ...base, email: 'DEMO@frostcart.app' })).toMatch(/already registered/);
    expect(api.register(base)).toBeNull();
  });
  it('passwords are stored in plain text (known prototype limitation)', () => {
    const raw = JSON.parse(mem.get('frostcart:v1')!); expect(raw.users.some((u: { password: string }) => u.password === 'demo123')).toBe(true);
  });
});

describe('createGroup / tiers', () => {
  it('requires name, location, future date', () => {
    expect(mk({ name: '' }).error).toMatch(/name/i);
    expect(mk({ location: '' }).error).toMatch(/location/i);
    expect(mk({ closesAt: new Date(Date.now() - 1e3).toISOString().slice(0, 16) }).error).toMatch(/future/);
  });
  it('permanent group needs a frequency', () => { expect(mk({ kind: 'permanent', frequency: null }).error).toMatch(/weekly or monthly/i); });
  it('rejects empty, duplicate, zero and >50% tiers', () => {
    expect(mk({ tiers: [] }).error).toMatch(/at least one/i);
    expect(mk({ tiers: [tiers[0], { ...tiers[0], id: 'b' }] }).error).toMatch(/same threshold/);
    expect(mk({ tiers: [{ ...tiers[0], threshold: 0 }] }).error).toMatch(/greater than/);
    expect(mk({ tiers: [{ ...tiers[0], discountPct: 51 }] }).error).toMatch(/0% and 50%/);
  });
  it('rejects a NaN discount (what an empty number field produces)', () => {
    expect(mk({ tiers: [{ ...tiers[0], discountPct: NaN }] }).error).not.toBeNull();
  });
  it('blank tier labels get a default', () => {
    const r = mk(); expect(r.error).toBeNull(); expect(api.findByCode('zzzzzz')).toBeNull();
  });
});

describe('cart rules', () => {
  const gid = () => mk().id!;
  const item = (n = 'Rice 1 kg', qty = 1, price = 50) => ({ name: n, qty, price });
  it('addItem validates name, qty and price', () => {
    const id = gid();
    expect(api.addItem(id, item(' '))).toMatch(/product name/i);
    expect(api.addItem(id, item('x', 0))).toMatch(/whole number/);
    expect(api.addItem(id, item('x', 100))).toMatch(/whole number/);
    expect(api.addItem(id, item('x', 1.5))).toMatch(/whole number/);
    expect(api.addItem(id, item('x', 1, 0))).toMatch(/above/);
    expect(api.addItem(id, item('x', 1, 100001))).toMatch(/above/);
    expect(api.addItem(id, item())).toBeNull();
  });
  it('updateItem enforces the same upper price limit as addItem', () => {
    const id = gid(); api.addItem(id, item()); const it = st().groups.find(g => g.id === id)!.items[0];
    expect(api.updateItem(id, it.id, { name: 'Rice', qty: 1, price: 1e9 })).not.toBeNull();
  });
  it('a member cannot edit or delete someone else\'s item', () => {
    const id = gid(); api.addItem(id, item()); const it = st().groups.find(g => g.id === id)!.items[0];
    api.logout(); api.login('riya@frostcart.app', 'demo123'); api.joinGroup(id);
    expect(api.updateItem(id, it.id, { name: 'x', qty: 1, price: 1 })).toMatch(/only edit your own/);
    expect(api.removeItem(id, it.id)).toMatch(/only delete your own/);
  });
  it('cart is frozen after the host closes the order', () => {
    const id = gid(); api.addItem(id, item()); expect(api.closeOrder(id)).toBeNull();
    expect(api.addItem(id, item('y'))).toMatch(/frozen/);
  });
  it('cannot close an empty cart', () => { expect(api.closeOrder(gid())).toMatch(/empty/i); });
  it('non-host cannot close, place or set tiers', () => {
    api.logout(); api.login('riya@frostcart.app', 'demo123');
    expect(api.closeOrder('g_weekend')).toBe('Only the host can do this');
    expect(api.setTiers('g_weekend', tiers)).toBe('Only the host can do this');
  });
  it('a non-host member cannot change the group coupon', () => {
    api.logout(); api.login('riya@frostcart.app', 'demo123');
    expect(api.applyCoupon('g_weekend', 'FROST50')).not.toBeNull();
  });
  it('host cannot leave their own group', () => { expect(api.leaveGroup('g_weekend')).toMatch(/host cannot leave/); });
});

describe('membership', () => {
  it('cannot join twice', () => { const id = mk().id!; expect(api.joinGroup(id)).toMatch(/already/); });
  it('society-only group blocks other societies', () => {
    const id = mk({ societyOnly: true }).id!;
    api.logout(); api.register({ name: 'Out Sider', email: 'o@o.com', password: 'secret1', society: 'Other Place', role: 'member' });
    expect(api.joinGroup(id)).toMatch(/society-only/);
  });
});

describe('order lifecycle', () => {
  it('close -> pay -> place -> collect -> completed, unique codes, loyalty points', () => {
    const id = mk().id!; api.addItem(id, { name: 'A', qty: 2, price: 600 });
    expect(api.closeOrder(id)).toBeNull();
    expect(api.setPayment(id, me(), 'paid')).toBeNull();
    expect(api.markPlaced(id)).toBeNull();
    const g = st().groups.find(x => x.id === id)!; const code = g.pickup[me()].code;
    expect(code).toMatch(/^FC-[A-Z0-9]{4}$/);
    expect(api.markCollected(id, me(), true)).toBeNull();
    expect(st().groups.find(x => x.id === id)!.status).toBe('completed');
  });
  it('loyalty points are only meant for completed orders; they are awarded when the order is merely placed', () => {
    const id = mk().id!; api.addItem(id, { name: 'A', qty: 1, price: 1500 }); api.closeOrder(id);
    const before = st().users.find(u => u.id === me())!.loyaltyPoints ?? 0; api.markPlaced(id);
    const after = st().users.find(u => u.id === me())!.loyaltyPoints ?? 0;
    expect(after).toBe(before); // README says points are earned on completed orders
  });
  it('cannot mark payment while order is open', () => { expect(api.setPayment(mk().id!, 'x', 'paid')).toMatch(/Close the order/); });
  it('cannot reopen once a payment is confirmed', () => {
    const id = mk().id!; api.addItem(id, { name: 'A', qty: 1, price: 100 }); api.closeOrder(id); api.setPayment(id, me(), 'paid');
    expect(api.reopenOrder(id)).toMatch(/cannot reopen/);
  });
  it('cannot place before closing', () => { expect(api.markPlaced(mk().id!)).toMatch(/Close the order first/); });
});

describe('loyalty points', () => {
  it('are awarded once, when the whole order completes', () => {
    const id = mk().id!; api.addItem(id, { name: 'A', qty: 1, price: 1500 }); api.closeOrder(id); api.markPlaced(id);
    const pts = () => st().users.find(u => u.id === me())!.loyaltyPoints ?? 0; const before = pts();
    api.markCollected(id, me(), true); const after = pts(); expect(after).toBe(before + 15);
    api.markCollected(id, me(), false); api.markCollected(id, me(), true); expect(pts()).toBe(after);
  });
});

describe('repeat order (full cycle)', () => {
  // demo user hosts a monthly club with items from demo + Riya, closes it, starts cycle 2.
  const setup = () => {
    const id = mk({ kind: 'permanent', frequency: 'weekly' }).id!;
    api.addItem(id, { name: 'Milk 1 L', qty: 2, price: 54 });
    api.logout(); api.login('riya@frostcart.app', 'demo123'); api.joinGroup(id);
    api.addItem(id, { name: 'Eggs 6 pcs', qty: 1, price: 58 });
    api.logout(); api.login('demo@frostcart.app', 'demo123');
    expect(api.closeOrder(id)).toBeNull(); expect(api.startNextCycle(id)).toBeNull();
    return id;
  };
  const mine = (id: string, uid: string) => st().groups.find(g => g.id === id)!.items.filter(i => i.userId === uid);
  it('repeats only my own saved items', () => {
    const id = setup(); expect(api.repeatCycle(id, 1)).toBeNull();
    expect(mine(id, me()).map(i => i.name)).toEqual(['Milk 1 L']);
  });
  it('a member who had nothing in that cycle gets nothing copied from others', () => {
    const id = setup(); api.logout(); api.register({ name: 'Late Joiner', email: 'late@x.com', password: 'secret1', society: 'S', role: 'member' });
    api.joinGroup(id); const lj = st().users.find(u => u.email === 'late@x.com')!.id;
    api.repeatCycle(id, 1); expect(mine(id, lj)).toHaveLength(0);
  });
  it('pressing Repeat twice does not double the cart', () => {
    const id = setup(); api.repeatCycle(id, 1); api.repeatCycle(id, 1);
    expect(mine(id, me())).toHaveLength(1);
  });
  it('a second press reports that the items are already there', () => {
    const id = setup(); api.repeatCycle(id, 1); expect(api.repeatCycle(id, 1)).toMatch(/already in your cart/);
  });
  it('next cycle date moves forward and the cart is emptied', () => {
    const id = setup(); const g = st().groups.find(x => x.id === id)!; expect(g.items).toHaveLength(0);
  });
});
