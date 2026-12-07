# 22. Super Admin Panel

## What it does

`/admin2006` lets the platform owner see every outlet, change plans and limits, freeze accounts, publish a message to every outlet, and read an audit trail of every admin action.

## Where it lives

- Page: [app/admin2006/page.tsx](../app/admin2006/page.tsx)
- Audit writes: [lib/platform.ts](../lib/platform.ts) (`logAdminAction`)
- Presence: [components/layout/AppShell.tsx](../components/layout/AppShell.tsx) sends a heartbeat every two minutes
- Lock screen for frozen outlets: [AppShell](../components/layout/AppShell.tsx)

## Access

Requires a signed-in Google account whose `users/{uid}` document has `is_super_admin: true`. This is checked in the page and in the rules. There is no PIN.

## Tabs

- **Outlets:** every outlet with plan, subscription, online status and totals. Search and filter.
- **Analytics:** platform totals.
- **Global Broadcast:** writes `system/broadcast`. Every signed-in outlet shows the message as a banner until dismissed.
- **Terminals:** hardware status information.
- **Audit Log:** the last 100 admin actions, with who, what, when and detail.
- **CSV Export:** outlet list export.

## Actions and what they change

| Action | Writes | Logged as |
|---|---|---|
| Change plan or limits | `users/{uid}` plan, subscription, menu limit | `outlet.plan_change` |
| Freeze or unfreeze | `users/{uid}.is_frozen` | `outlet.freeze` / `outlet.unfreeze` |
| Publish broadcast | `system/broadcast` | `broadcast.publish` |
| Remove dummy accounts | deletes matching `users` docs | (not logged yet) |

## Online status

An outlet is **online** if its last heartbeat was under three minutes ago, **idle** under five minutes, otherwise **offline**. The heartbeat runs every two minutes while the outlet's app is open.

## Account lock

A frozen outlet sees "Account on hold" instead of the app. The owner must contact HFC to be unfrozen. Super admins are never locked out.

## How to use

1. Sign in with the super-admin Google account and open `/admin2006`.
2. To change a plan, use the outlet's inspect view and pick the plan, days added or limit.
3. To send a broadcast, open Global Broadcast, type the message and publish.
4. To review changes, open Audit Log and press Refresh.

## Limits

- Impersonating an outlet is disabled. It needs a server-issued custom token, which is only possible with the service account (the staff login path in [27 Staff, Roles and Login Links](27_STAFF_ROLES_AND_LOGIN.md) already uses one).
- Removing dummy accounts is not yet recorded in the audit log.
