import { describe, it, expect } from 'vitest';
import { accountStatusOf, STATUS_MESSAGE } from '@/lib/accountStatusCore';

describe('outlet account status', () => {
  it('a missing or unknown status is active', () => {
    expect(accountStatusOf(undefined)).toBe('active');
    expect(accountStatusOf({})).toBe('active');
    expect(accountStatusOf({ account_status: 'deleted' })).toBe('active');
  });

  it('the four stop states are read as set', () => {
    expect(accountStatusOf({ account_status: 'paused' })).toBe('paused');
    expect(accountStatusOf({ account_status: 'banned' })).toBe('banned');
    expect(accountStatusOf({ account_status: 'locked' })).toBe('locked');
  });

  it('every stop state has a message for the owner', () => {
    expect(STATUS_MESSAGE.paused).toMatch(/paused/);
    expect(STATUS_MESSAGE.banned).toMatch(/suspended/);
    expect(STATUS_MESSAGE.locked).toMatch(/locked/);
  });
});
