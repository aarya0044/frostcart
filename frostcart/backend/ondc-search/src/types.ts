/** One product listing returned by any provider, normalised to a common shape. */
export type Offer = {
  name: string;      // seller's catalogue name, e.g. "Amul Taaza Toned Milk 1 L"
  price: number;     // INR for the pack described by `pack`
  pack: Pack | null; // parsed pack size, null if unknown
  seller: string;
  inStock: boolean;
};

export type Pack = { amount: number; unit: 'g' | 'ml' | 'pc' };

/** Shape returned to the frontend (matches LivePrice in src/lib/prices.ts). */
export type PriceResult = {
  price: number;
  matchedName: string;
  seller: string;
  source: 'ondc';
  fetchedAt: number;
};

export interface Provider {
  readonly name: string;
  /** true when results arrive later through a callback (direct ONDC): search only dispatches the request. */
  readonly async: boolean;
  search(q: string, pincode: string, signal: AbortSignal): Promise<Offer[]>;
}

/** Tiny key-value cache with expiry. In AWS this is DynamoDB (TTL); in tests it is in memory. */
export interface Cache {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
}
