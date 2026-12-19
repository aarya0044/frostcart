import { describe, expect, it, vi } from 'vitest';
import { MemoryCache } from './cache';
import { cacheKey, parsePack } from './matching';
import { aggregatorProvider, mapAggregatorResponse } from './providers/aggregator';
import { sampleProvider } from './providers/sample';
import { searchPrices } from './service';
import type { Offer, Provider } from './types';

const o = (name: string, price: number): Offer => ({ name, price, pack: parsePack(name), seller: 'S', inStock: true });

describe('searchPrices', () => {
  it('finds a price with the sample provider', async () => {
    const r = await searchPrices('Amul Taaza Milk 1 L', '411005', { cache: new MemoryCache(), provider: sampleProvider });
    expect(r).toMatchObject({ price: 54, source: 'ondc' });
  });
  it('serves the second identical search from cache without calling the provider', async () => {
    const search = vi.fn(async () => [o('Amul Butter 100 g', 58)]);
    const d = { cache: new MemoryCache(), provider: { name: 't', async: false, search } as Provider };
    await searchPrices('Amul Butter 100 g', '411005', d); await searchPrices('butter amul', '411005', d);
    expect(search).toHaveBeenCalledTimes(1);
  });
  it('returns null (not an error) when the provider throws', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const provider: Provider = { name: 't', async: false, search: async () => { throw new Error('boom'); } };
    expect(await searchPrices('milk', '411005', { cache: new MemoryCache(), provider })).toBeNull(); err.mockRestore();
  });
  it('gives up after the timeout when the provider hangs', async () => {
    const provider: Provider = { name: 't', async: false, search: (_q, _p, s) => new Promise((_, rej) => s.addEventListener('abort', () => rej(new Error('aborted')))) };
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await searchPrices('milk', '411005', { cache: new MemoryCache(), provider, providerTimeoutMs: 20 })).toBeNull(); err.mockRestore();
  });
  it('async providers: picks up offers written by the callback while waiting', async () => {
    const cache = new MemoryCache();
    const provider: Provider = { name: 't', async: true, search: async () => { setTimeout(() => void cache.set(cacheKey('Amul Butter', '411005'), [o('Amul Butter 100 g', 58)], 60), 30); return []; } };
    const r = await searchPrices('Amul Butter', '411005', { cache, provider, waitForCallbackMs: 1000, pollEveryMs: 10 });
    expect(r?.price).toBe(58);
  });
  it('async providers: returns null if nobody answers in time, and a later search finds the late answer', async () => {
    const cache = new MemoryCache(); const provider: Provider = { name: 't', async: true, search: async () => [] };
    expect(await searchPrices('Amul Butter', '411005', { cache, provider, waitForCallbackMs: 30, pollEveryMs: 10 })).toBeNull();
    await cache.set(cacheKey('Amul Butter', '411005'), [o('Amul Butter 100 g', 58)], 60);
    expect((await searchPrices('Amul Butter', '411005', { cache, provider }))?.price).toBe(58);
  });
});

describe('MemoryCache', () => {
  it('expires entries', async () => { let t = 0; const c = new MemoryCache(() => t); await c.set('k', 1, 10); t = 9_999; expect(await c.get('k')).toBe(1); t = 10_000; expect(await c.get('k')).toBeNull(); });
});

describe('aggregator adapter', () => {
  it('maps a response and drops bad rows', () => {
    const r = mapAggregatorResponse({ results: [{ name: 'Amul Milk', pack: '1 L', price: 56, seller: 'A' }, { name: '', price: 5 }, { name: 'X', price: -1 }, { name: 'Y', price: 9, inStock: false }] });
    expect(r).toHaveLength(2); expect(r[0].pack).toEqual({ amount: 1000, unit: 'ml' }); expect(r[1].inStock).toBe(false);
  });
  it('tolerates garbage', () => { expect(mapAggregatorResponse(null)).toEqual([]); expect(mapAggregatorResponse({ results: 'x' })).toEqual([]); });
  it('sends the key as a bearer token and q/pincode in the URL', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ results: [] }), { status: 200 }));
    await aggregatorProvider('https://agg.example/search', 'KEY', f as unknown as typeof fetch).search('amul milk', '411005', new AbortController().signal);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://agg.example/search?q=amul%20milk&pincode=411005'); expect((init.headers as Record<string, string>).Authorization).toBe('Bearer KEY');
  });
  it('throws on a non-200 so the service falls back', async () => {
    const f = vi.fn(async () => new Response('no', { status: 500 }));
    await expect(aggregatorProvider('https://a', 'K', f as unknown as typeof fetch).search('milk', '411005', new AbortController().signal)).rejects.toThrow('500');
  });
});
