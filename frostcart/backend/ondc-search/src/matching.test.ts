import { describe, expect, it } from 'vitest';
import { cacheKey, nameScore, parsePack, pickBest, tokens } from './matching';
import type { Offer } from './types';

const offer = (name: string, price: number, over: Partial<Offer> = {}): Offer => ({ name, price, pack: parsePack(name), seller: 'S', inStock: true, ...over });

describe('parsePack', () => {
  it('converts to grams / millilitres', () => {
    expect(parsePack('Atta 5 kg')).toEqual({ amount: 5000, unit: 'g' });
    expect(parsePack('Butter 100g')).toEqual({ amount: 100, unit: 'g' });
    expect(parsePack('Milk 1 L')).toEqual({ amount: 1000, unit: 'ml' });
    expect(parsePack('Juice 750 ml')).toEqual({ amount: 750, unit: 'ml' });
    expect(parsePack('Eggs 6 pcs')).toEqual({ amount: 6, unit: 'pc' });
    expect(parsePack('Rice 0.5 kg')).toEqual({ amount: 500, unit: 'g' });
  });
  it('returns null when there is no size', () => { expect(parsePack('Amul Butter')).toBeNull(); expect(parsePack('')).toBeNull(); });
});

describe('tokens / cacheKey', () => {
  it('drops pack size and stop words', () => expect(tokens('Amul Taaza Milk 1 L')).toEqual(['amul', 'taaza', 'milk']));
  it('treats word order and plurals the same', () => expect(cacheKey('Milk Amul', '411005')).toBe(cacheKey('amul milks 500 ml', '411005')));
  it('separates pincodes', () => expect(cacheKey('milk', '411005')).not.toBe(cacheKey('milk', '411006')));
});

describe('nameScore', () => {
  it('is 1 when every query word is present', () => expect(nameScore('amul milk', 'Amul Taaza Toned Milk 1 L')).toBe(1));
  it('is partial otherwise and 0 for nothing', () => { expect(nameScore('amul butter', 'Amul Milk')).toBe(0.5); expect(nameScore('', 'x')).toBe(0); });
});

describe('pickBest', () => {
  it('picks the cheapest matching in-stock offer', () => {
    const r = pickBest('Amul Taaza Milk 1 L', [offer('Amul Taaza Toned Milk 1 L', 56), offer('Amul Taaza Toned Milk 1 L', 54, { seller: 'Cheap' }), offer('Amul Taaza Toned Milk 1 L', 40, { inStock: false })], 1)!;
    expect(r).toMatchObject({ price: 54, seller: 'Cheap', source: 'ondc', fetchedAt: 1 });
  });
  it('scales a comparable pack by unit price', () => {
    expect(pickBest('Aashirvaad Atta 10 kg', [offer('Aashirvaad Atta 5 kg', 245)])!.price).toBe(490);
  });
  it('refuses packs too different to compare, or in another unit', () => {
    expect(pickBest('Atta 50 kg', [offer('Atta 5 kg', 245)])).toBeNull();
    expect(pickBest('Milk 1 kg', [offer('Milk 1 L', 56)])).toBeNull();
  });
  it('uses the seller pack when the query has none', () => expect(pickBest('Amul Butter', [offer('Amul Butter 100 g', 58)])!.price).toBe(58));
  it('ignores weak name matches and bad prices', () => {
    expect(pickBest('Amul Butter', [offer('Amul Milk 1 L', 56)])).toBeNull();
    expect(pickBest('Amul Milk', [offer('Amul Milk 1 L', 0), offer('Amul Milk 1 L', NaN)])).toBeNull();
  });
  it('returns null for no offers', () => expect(pickBest('milk', [])).toBeNull());
});
