import { describe, expect, it } from 'vitest';
import { handler } from './handler';

describe('GET /prices/search handler', () => {
  const call = (q?: string, pincode?: string) => handler({ queryStringParameters: { q, pincode } });
  it('rejects bad input with 400', async () => {
    for (const [q, p] of [[undefined, '411005'], ['ab', '411005'], ['milk', undefined], ['milk', '41100'], ['milk', 'abcdef'], ['x'.repeat(81), '411005']] as const)
      expect((await call(q, p)).statusCode, `${q}|${p}`).toBe(400);
  });
  it('returns a price from the default sample provider', async () => {
    const r = await call('Amul Butter 100 g', '411005');
    expect(r.statusCode).toBe(200); expect(JSON.parse(r.body)).toMatchObject({ price: 58, source: 'ondc' });
  });
  it('returns JSON null when nothing matches', async () => {
    const r = await call('unobtainium powder', '411005'); expect(r.statusCode).toBe(200); expect(r.body).toBe('null');
  });
});
