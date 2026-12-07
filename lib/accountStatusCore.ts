// Outlet account status, safe for the browser and the server. Set by a super admin from the admin panel.
//   active  - normal
//   paused  - outlet workspace and staff sign-in are stopped; data is kept; customer ordering is off
//   banned  - sign-in is disabled; data is kept; customer ordering is off
//   locked  - the strongest stop: sign-in disabled and every outlet route refuses; data is kept; customer ordering is off
// "kick" is not a status: it ends the outlet's sessions right away, and the people can sign in again.

export const ACCOUNT_STATUSES = ['active', 'paused', 'banned', 'locked'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const STATUS_MESSAGE: Record<Exclude<AccountStatus, 'active'>, string> = {
  paused: 'This outlet account is paused. Contact Vyapar Deepam support to restart it.',
  banned: 'This outlet account has been suspended. Contact Vyapar Deepam support.',
  locked: 'This outlet account is locked. Contact Vyapar Deepam support.',
};

export function accountStatusOf(data: object | null | undefined): AccountStatus {
  const s = String((data as { account_status?: unknown } | null | undefined)?.account_status ?? 'active');
  return (ACCOUNT_STATUSES as readonly string[]).includes(s) ? (s as AccountStatus) : 'active';
}
