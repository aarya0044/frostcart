import { DynamoCache, MemoryCache } from './cache';
import { aggregatorProvider } from './providers/aggregator';
import { becknProvider, type BecknConfig } from './providers/beckn';
import { sampleProvider } from './providers/sample';
import { searchPrices } from './service';
import type { Cache, Provider } from './types';

/** Config comes from environment variables; secrets are read from AWS Secrets Manager (see template.yaml). */
async function secret(id: string): Promise<string> {
  const lib: any = await import('@aws-sdk/client-secrets-manager' as string);
  const r = await new lib.SecretsManagerClient({}).send(new lib.GetSecretValueCommand({ SecretId: id }));
  return r.SecretString as string;
}

const secretCache = new Map<string, Promise<string>>();
const cachedSecret = (id: string) => { if (!secretCache.has(id)) secretCache.set(id, secret(id)); return secretCache.get(id)!; };

export const makeCache = (): Cache => process.env.TABLE_NAME ? new DynamoCache(process.env.TABLE_NAME) : new MemoryCache();
let sharedCache: Cache | undefined;
export const getCache = () => (sharedCache ??= makeCache());

export async function makeProvider(cache: Cache): Promise<Provider> {
  switch (process.env.PROVIDER ?? 'sample') {
    case 'aggregator':
      return aggregatorProvider(process.env.AGGREGATOR_URL!, await cachedSecret(process.env.AGGREGATOR_SECRET_ID!));
    case 'beckn':
      return becknProvider(await becknConfig(), cache);
    default:
      return sampleProvider;
  }
}

export async function becknConfig(): Promise<BecknConfig> {
  const e = process.env;
  return { bapId: e.BAP_ID!, bapUri: e.BAP_URI!, subscriberId: e.BAP_ID!, uniqueKeyId: e.BAP_UNIQUE_KEY_ID!,
    privateKeySeedB64: await cachedSecret(e.BECKN_KEY_SECRET_ID!), gatewayUrl: e.GATEWAY_URL!, gps: e.SEARCH_GPS, cityCode: e.CITY_CODE };
}

type Event = { queryStringParameters?: Record<string, string | undefined> | null };

/** GET /prices/search?q=&pincode=  ->  200 PriceResult | null,  400 on bad input. */
export const handler = async (event: Event) => {
  const headers = { 'content-type': 'application/json', 'access-control-allow-origin': process.env.ALLOWED_ORIGIN ?? '*', 'cache-control': 'max-age=60' };
  const q = event.queryStringParameters?.q?.trim();
  const pincode = event.queryStringParameters?.pincode;
  if (!q || q.length < 3 || q.length > 80 || !pincode || !/^\d{6}$/.test(pincode)) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'q (3-80 chars) and a 6-digit pincode are required' }) };
  }
  const cache = getCache();
  let provider: Provider;
  try { provider = await makeProvider(cache); }
  catch (e) { console.error('provider setup failed', (e as Error).message); return { statusCode: 200, headers, body: 'null' }; }
  return { statusCode: 200, headers, body: JSON.stringify(await searchPrices(q, pincode, { cache, provider })) };
};
