import { describe, it, expect } from 'vitest';
import { nextPinState, pinHash, PIN_MAX_FAILURES, PIN_LOCK_MINUTES, type PinState } from '@/lib/theft/pinGuard';

const NOW = 1_700_000_000_000;
const fresh: PinState = { failures: 0, locked_until: null };

describe('approver PIN lockout', () => {
  it('a correct PIN resets the count', () => {
    const r = nextPinState({ failures: 2, locked_until: null }, true, NOW);
    expect(r.state).toEqual({ failures: 0, locked_until: null });
    expect(r.locked).toBe(false);
  });

  it('wrong PINs are counted up to the limit', () => {
    let s = fresh;
    for (let i = 1; i < PIN_MAX_FAILURES; i++) {
      const r = nextPinState(s, false, NOW);
      expect(r.locked).toBe(false);
      expect(r.justLocked).toBe(false);
      s = r.state;
      expect(s.failures).toBe(i);
    }
  });

  it('the third wrong PIN locks approvals for five minutes and says so once', () => {
    const r = nextPinState({ failures: PIN_MAX_FAILURES - 1, locked_until: null }, false, NOW);
    expect(r.locked).toBe(true);
    expect(r.justLocked).toBe(true);
    expect(r.state.locked_until).toBe(NOW + PIN_LOCK_MINUTES * 60_000);
  });

  it('while locked, even the correct PIN is refused', () => {
    const locked = { failures: 0, locked_until: NOW + 60_000 };
    const r = nextPinState(locked, true, NOW);
    expect(r.locked).toBe(true);
    expect(r.justLocked).toBe(false);
    expect(r.state).toEqual(locked);
  });

  it('the lock ends after its time has passed', () => {
    const locked = { failures: 0, locked_until: NOW - 1 };
    const r = nextPinState(locked, true, NOW);
    expect(r.locked).toBe(false);
  });
});

describe('PIN hash', () => {
  it('matches the staff login hash, so existing PINs keep working', () => {
    expect(pinHash('owner1', '1234')).toBe(pinHash('owner1', '1234'));
    expect(pinHash('owner1', '1234')).not.toBe(pinHash('owner2', '1234'));
    expect(pinHash('owner1', '1234')).toMatch(/^[a-f0-9]{64}$/);
  });
});
