// The guest's table token. Only a hash is stored on the table session, so anyone who can read the
// session document cannot take over the table with what they read. Sessions opened before this change
// stored the token itself; they keep working until the table is released.
import { createHash, timingSafeEqual } from 'crypto';

export function hashTableToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function tableTokenMatches(session: Record<string, unknown> | undefined, token: string): boolean {
  if (!session || !token) return false;
  const hash = typeof session.session_token_hash === 'string' ? session.session_token_hash : '';
  if (hash) {
    const a = Buffer.from(hashTableToken(token));
    const b = Buffer.from(hash);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  // Legacy session: the token itself is stored.
  const legacy = typeof session.session_token === 'string' ? session.session_token : '';
  return legacy.length > 0 && legacy === token;
}
