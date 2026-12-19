import { describe, expect, it } from 'vitest';
import type { Group, Item } from '../types';
import { DEFAULT_TIERS, consolidate, inr, memberDue, memberSubtotal, payers, plural, progress, addCycle } from './rewards';

let n = 0;
const item = (userId: string, qty: number, price: number, name = 'x' + n++): Item => ({ id: 'i' + n++, userId, name, qty, price });
const group = (over: Partial<Group> = {}): Group => ({
  id: 'g', name: 'G', description: '', location: '', society: '', hostId: 'u1', kind: 'one-time', code: 'ABC123',
  closesAt: new Date(Date.now() + 864e5).toISOString(), status: 'open', tiers: DEFAULT_TIERS,
  memberIds: ['u1', 'u2'], pausedIds: [], items: [], payments: {}, pickup: {}, societyOnly: false,
  frequency: null, cycle: 1, history: [], upiId: '', ...over,
});

describe('inr', () => {
  it('formats with Indian grouping', () => { expect(inr(1234567)).toBe('₹12,34,567'); });
  it('rounds to whole rupees', () => { expect(inr(99.5)).toBe('₹100'); });
  it('handles zero and negatives', () => { expect(inr(0)).toBe('₹0'); expect(inr(-5)).toBe('₹-5'); });
});

describe('progress tiers', () => {
  it('no items: nothing unlocked, next is first tier', () => {
    const p = progress(group());
    expect(p.total).toBe(0); expect(p.unlocked).toHaveLength(0); expect(p.next?.threshold).toBe(1000); expect(p.discountPct).toBe(0);
  });
  it('2,000 unlocks the 3% tier', () => {
    const p = progress(group({ items: [item('u1', 1, 2000)] }));
    expect(p.tierDiscountPct).toBe(3); expect(p.next?.threshold).toBe(3000); expect(p.remaining).toBe(1000);
  });
  it('percent inside current band is relative to previous tier', () => {
    const p = progress(group({ items: [item('u1', 1, 2500)] }));
    expect(p.pct).toBeCloseTo(50);
  });
  it('top tier reached: 100% and no next', () => {
    const p = progress(group({ items: [item('u1', 1, 6000)] }));
    expect(p.next).toBeNull(); expect(p.pct).toBe(100); expect(p.tierDiscountPct).toBe(8);
  });
  it('tiers given out of order are sorted', () => {
    const p = progress(group({ tiers: [...DEFAULT_TIERS].reverse(), items: [item('u1', 1, 2100)] }));
    expect(p.tierDiscountPct).toBe(3);
  });
});

describe('bonuses', () => {
  it('group-size bonus: 5 members +2, 8 members +3', () => {
    expect(progress(group({ memberIds: ['a', 'b', 'c', 'd'] })).groupSizeBonusPct).toBe(0);
    expect(progress(group({ memberIds: ['a', 'b', 'c', 'd', 'e'] })).groupSizeBonusPct).toBe(2);
    expect(progress(group({ memberIds: Array.from('abcdefgh') })).groupSizeBonusPct).toBe(3);
  });
  it('bulk bonus counts quantity, not lines: 8 items +1, 15 items +2', () => {
    expect(progress(group({ items: [item('u1', 7, 10)] })).bulkBonusPct).toBe(0);
    expect(progress(group({ items: [item('u1', 8, 10)] })).bulkBonusPct).toBe(1);
    expect(progress(group({ items: [item('u1', 15, 10)] })).bulkBonusPct).toBe(2);
  });
  it('total discount is capped at 30%', () => {
    const g = group({ tiers: [{ id: 't', threshold: 1, label: 'big', discountPct: 50 }], items: [item('u1', 20, 100)] });
    expect(progress(g).discountPct).toBe(30);
  });
});

describe('coupons', () => {
  const base = { items: [item('u1', 1, 1500)] };
  it('FROST50 needs 1,000 and takes flat 50', () => {
    const p = progress(group({ ...base, appliedCoupon: 'FROST50' }));
    expect(p.couponCode).toBe('FROST50'); expect(p.couponDiscount).toBe(50);
  });
  it('coupon below minimum is ignored', () => {
    expect(progress(group({ items: [item('u1', 1, 900)], appliedCoupon: 'FROST50' })).couponCode).toBeNull();
  });
  it('LOCAL4 only works with a vendor', () => {
    expect(progress(group({ ...base, appliedCoupon: 'LOCAL4' })).couponCode).toBeNull();
    expect(progress(group({ ...base, appliedCoupon: 'LOCAL4', vendorId: 'v1' })).couponCode).toBe('LOCAL4');
  });
  it('unknown coupon is ignored', () => {
    expect(progress(group({ ...base, appliedCoupon: 'NOPE' })).couponCode).toBeNull();
  });
  it('discount never exceeds the total', () => {
    const p = progress(group({ items: [item('u1', 1, 1000)], appliedCoupon: 'FROST50' }));
    expect(p.payable).toBeGreaterThanOrEqual(0); expect(p.discountAmount).toBeLessThanOrEqual(p.total);
  });
});

describe('bill splitting', () => {
  const g = group({ memberIds: ['u1', 'u2', 'u3'], items: [item('u1', 1, 1234), item('u2', 1, 777), item('u3', 1, 1001)], appliedCoupon: 'FROST50' });
  it('member dues add up to payable (within a paisa)', () => {
    const sum = ['u1', 'u2', 'u3'].reduce((a, u) => a + memberDue(g, u), 0);
    expect(sum).toBeCloseTo(progress(g).payable, 6);
  });
  it('displayed (rounded) dues add up to the displayed payable', () => {
    const shown = ['u1', 'u2', 'u3'].reduce((a, u) => a + Math.round(memberDue(g, u)), 0);
    expect(shown).toBe(Math.round(progress(g).payable));
  });
  it('member with no items owes nothing and is not a payer', () => {
    const g2 = group({ items: [item('u1', 2, 100)] });
    expect(memberDue(g2, 'u2')).toBe(0); expect(payers(g2)).toEqual(['u1']);
  });
  it('empty cart: dues are zero, no divide-by-zero', () => { expect(memberDue(group(), 'u1')).toBe(0); });
  it('memberSubtotal multiplies qty by price', () => { expect(memberSubtotal(group({ items: [item('u1', 3, 25)] }), 'u1')).toBe(75); });
});

describe('consolidate', () => {
  it('merges same product case-insensitively and sorts', () => {
    const g = group({ items: [item('u1', 1, 50, 'Milk 1 L'), item('u2', 2, 50, 'milk 1 l '), item('u1', 1, 20, 'Bread')] });
    const c = consolidate(g);
    expect(c.map(x => x.name)).toEqual(['Bread', 'Milk 1 L']); expect(c[1].qty).toBe(3); expect(c[1].total).toBe(150);
  });
  it('same name with different prices still merges (total stays correct)', () => {
    const c = consolidate(group({ items: [item('u1', 1, 50, 'Rice'), item('u2', 1, 60, 'Rice')] }));
    expect(c).toHaveLength(1); expect(c[0].total).toBe(110);
  });
});

describe('addCycle', () => {
  it('weekly adds 7 days', () => { expect(addCycle('2026-01-01T10:00:00.000Z', 'weekly').toISOString()).toBe('2026-01-08T10:00:00.000Z'); });
  it('monthly from Jan 31 lands in February, not March', () => {
    expect(addCycle('2026-01-31T10:00:00.000Z', 'monthly').getMonth()).toBe(1);
  });
});

describe('plural and next discount', () => {
  it('plural handles one and many', () => { expect(plural(1, 'member')).toBe('1 member'); expect(plural(2, 'member')).toBe('2 members'); expect(plural(0, 'benefit')).toBe('0 benefits'); });
  it('nextDiscountPct includes bonuses so the UI does not under-promise', () => {
    const g = group({ memberIds: Array.from('abcdefgh'), items: [item('u1', 1, 2400)] });
    const p = progress(g); expect(p.discountPct).toBe(6); expect(p.nextDiscountPct).toBe(8);
  });
  it('at the top tier next equals current', () => { const p = progress(group({ items: [item('u1', 1, 6000)] })); expect(p.nextDiscountPct).toBe(p.discountPct); });
  it('monthly cycle clamps to the end of a short month', () => {
    const d = addCycle(new Date(2026, 0, 31, 10).toISOString(), 'monthly'); expect([d.getMonth(), d.getDate()]).toEqual([1, 28]);
  });
});
