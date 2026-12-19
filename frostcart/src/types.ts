export type Role = 'member' | 'host' | 'vendor';
export interface User { id: string; name: string; email: string; password: string; society: string; role: Role }
export interface Tier { id: string; threshold: number; label: string; discountPct: number; perk?: string }
export interface Item { id: string; userId: string; name: string; qty: number; price: number }
export type GroupStatus = 'open' | 'closed' | 'placed' | 'completed';
export type PayStatus = 'pending' | 'paid';
export type Frequency = 'weekly' | 'monthly';
export interface CycleRecord { cycle: number; closedOn: string; total: number; discountPct: number; items: number; members: number }
export interface Group {
  id: string; name: string; description: string; location: string; society: string;
  hostId: string; kind: 'one-time' | 'permanent'; code: string; closesAt: string; status: GroupStatus;
  tiers: Tier[]; memberIds: string[]; pausedIds: string[]; items: Item[];
  payments: Record<string, PayStatus>; pickup: Record<string, { code: string; collected: boolean }>;
  societyOnly: boolean; frequency: Frequency | null; cycle: number; history: CycleRecord[]; upiId: string;
}
export interface State { users: User[]; groups: Group[]; currentUserId: string | null }
