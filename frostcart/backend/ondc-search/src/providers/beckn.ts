import { createHash, createPrivateKey, createPublicKey, randomUUID, sign, verify } from 'node:crypto';
import { parsePack } from '../matching';
import type { Cache, Offer, Pack, Provider } from '../types';

/**
 * Direct ONDC (Beckn) buyer-side helpers. NOT YET TESTED AGAINST THE REAL NETWORK: the signing and
 * message shapes follow ONDC's published retail spec, but must be validated in ONDC staging
 * (see README "Direct ONDC checklist"). Everything here is pure or injectable, so it is unit tested offline.
 */

// ---- signing (ed25519 over a BLAKE2b-512 digest of the body) --------------------------------------------
const PKCS8_ED25519_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex'); // + 32-byte seed
const SPKI_ED25519_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');          // + 32-byte public key

const privateKeyFromSeed = (seedB64: string) => createPrivateKey({ key: Buffer.concat([PKCS8_ED25519_PREFIX, Buffer.from(seedB64, 'base64')]), format: 'der', type: 'pkcs8' });
const publicKeyFromRaw = (rawB64: string) => createPublicKey({ key: Buffer.concat([SPKI_ED25519_PREFIX, Buffer.from(rawB64, 'base64')]), format: 'der', type: 'spki' });
const digestOf = (body: string) => createHash('blake2b512').update(body).digest('base64');
const signingString = (created: number, expires: number, digest: string) => `(created): ${created}\n(expires): ${expires}\ndigest: BLAKE-512=${digest}`;

export function signRequest(body: string, o: { subscriberId: string; uniqueKeyId: string; privateKeySeedB64: string; nowSec?: number; ttlSec?: number }): string {
  const created = o.nowSec ?? Math.floor(Date.now() / 1000), expires = created + (o.ttlSec ?? 300);
  const sig = sign(null, Buffer.from(signingString(created, expires, digestOf(body))), privateKeyFromSeed(o.privateKeySeedB64)).toString('base64');
  return `Signature keyId="${o.subscriberId}|${o.uniqueKeyId}|ed25519",algorithm="ed25519",created="${created}",expires="${expires}",headers="(created) (expires) digest",signature="${sig}"`;
}

export function parseAuthHeader(h: string): { subscriberId: string; uniqueKeyId: string; created: number; expires: number; signature: string } | null {
  const get = (k: string) => h.match(new RegExp(`${k}="([^"]*)"`))?.[1];
  const [subscriberId, uniqueKeyId] = (get('keyId') ?? '').split('|');
  const created = Number(get('created')), expires = Number(get('expires')), signature = get('signature');
  if (!subscriberId || !uniqueKeyId || !signature || !Number.isFinite(created) || !Number.isFinite(expires)) return null;
  return { subscriberId, uniqueKeyId, created, expires, signature };
}

/** Verify a signed callback. `publicKeyB64` comes from the ONDC registry /lookup for the sender (see lookupPublicKey). */
export function verifyRequest(body: string, header: string, publicKeyB64: string, nowSec = Math.floor(Date.now() / 1000)): boolean {
  const p = parseAuthHeader(header);
  if (!p || nowSec < p.created - 30 || nowSec > p.expires) return false;
  try { return verify(null, Buffer.from(signingString(p.created, p.expires, digestOf(body))), publicKeyFromRaw(publicKeyB64), Buffer.from(p.signature, 'base64')); }
  catch { return false; }
}

// ---- messages ---------------------------------------------------------------------------------------------
export type BecknConfig = {
  bapId: string; bapUri: string; subscriberId: string; uniqueKeyId: string; privateKeySeedB64: string;
  gatewayUrl: string;            // e.g. https://staging.gateway.proteantech.in (see ONDC developer guide)
  domain?: string;               // default ONDC:RET10 (grocery)
  cityCode?: string;             // default std:020 (Pune)
  gps?: string;                  // default centre of Pune
  coreVersion?: string;          // default 1.2.0
};

export function buildSearch(q: string, pincode: string, c: BecknConfig, ids: { transactionId: string; messageId: string } = { transactionId: randomUUID(), messageId: randomUUID() }, now = new Date()) {
  return {
    context: {
      domain: c.domain ?? 'ONDC:RET10', action: 'search', country: 'IND', city: c.cityCode ?? 'std:020',
      core_version: c.coreVersion ?? '1.2.0', bap_id: c.bapId, bap_uri: c.bapUri,
      transaction_id: ids.transactionId, message_id: ids.messageId, timestamp: now.toISOString(), ttl: 'PT30S',
    },
    message: { intent: {
      item: { descriptor: { name: q } },
      fulfillment: { type: 'Delivery', end: { location: { gps: c.gps ?? '18.5204,73.8567', address: { area_code: pincode } } } },
      payment: { '@ondc/org/buyer_app_finder_fee_type': 'percent', '@ondc/org/buyer_app_finder_fee_amount': '3' },
    } },
  };
}

const UNIT: Record<string, Pack['unit'] | 'kg' | 'l'> = { kilogram: 'kg', kg: 'kg', gram: 'g', g: 'g', litre: 'l', liter: 'l', l: 'l', millilitre: 'ml', ml: 'ml', unit: 'pc', dozen: 'pc' };

/** Turn an on_search callback body into offers. Skips anything malformed instead of throwing. */
export function parseOnSearch(body: any): Offer[] {
  const out: Offer[] = [];
  for (const prov of body?.message?.catalog?.['bpp/providers'] ?? []) {
    const seller = String(prov?.descriptor?.name ?? 'Local store');
    for (const it of prov?.items ?? []) {
      const name = String(it?.descriptor?.name ?? ''), price = Number(it?.price?.value);
      if (!name || !(price > 0)) continue;
      const m = it?.quantity?.unitized?.measure;
      let pack: Pack | null = null;
      const u = UNIT[String(m?.unit ?? '').toLowerCase()], v = Number(m?.value);
      if (u && v > 0) pack = u === 'kg' ? { amount: v * 1000, unit: 'g' } : u === 'l' ? { amount: v * 1000, unit: 'ml' } : { amount: v, unit: u };
      pack ??= parsePack(name);
      out.push({ name, price, pack, seller, inStock: Number(it?.quantity?.available?.count ?? 1) > 0 });
    }
  }
  return out;
}

/** Ask the ONDC registry for a participant's public signing key (needed to verify callbacks). */
export async function lookupPublicKey(registryUrl: string, subscriberId: string, uniqueKeyId: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  const res = await fetchImpl(`${registryUrl.replace(/\/$/, '')}/v2.0/lookup`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ subscriber_id: subscriberId, ukId: uniqueKeyId }),
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as { signing_public_key?: string; ukId?: string }[];
  return rows?.find(r => r.ukId === uniqueKeyId)?.signing_public_key ?? rows?.[0]?.signing_public_key ?? null;
}

// ---- provider ---------------------------------------------------------------------------------------------
/** Dispatch a signed search to the gateway. Offers arrive later via the on_search handler, which writes to the cache. */
export function becknProvider(c: BecknConfig, cache: Cache, fetchImpl: typeof fetch = fetch): Provider {
  return {
    name: 'beckn', async: true,
    async search(q, pincode, signal) {
      const body = JSON.stringify(buildSearch(q, pincode, c));
      const txn = JSON.parse(body).context.transaction_id as string;
      // remember which cache entry this transaction belongs to, so the callback knows where to store offers
      await cache.set(`TXN#${txn}`, { q, pincode }, 120);
      const res = await fetchImpl(`${c.gatewayUrl.replace(/\/$/, '')}/search`, {
        method: 'POST', signal, body,
        headers: { 'content-type': 'application/json', Authorization: signRequest(body, c) },
      });
      if (!res.ok) throw new Error(`gateway ${res.status}`);
      return []; // results come through the callback
    },
  };
}
