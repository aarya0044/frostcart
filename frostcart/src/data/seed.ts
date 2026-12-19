import type { Group, Item, State, User } from '../types';
import { DEFAULT_TIERS } from '../lib/rewards';

const h = (hours: number) => new Date(Date.now() + hours * 3600e3).toISOString();
const tiers = () => DEFAULT_TIERS.map(t => ({ ...t }));
const S = 'Sunrise Heights, Baner';
const mk = (id: string, name: string, role: User['role'] = 'member', society = S): User =>
  ({ id, name, email: `${name.split(' ')[0].toLowerCase()}@frostcart.app`, password: 'demo123', society, role });

const users: User[] = [
  mk('u_aarya', 'Aarya', 'host'), mk('u_riya', 'Riya Sharma'), mk('u_karan', 'Karan Mehta'), mk('u_meera', 'Meera Iyer'),
  mk('u_sameer', 'Sameer Patil'), mk('u_neha', 'Neha Joshi'), mk('u_rohan', 'Rohan Desai'), mk('u_ananya', 'Ananya Rao'),
  { ...mk('u_vendor', 'Patil Kirana Store', 'vendor'), email: 'vendor@frostcart.app' },
];
users[0].email = 'demo@frostcart.app';

const it = (n: number, userId: string, name: string, qty: number, price: number): Item => ({ id: `i${n}`, userId, name, qty, price });
const base = { society: S, societyOnly: false, pausedIds: [] as string[], payments: {}, pickup: {}, history: [], cycle: 1, frequency: null, tiers: tiers() };

const groups: Group[] = [
  { ...base, id: 'g_weekend', name: 'Sunrise Heights Weekend Haul', kind: 'one-time', code: 'SUN8WK', hostId: 'u_aarya',
    description: 'Staples run for Towers A–C. One drop at the lobby on Sunday.', location: 'Tower B lobby', closesAt: h(48), status: 'open',
    memberIds: ['u_aarya', 'u_riya', 'u_karan', 'u_meera', 'u_sameer', 'u_neha', 'u_rohan', 'u_ananya'], upiId: 'aarya@frostcart',
    items: [
      it(1, 'u_aarya', 'Basmati rice 5 kg', 1, 520), it(2, 'u_aarya', 'Toor dal 1 kg', 1, 165),
      it(3, 'u_riya', 'Eggs (tray of 30)', 1, 210), it(4, 'u_riya', 'Rolled oats 1 kg', 1, 190),
      it(5, 'u_karan', 'Sunflower oil 1 L', 2, 150), it(6, 'u_meera', 'Almonds 500 g', 1, 380),
      it(7, 'u_sameer', 'Detergent 2 kg', 1, 260), it(8, 'u_neha', 'Paneer 200 g', 2, 90), it(9, 'u_rohan', 'Tea 500 g', 1, 195),
    ] },
  { ...base, id: 'g_hostel', name: 'Hostel Block C Snack Run', kind: 'one-time', code: 'SNACKC', hostId: 'u_riya', society: 'PES Hostel Block C',
    description: 'Late-night snacks and instant noodles for the block.', location: 'Block C common room', closesAt: h(26), status: 'open',
    memberIds: ['u_riya', 'u_karan', 'u_sameer', 'u_rohan'], upiId: 'riya@frostcart',
    items: [ it(10, 'u_riya', 'Instant noodles (pack of 12)', 2, 160), it(11, 'u_karan', 'Peanut butter 1 kg', 1, 380),
      it(12, 'u_sameer', 'Chips family packs', 4, 60), it(13, 'u_rohan', 'Cold coffee cans (6)', 2, 205) ] },
  { ...base, id: 'g_club', name: 'Monthly Grocery Club', kind: 'permanent', code: 'CLUB05', hostId: 'u_aarya', frequency: 'monthly', cycle: 3,
    description: 'Five flatmates across Baner planning one monthly stock-up.', location: 'Aarya’s flat, Wing C', closesAt: h(24 * 6), status: 'open',
    memberIds: ['u_aarya', 'u_riya', 'u_karan', 'u_meera', 'u_sameer'], upiId: 'aarya@frostcart',
    history: [
      { cycle: 1, closedOn: h(-24 * 62), total: 3480, discountPct: 5, items: 14, members: 4,
        savedItems: [ it(101, 'u_aarya', 'Atta 10 kg', 1, 460), it(102, 'u_aarya', 'Toor dal 1 kg', 1, 165), it(103, 'u_riya', 'Pasta 1 kg', 2, 120) ] },
      { cycle: 2, closedOn: h(-24 * 32), total: 4210, discountPct: 5, items: 17, members: 5,
        savedItems: [ it(104, 'u_aarya', 'Atta 10 kg', 1, 460), it(105, 'u_aarya', 'Tea 500 g', 1, 195), it(106, 'u_karan', 'Cooking oil 5 L', 1, 780) ] } ],
    items: [ it(14, 'u_aarya', 'Atta 10 kg', 1, 460), it(15, 'u_riya', 'Pasta 1 kg', 2, 120),
      it(16, 'u_karan', 'Cooking oil 5 L', 1, 780), it(17, 'u_meera', 'Poha 1 kg', 2, 70) ] },
  { ...base, id: 'g_fruit', name: 'Fruit Fridays', kind: 'permanent', code: 'FRUIT3', hostId: 'u_neha', frequency: 'weekly', societyOnly: true,
    description: 'Weekly fruit & veg box for Sunrise Heights residents only.', location: 'Gate 2 shed', closesAt: h(24 * 3), status: 'open',
    memberIds: ['u_neha', 'u_ananya', 'u_rohan'], upiId: 'neha@frostcart',
    items: [ it(18, 'u_neha', 'Seasonal fruit box', 1, 420), it(19, 'u_ananya', 'Leafy greens combo', 2, 90) ] },
  { ...base, id: 'g_dry', name: 'Diwali Dry Fruits Bulk', kind: 'one-time', code: 'DRY3FC', hostId: 'u_aarya', location: 'Tower A lobby', closesAt: h(-20), status: 'placed',
    description: 'Bulk dry fruits, order already placed by host. Collect with your pickup code.', memberIds: ['u_aarya', 'u_meera', 'u_neha'], upiId: 'aarya@frostcart',
    items: [ it(20, 'u_aarya', 'Cashews 1 kg', 1, 900), it(21, 'u_meera', 'Almonds 1 kg', 1, 820), it(22, 'u_neha', 'Dates 1 kg', 3, 450) ],
    payments: { u_aarya: 'paid', u_meera: 'paid', u_neha: 'pending' },
    pickup: { u_aarya: { code: 'FC-7K2P', collected: false }, u_meera: { code: 'FC-M9X4', collected: true }, u_neha: { code: 'FC-Q3TD', collected: false } } },
];

export const seedState = (): State => ({ users, groups, currentUserId: null });
