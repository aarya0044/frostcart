import { cacheKey, pickBest } from './matching';
import type { Cache, Offer, PriceResult, Provider } from './types';

export type Deps = {
  cache: Cache; provider: Provider;
  now?: () => number;
  providerTimeoutMs?: number;  // default 2500
  waitForCallbackMs?: number;  // async providers only, default 2000
  pollEveryMs?: number;        // default 250
  offersTtlSeconds?: number;   // default 600
};

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/**
 * Look up the best price for a product name near a pincode. Never throws: any failure returns null,
 * which makes the app keep its own estimate.
 */
export async function searchPrices(q: string, pincode: string, d: Deps): Promise<PriceResult | null> {
  const now = d.now ?? Date.now;
  const key = cacheKey(q, pincode);
  const ttl = d.offersTtlSeconds ?? 600;
  try {
    const cached = await d.cache.get<Offer[]>(key);
    if (cached) return pickBest(q, cached, now());

    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), d.providerTimeoutMs ?? 2500);
    let offers: Offer[] = [];
    try { offers = await d.provider.search(q, pincode, ctl.signal); } finally { clearTimeout(timer); }

    if (offers.length) { await d.cache.set(key, offers, ttl); return pickBest(q, offers, now()); }

    if (d.provider.async) { // direct ONDC: sellers answer through the on_search callback, which fills the cache
      const deadline = Date.now() + (d.waitForCallbackMs ?? 2000);
      while (Date.now() < deadline) {
        await sleep(d.pollEveryMs ?? 250);
        const late = await d.cache.get<Offer[]>(key);
        if (late) return pickBest(q, late, now());
      }
    } else {
      await d.cache.set(key, [], 120); // remember "nothing found" briefly so repeat searches are cheap
    }
    return null;
  } catch (err) {
    console.error('price search failed', (err as Error).message); // no query or user data in logs
    return null;
  }
}
