export type Role = 'member' | 'host' | 'vendor';
export interface User { id: string; name: string; email: string; password: string; society: string; role: Role; loyaltyPoints?: number }
export interface Tier { id: string; threshold: number; label: string; discountPct: number; perk?: string }
export interface Item { id: string; userId: string; name: string; qty: number; price: number }
export type GroupStatus = 'open' | 'closed' | 'placed' | 'completed';
export type PayStatus = 'pending' | 'paid';
export type Frequency = 'weekly' | 'monthly';
export type CouponKind = 'referral' | 'society' | 'festive' | 'vendor';
export interface Coupon {
  id: string; code: string; title: string; description: string; kind: CouponKind;
  discountPct?: number; flatOff?: number; minTotal?: number; society?: string;
}
export interface VendorProduct { id: string; name: string; unit: string; price: number; groupPrice: number; minBulkQty: number }
export interface Vendor {
  id: string; name: string; area: string; rating: number; fulfillment: ('pickup' | 'delivery')[];
  dealBadge: string; minOrder: number; products: VendorProduct[];
}
export interface CycleRecord {
  cycle: number; closedOn: string; total: number; discountPct: number; items: number; members: number;
  savedItems?: Item[];
}
export interface Group {
  id: string; name: string; description: string; location: string; society: string;
  hostId: string; kind: 'one-time' | 'permanent'; code: string; closesAt: string; status: GroupStatus;
  tiers: Tier[]; memberIds: string[]; pausedIds: string[]; items: Item[];
  payments: Record<string, PayStatus>; pickup: Record<string, { code: string; collected: boolean }>;
  societyOnly: boolean; frequency: Frequency | null; cycle: number; history: CycleRecord[]; upiId: string;
  appliedCoupon?: string | null; vendorId?: string | null; fulfillment?: 'pickup' | 'delivery';
  lastReminderAt?: string | null;
  pointsAwarded?: boolean;
}
export interface State { users: User[]; groups: Group[]; currentUserId: string | null }
