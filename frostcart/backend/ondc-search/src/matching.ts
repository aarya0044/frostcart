import type { Offer, Pack, PriceResult } from './types';

const STOP = new Set(['the', 'and', 'of', 'a', 'pack', 'fresh', 'pouch', 'packet']);

/** "1 kg" -> 1000 g, "750 ml" -> 750 ml, "1 L" -> 1000 ml, "6 pcs" -> 6 pc. Unknown text -> null. */
export function parsePack(text: string): Pack | null {
  const m = text.toLowerCase().match(/(\d+(?:\.\d+)?)\s*(kg|kilogram|g|gm|gram|grams|l|ltr|litre|liter|ml|millilitre|pcs|pc|pieces|piece|units?|nos)\b/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!(n > 0)) return null;
  switch (m[2]) {
    case 'kg': case 'kilogram': return { amount: n * 1000, unit: 'g' };
    case 'g': case 'gm': case 'gram': case 'grams': return { amount: n, unit: 'g' };
    case 'l': case 'ltr': case 'litre': case 'liter': return { amount: n * 1000, unit: 'ml' };
    case 'ml': case 'millilitre': return { amount: n, unit: 'ml' };
    default: return { amount: n, unit: 'pc' };
  }
}

const stem = (t: string) => (t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t);

/** Lower-case word tokens with the pack size removed. "Amul Taaza Milk 1 L" -> [amul, taaza, milk]. */
export function tokens(text: string): string[] {
  return text.toLowerCase()
    .replace(/(\d+(?:\.\d+)?)\s*(kg|kilogram|gm|gram|grams|g|ltr|litre|liter|l|ml|millilitre|pcs|pc|pieces|piece|units?|nos)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
    .filter(t => t.length >= 2 && !STOP.has(t) && !/^\d+$/.test(t)).map(stem);
}

/** Cache key: pincode + the query's tokens in sorted order, so "milk amul" and "Amul Milk" share an entry. */
export const cacheKey = (q: string, pincode: string) => `PRICE#${pincode}#${[...new Set(tokens(q))].sort().join('-')}`;

/** Fraction (0..1) of the query's words found in the offer's name. */
export function nameScore(query: string, offerName: string): number {
  const q = [...new Set(tokens(query))]; if (!q.length) return 0;
  const o = new Set(tokens(offerName));
  return q.filter(t => o.has(t)).length / q.length;
}

export const MIN_SCORE = 0.75;
/** Packs further apart than this ratio are not comparable by scaling (e.g. 100 g vs 5 kg). */
const MAX_PACK_RATIO = 4;

/**
 * Pick the cheapest in-stock offer that matches the query, priced for the query's pack size.
 * - same pack size: use the seller's price as is
 * - different but comparable pack of the same unit: scale the price per unit (rounded)
 * - query has no pack: use the seller's pack as is
 */
export function pickBest(query: string, offers: Offer[], now = Date.now()): PriceResult | null {
  const want = parsePack(query);
  let best: { price: number; offer: Offer; exact: boolean } | null = null;
  for (const o of offers) {
    if (!o.inStock || !(o.price > 0) || nameScore(query, o.name) < MIN_SCORE) continue;
    let price = o.price, exact = true;
    if (want) {
      if (!o.pack || o.pack.unit !== want.unit) continue;           // cannot compare, skip
      const ratio = want.amount / o.pack.amount;
      if (ratio !== 1) {
        if (ratio > MAX_PACK_RATIO || ratio < 1 / MAX_PACK_RATIO) continue;
        price = Math.round(o.price * ratio); exact = false;
      }
    }
    if (!best || price < best.price || (price === best.price && exact && !best.exact)) best = { price, offer: o, exact };
  }
  return best ? { price: best.price, matchedName: best.offer.name, seller: best.offer.seller, source: 'ondc', fetchedAt: now } : null;
}
