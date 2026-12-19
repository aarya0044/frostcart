import { describe, expect, it } from 'vitest';
import { estimatePrice, fetchLivePrice, livePricesEnabled } from './prices';
import { CATALOG, CATEGORIES, productLabel } from '../data/catalog';

describe('estimatePrice', () => {
  it('empty input gives empty string', () => { expect(estimatePrice('')).toBe(''); expect(estimatePrice('   ')).toBe(''); });
  it('scales by weight and volume', () => {
    expect(Number(estimatePrice('basmati rice 5 kg'))).toBe(475);
    expect(Number(estimatePrice('milk 500 ml'))).toBe(27);
  });
  it('unknown items default to a positive number', () => { expect(Number(estimatePrice('mystery item'))).toBeGreaterThan(0); });
  it('never returns less than 10 when a size is given', () => { expect(Number(estimatePrice('salt 10 g'))).toBeGreaterThanOrEqual(10); });
  it('matches the first rule, so "amul milk" is not priced as butter', () => {
    expect(Number(estimatePrice('Amul Taaza Milk 1 L'))).toBe(54);
  });
});

describe('fetchLivePrice', () => {
  it('is disabled by default and returns null without calling the network', async () => {
    expect(livePricesEnabled).toBe(false);
    expect(await fetchLivePrice('atta 5kg', '411005')).toBeNull();
  });
});

describe('catalog', () => {
  it('every category used exists in CATEGORIES', () => {
    for (const p of CATALOG) expect(CATEGORIES as readonly string[]).toContain(p.category);
  });
  it('labels are unique (cart matches products by label)', () => {
    const labels = CATALOG.map(productLabel); expect(new Set(labels).size).toBe(labels.length);
  });
  it('prices positive and mrp (when set) above price', () => {
    for (const p of CATALOG) { expect(p.price).toBeGreaterThan(0); if (p.mrp) expect(p.mrp).toBeGreaterThan(p.price); }
  });
  it('every product has a photo file', async () => {
    const fs = await import('node:fs'); const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    for (const p of CATALOG) expect(fs.existsSync(`public/images/products/${slug(p.name)}.jpg`), p.name).toBe(true);
  });
});
