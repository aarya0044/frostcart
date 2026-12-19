// Price lookup layer. UI calls estimatePrice() instantly and then upgrades it with
// fetchLivePrice() when VITE_PRICE_PROVIDER=ondc. Any failure falls back to the estimate,
// so the app never blocks on the network.
//
// ONDC credentials/signing live ONLY in the backend Lambda (backend/ondc-search). Never put
// them in a VITE_* variable: those are bundled into the browser.

export type LivePrice = {
  price: number;        // INR, price for the matched pack size
  matchedName: string;  // catalog item name returned by the seller
  seller: string;
  source: 'ondc';
  fetchedAt: number;
};

const PRICE_HINTS: [RegExp, number][] = [
  [/lays|kurkure|chips|bingo|doritos/i, 20],
  [/maggi|noodle|yippee/i, 28],
  [/biscuit|oreo|parle|good day|marie/i, 30],
  [/milk|taaza|doodh/i, 54],
  [/bread|pav|bun/i, 45],
  [/egg/i, 58],
  [/curd|dahi|yogurt/i, 40],
  [/paneer/i, 95],
  [/butter|amul/i, 56],
  [/cheese/i, 120],
  [/atta|flour/i, 50],
  [/rice|basmati/i, 95],
  [/dal|toor|moong|masoor/i, 160],
  [/oil|ghee/i, 145],
  [/sugar|salt/i, 45],
  [/tea|chai/i, 130],
  [/coffee/i, 180],
  [/tomato|onion|potato|aloo|pyaz/i, 40],
  [/apple|banana|fruit|mango/i, 80],
  [/coke|pepsi|sprite|juice|frooti/i, 40],
];

export function estimatePrice(name: string): string {
  const n = name.trim();
  if (!n) return '';
  let base = 50;
  for (const [re, p] of PRICE_HINTS) {
    if (re.test(n)) { base = p; break; }
  }
  const m = n.match(/(\d+(?:\.\d+)?)\s*(kg|g|l|ml)\b/i);
  if (m) {
    const val = parseFloat(m[1]);
    const unit = m[2].toLowerCase();
    const mult = unit === 'g' || unit === 'ml' ? val / 1000 : val;
    if (mult > 0) base = Math.max(10, Math.round(base * mult));
  }
  return String(base);
}

const PROVIDER = import.meta.env.VITE_PRICE_PROVIDER as string | undefined;
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '');
const DEFAULT_PINCODE = (import.meta.env.VITE_DEFAULT_PINCODE as string | undefined) ?? '';

export const livePricesEnabled = PROVIDER === 'ondc' && !!API_BASE;

const cache = new Map<string, { at: number; value: LivePrice | null }>();
const TTL_MS = 5 * 60 * 1000;

export async function fetchLivePrice(
  name: string,
  pincode: string = DEFAULT_PINCODE,
  signal?: AbortSignal,
): Promise<LivePrice | null> {
  const q = name.trim();
  if (!livePricesEnabled || q.length < 3 || !/^\d{6}$/.test(pincode)) return null;

  const key = `${pincode}|${q.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  try {
    const res = await fetch(`${API_BASE}/prices/search?q=${encodeURIComponent(q)}&pincode=${pincode}`, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<LivePrice> | null;
    const value: LivePrice | null =
      data && typeof data.price === 'number' && data.price > 0
        ? { price: Math.round(data.price), matchedName: data.matchedName ?? q, seller: data.seller ?? 'ONDC seller', source: 'ondc', fetchedAt: Date.now() }
        : null;
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch {
    return null; // network error / aborted -> caller keeps the estimate
  }
}
