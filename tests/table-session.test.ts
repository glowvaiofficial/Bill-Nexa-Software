import { describe, it, expect } from 'vitest';
import { normalizeTableNumber, sessionIsStale, publicSession, SESSION_IDLE_MS } from '@/lib/tableSession';

describe('normalizeTableNumber', () => {
  it('accepts whole numbers 1 to 999, as numbers, whether sent as text or a number', () => {
    expect(normalizeTableNumber('5')).toBe(5);
    expect(normalizeTableNumber(5)).toBe(5);
    expect(normalizeTableNumber(' 12 ')).toBe(12);
    expect(normalizeTableNumber('05')).toBe(5);
    expect(normalizeTableNumber('999')).toBe(999);
  });

  it('refuses everything else, so a made-up value cannot open a session', () => {
    for (const bad of ['0', '1000', '-1', '1.5', 'T5', 'table-5', '', ' ', null, undefined, {}, [], '5; drop', '१२', '٣', 'a'.repeat(300)]) {
      expect(normalizeTableNumber(bad)).toBeNull();
    }
  });
});

describe('sessionIsStale', () => {
  const now = Date.UTC(2026, 11, 3, 12, 0, 0);
  it('frees a table nobody touched for more than three hours', () => {
    expect(sessionIsStale({ last_activity: new Date(now - SESSION_IDLE_MS - 1000).toISOString() }, now)).toBe(true);
    expect(sessionIsStale({ last_activity: new Date(now - SESSION_IDLE_MS + 60_000).toISOString() }, now)).toBe(false);
  });
  it('reads a Firestore timestamp as well as a text date', () => {
    expect(sessionIsStale({ last_activity: { seconds: (now - SESSION_IDLE_MS - 5000) / 1000 } }, now)).toBe(true);
    expect(sessionIsStale({ last_activity: { seconds: now / 1000 } }, now)).toBe(false);
  });
  it('never calls a session stale when it has no usable time', () => {
    expect(sessionIsStale({}, now)).toBe(false);
    expect(sessionIsStale(undefined, now)).toBe(false);
    expect(sessionIsStale({ last_activity: 'not a date' }, now)).toBe(false);
  });
});

describe('publicSession', () => {
  it('removes the token fields and keeps the rest', () => {
    const out = publicSession({ id: 'a_1', status: 'active', session_token: 'secret', session_token_hash: 'hash', orders: [] });
    expect(out).toEqual({ id: 'a_1', status: 'active', orders: [] });
    expect('session_token' in out).toBe(false);
    expect('session_token_hash' in out).toBe(false);
  });
});
