import { parsePack } from '../matching';
import type { Offer, Provider } from '../types';

/**
 * Generic aggregator adapter. No provider has been chosen yet, so this assumes a plain authenticated REST API:
 *   GET {AGGREGATOR_URL}?q=<text>&pincode=<6 digits>   with   Authorization: Bearer <key>
 *   -> { "results": [ { "name": "...", "price": 56, "pack": "1 L", "seller": "...", "inStock": true } ] }
 *
 * WHEN A PROVIDER IS CHOSEN: edit only `mapAggregatorResponse` (and the request line below) to match their docs.
 * Everything else (cache, matching, pack scaling, timeouts) stays as is.
 */
export function mapAggregatorResponse(json: unknown): Offer[] {
  const rows = (json as { results?: unknown[] })?.results;
  if (!Array.isArray(rows)) return [];
  const out: Offer[] = [];
  for (const r of rows as Record<string, unknown>[]) {
    const name = typeof r.name === 'string' ? r.name : '';
    const price = Number(r.price);
    if (!name || !(price > 0)) continue;
    out.push({
      name, price,
      pack: parsePack(typeof r.pack === 'string' ? `${name} ${r.pack}` : name),
      seller: typeof r.seller === 'string' ? r.seller : 'Local store',
      inStock: r.inStock !== false,
    });
  }
  return out;
}

export function aggregatorProvider(url: string, apiKey: string, fetchImpl: typeof fetch = fetch): Provider {
  return {
    name: 'aggregator', async: false,
    async search(q, pincode, signal) {
      const res = await fetchImpl(`${url}?q=${encodeURIComponent(q)}&pincode=${pincode}`, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }, signal,
      });
      if (!res.ok) throw new Error(`aggregator ${res.status}`);
      return mapAggregatorResponse(await res.json());
    },
  };
}
