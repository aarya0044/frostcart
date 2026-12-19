import type { Coupon, Frequency, Group, Tier, Vendor } from '../types';

// Illustrative demo values. Rewards are funded by FrostCart promos / vendors / brand partners — NOT by any retailer.
export const DEFAULT_TIERS: Tier[] = [
  { id: 't1', threshold: 1000, label: 'Base group offer', discountPct: 0, perk: 'Group pricing unlocked' },
  { id: 't2', threshold: 2000, label: '3% group discount', discountPct: 3 },
  { id: 't3', threshold: 3000, label: '5% group discount', discountPct: 5 },
  { id: 't4', threshold: 5000, label: '8% group discount', discountPct: 8 },
];

export const DEMO_COUPONS: Coupon[] = [
  { id: 'c1', code: 'FROST50', title: 'Referral Bonus', description: '₹50 off on group orders above ₹1,000', kind: 'referral', flatOff: 50, minTotal: 1000 },
  { id: 'c2', code: 'SOCIETY5', title: 'Society Exclusive', description: 'Extra 5% off for verified apartment/hostel groups', kind: 'society', discountPct: 5, minTotal: 1500 },
  { id: 'c3', code: 'FESTIVE100', title: 'Festive Season Offer', description: '₹100 off on combined carts above ₹2,500', kind: 'festive', flatOff: 100, minTotal: 2500 },
  { id: 'c4', code: 'LOCAL4', title: 'Local Kirana Partner', description: 'Extra 4% off when ordering via a local partner shop', kind: 'vendor', discountPct: 4, minTotal: 1200 },
];

export const DEMO_VENDORS: Vendor[] = [
  {
    id: 'v1', name: 'FreshMart Kirana & Staples', area: 'FC Road, Shivajinagar', rating: 4.8,
    fulfillment: ['pickup', 'delivery'], dealBadge: 'Up to 12% bulk savings', minOrder: 1000,
    products: [
      { id: 'vp1', name: 'Aashirvaad Atta (10kg)', unit: '10 kg', price: 480, groupPrice: 435, minBulkQty: 3 },
      { id: 'vp2', name: 'Fortune Sunlite Oil (5L)', unit: '5 L', price: 690, groupPrice: 630, minBulkQty: 2 },
      { id: 'vp3', name: 'Toor Dal Premium (2kg)', unit: '2 kg', price: 320, groupPrice: 285, minBulkQty: 4 },
    ],
  },
  {
    id: 'v2', name: 'GreenBasket Organics', area: 'Model Colony, Shivajinagar', rating: 4.7,
    fulfillment: ['delivery'], dealBadge: 'Free society gate delivery', minOrder: 1200,
    products: [
      { id: 'vp4', name: 'Organic Farm Eggs (30 pack)', unit: '30 pcs', price: 290, groupPrice: 255, minBulkQty: 3 },
      { id: 'vp5', name: 'Cold-Pressed Groundnut Oil (2L)', unit: '2 L', price: 540, groupPrice: 485, minBulkQty: 2 },
      { id: 'vp6', name: 'Mixed Seasonal Veggie Crate (5kg)', unit: '5 kg', price: 350, groupPrice: 300, minBulkQty: 3 },
    ],
  },
  {
    id: 'v3', name: 'Metro Bulk Wholesale', area: 'Deccan Gymkhana', rating: 4.6,
    fulfillment: ['pickup', 'delivery'], dealBadge: 'Hostel & PG bulk rates', minOrder: 1500,
    products: [
      { id: 'vp7', name: 'Basmati Rice Classic (5kg)', unit: '5 kg', price: 520, groupPrice: 460, minBulkQty: 3 },
      { id: 'vp8', name: 'Nandini GoodLife Milk (12x1L)', unit: '12 L', price: 780, groupPrice: 720, minBulkQty: 2 },
      { id: 'vp9', name: 'Maggi Family Pack (12-in-1)', unit: '1 pack', price: 168, groupPrice: 148, minBulkQty: 5 },
    ],
  },
];

/** plural(1,'benefit') -> '1 benefit', plural(2,'benefit') -> '2 benefits' */
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export const initials = (name: string) => name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const toLocalInput = (iso: string) => {
  const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16);
};
export function addCycle(iso: string, f: Frequency): Date {
  const d = new Date(iso);
  if (f === 'weekly') { d.setDate(d.getDate() + 7); return d; }
  // Monthly: keep the same day, but clamp to the last day of a shorter month (31 Jan -> 28 Feb, not 3 Mar).
  const day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + 1);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d;
}

export const itemsTotal = (g: Group) => g.items.reduce((a, i) => a + i.qty * i.price, 0);
export const memberSubtotal = (g: Group, uid: string) =>
  g.items.filter(i => i.userId === uid).reduce((a, i) => a + i.qty * i.price, 0);

/** Committed cart value drives milestones. It is NOT money received. */
export function progress(g: Group) {
  const total = itemsTotal(g);
  const totalQty = g.items.reduce((a, i) => a + i.qty, 0);
  const tiers = [...g.tiers].sort((a, b) => a.threshold - b.threshold);
  const unlocked = tiers.filter(t => total >= t.threshold);
  const next = tiers.find(t => total < t.threshold) ?? null;
  const prev = unlocked.length ? unlocked[unlocked.length - 1].threshold : 0;
  const pct = next ? Math.min(100, Math.max(0, ((total - prev) / (next.threshold - prev)) * 100)) : 100;

  const tierDiscountPct = unlocked.reduce((m, t) => Math.max(m, t.discountPct), 0);
  const groupSizeBonusPct = g.memberIds.length >= 8 ? 3 : g.memberIds.length >= 5 ? 2 : 0;
  const bulkBonusPct = totalQty >= 15 ? 2 : totalQty >= 8 ? 1 : 0;

  const coupon = g.appliedCoupon ? DEMO_COUPONS.find(c => c.code === g.appliedCoupon) : undefined;
  const couponEligible = coupon && total >= (coupon.minTotal ?? 0) && (coupon.kind !== 'vendor' || !!g.vendorId);
  const couponPct = couponEligible && coupon.discountPct ? coupon.discountPct : 0;
  const couponFlat = couponEligible && coupon.flatOff ? coupon.flatOff : 0;

  const discountPct = Math.min(30, tierDiscountPct + groupSizeBonusPct + bulkBonusPct + couponPct);
  // What the *total* discount would be once the next tier is reached (tier + bonuses + coupon), so the UI can be honest about it.
  const nextDiscountPct = next ? Math.min(30, Math.max(tierDiscountPct, next.discountPct) + groupSizeBonusPct + bulkBonusPct + couponPct) : discountPct;
  const discountAmount = Math.min(total, (total * discountPct) / 100 + couponFlat);
  const payable = Math.max(0, total - discountAmount);

  return {
    total, totalQty, tiers, unlocked, next, pct, remaining: next ? next.threshold - total : 0,
    tierDiscountPct, groupSizeBonusPct, bulkBonusPct,
    couponCode: couponEligible ? coupon.code : null,
    couponDiscount: couponEligible ? (total * couponPct) / 100 + couponFlat : 0,
    discountPct, nextDiscountPct, discountAmount, payable,
  };
}
export const memberDue = (g: Group, uid: string) => {
  const p = progress(g);
  if (p.total <= 0) return 0;
  return memberSubtotal(g, uid) * (p.payable / p.total);
};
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
