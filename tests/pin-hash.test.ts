import { describe, it, expect } from 'vitest';
import { createHash } from 'crypto';
import { hashPinSecure, isSecureHash, legacyPinHash, newLoginCode, verifyPin } from '@/lib/pinHash';
import { pinHash } from '@/lib/theft/pinGuard';

describe('staff PIN hashing', () => {
  it('stores a new PIN as a salted slow hash that verifies the right PIN only', async () => {
    const stored = await hashPinSecure('4321');
    expect(isSecureHash(stored)).toBe(true);
    expect(stored).toMatch(/^s1\$[a-f0-9]{32}\$[a-f0-9]{64}$/);
    expect(await verifyPin(stored, 'owner1', '4321')).toBe(true);
    expect(await verifyPin(stored, 'owner1', '4322')).toBe(false);
  });

  it('gives the same PIN a different hash each time (per-person salt)', async () => {
    const a = await hashPinSecure('1111');
    const b = await hashPinSecure('1111');
    expect(a).not.toBe(b);
    expect(await verifyPin(a, 'o', '1111')).toBe(true);
    expect(await verifyPin(b, 'o', '1111')).toBe(true);
  });

  it('does not depend on the owner id for new hashes, but legacy hashes do', async () => {
    const stored = await hashPinSecure('2468');
    expect(await verifyPin(stored, 'ownerA', '2468')).toBe(true);
    expect(await verifyPin(stored, 'ownerB', '2468')).toBe(true);
    const legacy = legacyPinHash('ownerA', '2468');
    expect(await verifyPin(legacy, 'ownerA', '2468')).toBe(true);
    expect(await verifyPin(legacy, 'ownerB', '2468')).toBe(false);
  });

  it('still verifies a PIN stored the old way, so existing PINs keep working', async () => {
    // The exact sha256(`${ownerUid}:${pin}`) the old staff page and login wrote.
    const old = createHash('sha256').update('owner123:4321').digest('hex');
    expect(isSecureHash(old)).toBe(false);
    expect(await verifyPin(old, 'owner123', '4321')).toBe(true);
    expect(await verifyPin(old, 'owner123', '0000')).toBe(false);
    expect(legacyPinHash('owner123', '4321')).toBe(old);
    expect(pinHash('owner123', '4321')).toBe(old);
  });

  it('refuses anything that is not a usable stored hash', async () => {
    for (const bad of [undefined, null, '', 42, {}, 's1$', 's1$abcd', 's1$$']) {
      expect(await verifyPin(bad, 'o', '1234')).toBe(false);
    }
  });

  it('makes login codes that the sign-in link check accepts and that do not repeat', () => {
    const a = newLoginCode();
    const b = newLoginCode();
    expect(a).toMatch(/^[a-z0-9]{16,40}$/);
    expect(a).not.toBe(b);
  });
});
