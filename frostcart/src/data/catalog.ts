// Starter catalog for the shop view. Prices are indicative estimates (INR) used until live ONDC prices are connected.
export type Product = { name: string; pack: string; price: number; mrp?: number; category: string };

export const CATEGORIES = ['All', 'Dairy & Eggs', 'Staples', 'Fruits & Veg', 'Snacks', 'Beverages', 'Household'] as const;

export const CATALOG: Product[] = [
  { category: 'Dairy & Eggs', name: 'Amul Taaza Milk', pack: '1 L', price: 54 },
  { category: 'Dairy & Eggs', name: 'Amul Butter', pack: '100 g', price: 56, mrp: 60 },
  { category: 'Dairy & Eggs', name: 'Fresh Paneer', pack: '200 g', price: 95 },
  { category: 'Dairy & Eggs', name: 'Farm Eggs', pack: '6 pcs', price: 58 },
  { category: 'Dairy & Eggs', name: 'Curd', pack: '400 g', price: 40 },
  { category: 'Dairy & Eggs', name: 'Brown Bread', pack: '400 g', price: 45 },
  { category: 'Staples', name: 'Aashirvaad Atta', pack: '5 kg', price: 245, mrp: 275 },
  { category: 'Staples', name: 'Basmati Rice', pack: '5 kg', price: 460, mrp: 520 },
  { category: 'Staples', name: 'Toor Dal', pack: '1 kg', price: 160 },
  { category: 'Staples', name: 'Sunflower Oil', pack: '1 L', price: 145, mrp: 160 },
  { category: 'Staples', name: 'Sugar', pack: '1 kg', price: 46 },
  { category: 'Staples', name: 'Iodised Salt', pack: '1 kg', price: 28 },
  { category: 'Fruits & Veg', name: 'Tomatoes', pack: '1 kg', price: 40 },
  { category: 'Fruits & Veg', name: 'Red Onions', pack: '2 kg', price: 75 },
  { category: 'Fruits & Veg', name: 'Potatoes', pack: '2 kg', price: 64 },
  { category: 'Fruits & Veg', name: 'Bananas', pack: '1 dozen', price: 60 },
  { category: 'Snacks', name: 'Maggi Noodles', pack: '4 pack', price: 56, mrp: 60 },
  { category: 'Snacks', name: 'Parle-G Biscuits', pack: '800 g', price: 80 },
  { category: 'Snacks', name: 'Lays Classic', pack: '52 g', price: 20 },
  { category: 'Beverages', name: 'Tata Tea Gold', pack: '500 g', price: 290 },
  { category: 'Beverages', name: 'Nescafe Classic', pack: '100 g', price: 340 },
  { category: 'Beverages', name: 'Real Fruit Juice', pack: '1 L', price: 110 },
  { category: 'Household', name: 'Surf Excel Detergent', pack: '2 kg', price: 280, mrp: 320 },
  { category: 'Household', name: 'Dishwash Liquid', pack: '750 ml', price: 140 },
  { category: 'Household', name: 'Toilet Paper', pack: '4 rolls', price: 120 },
];

/** Product photos that are packshots on plain backgrounds: shown whole instead of cropped. */
export const CONTAIN = new Set(['amul-taaza-milk', 'amul-butter', 'brown-bread', 'sugar', 'iodised-salt', 'bananas', 'tata-tea-gold', 'lays-classic', 'parle-g-biscuits', 'surf-excel-detergent', 'nescafe-classic']);

/** Cart item names are stored as "Name pack" so the cart stays readable and matches a product. */
export const productLabel = (p: Product) => `${p.name} ${p.pack}`;
