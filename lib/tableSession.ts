// Shared rules for the guest table-ordering routes (app/api/table/*).

// A table number from a QR code or a request: a whole number from 1 to 999, as a number. Anything else is refused.
// Every table route builds the session id from this, so "5", " 5 " and 5 all mean the same table, and a made-up value
// can never create a session under an id nobody will clean up.
export function normalizeTableNumber(raw: unknown): number | null {
  const text = String(raw ?? '').trim();
  if (!/^\d{1,3}$/.test(text)) return null;
  const n = Number(text);
  return n >= 1 && n <= 999 ? n : null;
}

export const SESSION_IDLE_MS = 3 * 60 * 60 * 1000;

// A session nobody has touched for three hours no longer holds its table.
export function sessionIsStale(data: { last_activity?: unknown } | undefined, now = Date.now()): boolean {
  if (!data?.last_activity) return false;
  const raw = data.last_activity as any;
  const t = new Date(raw?.seconds ? raw.seconds * 1000 : raw).getTime();
  return Number.isFinite(t) && now - t > SESSION_IDLE_MS;
}

// The session as a guest may see it: the token fields never leave the server.
export function publicSession<T extends Record<string, unknown>>(data: T): Omit<T, 'session_token' | 'session_token_hash'> {
  const { session_token: _t, session_token_hash: _h, ...rest } = data;
  return rest;
}

export const OCCUPIED = ['active', 'payment_pending'];
