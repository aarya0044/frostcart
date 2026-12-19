import { beforeEach, describe, expect, it, vi } from 'vitest';

const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) });

describe('subscribe', () => {
  beforeEach(() => mem.clear());
  it('isEmail accepts normal addresses and rejects junk', async () => {
    const { isEmail } = await import('./subscribe');
    expect(isEmail('a@b.com')).toBe(true); expect(isEmail(' a.b+c@x.co.in ')).toBe(true);
    for (const bad of ['', 'a', 'a@b', 'a@b.', '@b.com', 'a b@c.com', 'a@b@c.com']) expect(isEmail(bad), bad).toBe(false);
  });
  it('rejects invalid emails without storing anything', async () => {
    const { subscribe } = await import('./subscribe');
    expect(await subscribe('nope')).toBe(false); expect(mem.size).toBe(0);
  });
  it('without a sheet URL it keeps one lower-cased copy locally', async () => {
    const { subscribe } = await import('./subscribe');
    expect(await subscribe('Ritu@Example.com')).toBe(true); expect(await subscribe('ritu@example.com ')).toBe(true);
    expect(JSON.parse(mem.get('frostcart:subscribers')!)).toEqual(['ritu@example.com']);
  });
});
