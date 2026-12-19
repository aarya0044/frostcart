import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { MemoryCache } from './cache';
import { cacheKey } from './matching';
import { processOnSearch } from './onSearch';
import { becknProvider, buildSearch, parseAuthHeader, parseOnSearch, signRequest, verifyRequest } from './providers/beckn';
import { searchPrices } from './service';

// a throwaway ed25519 key pair, in the raw base64 form ONDC uses
const kp = generateKeyPairSync('ed25519');
const seed = (kp.privateKey.export({ format: 'der', type: 'pkcs8' }) as Buffer).subarray(-32).toString('base64');
const pub = (kp.publicKey.export({ format: 'der', type: 'spki' }) as Buffer).subarray(-32).toString('base64');
const cfg = { bapId: 'buyer.example.com', bapUri: 'https://buyer.example.com/ondc', subscriberId: 'buyer.example.com', uniqueKeyId: 'uk1', privateKeySeedB64: seed, gatewayUrl: 'https://gw.example' };

describe('signing', () => {
  const body = '{"a":1}', now = 1_700_000_000;
  const header = signRequest(body, { ...cfg, nowSec: now });
  it('produces a header that parses and verifies', () => {
    expect(parseAuthHeader(header)).toMatchObject({ subscriberId: 'buyer.example.com', uniqueKeyId: 'uk1', created: now, expires: now + 300 });
    expect(verifyRequest(body, header, pub, now + 10)).toBe(true);
  });
  it('rejects a changed body, wrong key, expired or garbage header', () => {
    expect(verifyRequest('{"a":2}', header, pub, now + 10)).toBe(false);
    const other = (generateKeyPairSync('ed25519').publicKey.export({ format: 'der', type: 'spki' }) as Buffer).subarray(-32).toString('base64');
    expect(verifyRequest(body, header, other, now + 10)).toBe(false);
    expect(verifyRequest(body, header, pub, now + 301)).toBe(false);
    expect(verifyRequest(body, 'nonsense', pub, now)).toBe(false);
  });
});

describe('buildSearch', () => {
  it('has the fields the gateway needs', () => {
    const m = buildSearch('amul milk', '411005', cfg, { transactionId: 't1', messageId: 'm1' }, new Date(0));
    expect(m.context).toMatchObject({ action: 'search', domain: 'ONDC:RET10', city: 'std:020', bap_id: 'buyer.example.com', transaction_id: 't1' });
    expect(m.message.intent.item.descriptor.name).toBe('amul milk');
    expect(m.message.intent.fulfillment.end.location.address.area_code).toBe('411005');
  });
});

const catalog = (txn = 't1') => ({ context: { transaction_id: txn }, message: { catalog: { 'bpp/providers': [
  { descriptor: { name: 'Seller A' }, items: [
    { descriptor: { name: 'Amul Butter' }, price: { value: '58.00' }, quantity: { available: { count: '5' }, unitized: { measure: { unit: 'gram', value: '100' } } } },
    { descriptor: { name: 'Aashirvaad Atta' }, price: { value: '245' }, quantity: { available: { count: '0' }, unitized: { measure: { unit: 'kilogram', value: '5' } } } },
    { descriptor: { name: '' }, price: { value: '1' } }, { descriptor: { name: 'Bad' }, price: { value: 'x' } } ] } ] } } });

describe('parseOnSearch', () => {
  it('maps items, units and stock; skips malformed', () => {
    const r = parseOnSearch(catalog());
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ name: 'Amul Butter', price: 58, seller: 'Seller A', inStock: true, pack: { amount: 100, unit: 'g' } });
    expect(r[1]).toMatchObject({ inStock: false, pack: { amount: 5000, unit: 'g' } });
  });
  it('survives junk', () => { expect(parseOnSearch(null)).toEqual([]); expect(parseOnSearch({ message: {} })).toEqual([]); });
});

describe('direct flow: search -> callback -> price', () => {
  it('end to end with a fake gateway and a signed callback', async () => {
    const cache = new MemoryCache();
    const gateway = vi.fn(async (_u: unknown, _i: any) => new Response("{}", { status: 200 }));
    const provider = becknProvider(cfg, cache, gateway as unknown as typeof fetch);
    let txn = '';
    gateway.mockImplementation(async (_u: unknown, init: any) => { txn = JSON.parse(init.body).context.transaction_id; return new Response('{}', { status: 200 }); });

    const pending = searchPrices('Amul Butter 100 g', '411005', { cache, provider, waitForCallbackMs: 2000, pollEveryMs: 10 });
    await new Promise(r => setTimeout(r, 50));
    const body = JSON.stringify(catalog(txn)), now = 1_700_000_000;
    const registry = vi.fn(async () => new Response(JSON.stringify([{ ukId: 'uk1', signing_public_key: pub }]), { status: 200 }));
    const res = await processOnSearch(body, signRequest(body, { ...cfg, nowSec: now }), { cache, registryUrl: 'https://reg', fetchImpl: registry as unknown as typeof fetch, nowSec: () => now + 1 });
    expect(res.statusCode).toBe(200);
    expect(await pending).toMatchObject({ price: 58, seller: 'Seller A' });

    const [, init] = gateway.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toContain('keyId="buyer.example.com|uk1|ed25519"');
  });

  it('rejects an unsigned or wrongly signed callback and stores nothing', async () => {
    const cache = new MemoryCache(); await cache.set('TXN#t1', { q: 'Amul Butter', pincode: '411005' }, 60);
    const body = JSON.stringify(catalog('t1'));
    const registry = (async () => new Response(JSON.stringify([{ ukId: 'uk1', signing_public_key: pub }]))) as unknown as typeof fetch;
    expect((await processOnSearch(body, undefined, { cache, registryUrl: 'x', fetchImpl: registry })).statusCode).toBe(401);
    const forged = signRequest('{"other":1}', { ...cfg });
    expect((await processOnSearch(body, forged, { cache, registryUrl: 'x', fetchImpl: registry })).statusCode).toBe(401);
    expect(await cache.get(cacheKey('Amul Butter', '411005'))).toBeNull();
  });

  it('acks but ignores callbacks for unknown transactions, and bad JSON gets a 400', async () => {
    const cache = new MemoryCache();
    const r = await processOnSearch(JSON.stringify(catalog('nope')), undefined, { cache, registryUrl: 'x', verifySignatures: false });
    expect(r.statusCode).toBe(200);
    expect((await processOnSearch('{not json', undefined, { cache, registryUrl: 'x', verifySignatures: false })).statusCode).toBe(400);
  });
  it('merges answers from several sellers', async () => {
    const cache = new MemoryCache(); await cache.set('TXN#t2', { q: 'Amul Butter', pincode: '411005' }, 60);
    const d = { cache, registryUrl: 'x', verifySignatures: false };
    await processOnSearch(JSON.stringify(catalog('t2')), undefined, d); await processOnSearch(JSON.stringify(catalog('t2')), undefined, d);
    expect((await cache.get<unknown[]>(cacheKey('Amul Butter', '411005')))!.length).toBe(4);
  });
});
