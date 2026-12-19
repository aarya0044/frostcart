import type { Cache } from './types';

export class MemoryCache implements Cache {
  private m = new Map<string, { v: unknown; exp: number }>();
  constructor(private now: () => number = Date.now) {}
  async get<T>(key: string): Promise<T | null> {
    const e = this.m.get(key);
    if (!e || e.exp <= this.now()) { this.m.delete(key); return null; }
    return e.v as T;
  }
  async set(key: string, value: unknown, ttlSeconds: number) { this.m.set(key, { v: value, exp: this.now() + ttlSeconds * 1000 }); }
}

/**
 * DynamoDB-backed cache. Table: partition key `pk` (String), TTL attribute `ttl` (epoch seconds).
 * The AWS SDK v3 is already included in the Lambda Node 20 runtime, so it is imported lazily and not bundled.
 */
export class DynamoCache implements Cache {
  private client: any; private lib: any;
  constructor(private table: string, private now: () => number = Date.now) {}
  private async init() {
    if (!this.client) { this.lib = await import('@aws-sdk/client-dynamodb' as string); this.client = new this.lib.DynamoDBClient({}); }
  }
  async get<T>(key: string): Promise<T | null> {
    await this.init();
    const r = await this.client.send(new this.lib.GetItemCommand({ TableName: this.table, Key: { pk: { S: key } } }));
    const item = r.Item; if (!item) return null;
    if (Number(item.ttl?.N ?? 0) * 1000 <= this.now()) return null; // TTL deletion can lag by hours
    return JSON.parse(item.v.S) as T;
  }
  async set(key: string, value: unknown, ttlSeconds: number) {
    await this.init();
    await this.client.send(new this.lib.PutItemCommand({ TableName: this.table, Item: {
      pk: { S: key }, v: { S: JSON.stringify(value) }, ttl: { N: String(Math.floor(this.now() / 1000) + ttlSeconds) } } }));
  }
}
