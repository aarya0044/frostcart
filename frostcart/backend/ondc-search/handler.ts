// Skeleton only. See README.md in this folder. Returns null until the ONDC integration is implemented,
// which makes the frontend fall back to its local estimate.
type Event = { queryStringParameters?: { q?: string; pincode?: string } };

export const handler = async (event: Event) => {
  const q = event.queryStringParameters?.q?.trim();
  const pincode = event.queryStringParameters?.pincode;
  const headers = { 'content-type': 'application/json', 'access-control-allow-origin': process.env.ALLOWED_ORIGIN ?? '*' };

  if (!q || q.length < 3 || !pincode || !/^\d{6}$/.test(pincode)) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'q (>=3 chars) and 6-digit pincode required' }) };
  }

  // TODO(1): read cache (DynamoDB)  TODO(2): signed Beckn /search to ONDC gateway
  // TODO(3): poll cache filled by the /on_search callback Lambda  TODO(4): return { price, matchedName, seller }
  return { statusCode: 200, headers, body: JSON.stringify(null) };
};
