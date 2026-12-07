import { describe, expect, it } from 'vitest';
import { firebaseIdentityKind } from '@/lib/firebaseIdentity';

describe('Firebase identity policy', () => {
  it('accepts verified Google owners', () => {
    expect(firebaseIdentityKind({ email_verified: true, firebase: { sign_in_provider: 'google.com' } })).toBe('google_owner');
  });

  it('rejects password, unverified, and providerless owner sessions', () => {
    expect(firebaseIdentityKind({ email_verified: true, firebase: { sign_in_provider: 'password' } })).toBe('denied');
    expect(firebaseIdentityKind({ email_verified: false, firebase: { sign_in_provider: 'google.com' } })).toBe('denied');
    expect(firebaseIdentityKind({ email_verified: true })).toBe('denied');
  });

  it('allows only custom staff sessions carrying both outlet and staff claims', () => {
    expect(firebaseIdentityKind({ owner_id: 'outlet-1', staff_id: 'staff-1', firebase: { sign_in_provider: 'custom' } })).toBe('staff');
    expect(firebaseIdentityKind({ owner_id: 'outlet-1', firebase: { sign_in_provider: 'custom' } })).toBe('denied');
  });

  it('does not treat a Google token with staff claims as an owner session', () => {
    expect(firebaseIdentityKind({ email_verified: true, firebase: { sign_in_provider: 'google.com' }, owner_id: 'outlet-1' })).toBe('denied');
  });
});
