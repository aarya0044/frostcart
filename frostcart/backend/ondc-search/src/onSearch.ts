import { cacheKey } from './matching';
import { lookupPublicKey, parseOnSearch, parseAuthHeader, verifyRequest } from './providers/beckn';
import type { Cache, Offer } from './types';

export type OnSearchDeps = { cache: Cache; registryUrl: string; fetchImpl?: typeof fetch; verifySignatures?: boolean; ttlSeconds?: number; nowSec?: () => number };

/**
 * POST /ondc/on_search  (the BAP callback). Verifies the sender's signature, then stores their offers in the cache
 * under the key of the search that started the transaction. Always answers with a Beckn ACK/NACK.
 */
export async function processOnSearch(rawBody: string, authHeader: string | undefined, d: OnSearchDeps): Promise<{ statusCode: number; body: string }> {
  const ack = { message: { ack: { status: 'ACK' } } };
  const nack = (code: string) => ({ statusCode: 401, body: JSON.stringify({ message: { ack: { status: 'NACK' } }, error: { type: 'CONTEXT-ERROR', code, message: 'rejected' } }) });
  let body: any;
  try { body = JSON.parse(rawBody); } catch { return { statusCode: 400, body: JSON.stringify({ message: { ack: { status: 'NACK' } } }) }; }

  if (d.verifySignatures !== false) {
    const p = authHeader ? parseAuthHeader(authHeader) : null;
    if (!p) return nack('10001');
    const pub = await lookupPublicKey(d.registryUrl, p.subscriberId, p.uniqueKeyId, d.fetchImpl).catch(() => null);
    if (!pub || !verifyRequest(rawBody, authHeader!, pub, d.nowSec?.())) return nack('10001');
  }

  const txn = body?.context?.transaction_id;
  const meta = txn ? await d.cache.get<{ q: string; pincode: string }>(`TXN#${txn}`) : null;
  if (!meta) return { statusCode: 200, body: JSON.stringify(ack) }; // unknown or expired transaction: ignore politely

  const key = cacheKey(meta.q, meta.pincode);
  const fresh = parseOnSearch(body);
  // several sellers answer the same search separately: merge with what we already stored
  const prev = (await d.cache.get<Offer[]>(key)) ?? [];
  if (fresh.length) await d.cache.set(key, [...prev, ...fresh].slice(0, 200), d.ttlSeconds ?? 600);
  return { statusCode: 200, body: JSON.stringify(ack) };
}

export const onSearchHandler = async (event: { body?: string; headers?: Record<string, string | undefined> }) => {
  const { getCache } = await import('./handler');
  const h = event.headers ?? {}; const auth = h.authorization ?? h.Authorization;
  const r = await processOnSearch(event.body ?? '', auth, { cache: getCache(), registryUrl: process.env.REGISTRY_URL!, verifySignatures: process.env.VERIFY_SIGNATURES !== 'false' });
  return { ...r, headers: { 'content-type': 'application/json' } };
};
