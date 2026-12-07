# 42. Multiple Branches

## What it does

Each branch keeps its own account, menu, staff and bills. A branch can choose to share its figures with a group owner. The group owner sees each linked branch's day figures and combined totals, read-only. A branch can stop sharing at any time.

## Where it lives

- Page: [app/branches/page.tsx](../app/branches/page.tsx) (Grow Your Business → Multiple Branches)
- Link record: `branch_links/{branch uid}` with `group_owner_uid`
- Rules: `isGroupOwnerOf` and the group read rules in [firestore.rules](../firestore.rules)

## How linking works

1. Each account shows its own Outlet ID on the Multiple Branches page.
2. The branch enters the group owner's Outlet ID and presses Link this branch. This writes `branch_links/{branch}`.
3. The group owner now reads the branch's orders, cash, returns and voids, as the rules allow.
4. The branch presses Stop sharing to delete the link; access ends immediately.

Only the branch can create, change or remove its link. The group owner can only read.

## What the group sees today

- Number of linked branches
- Bills, sales and cash in for each branch, for today
- Totals across branches, and net sales after refunds

## How to use

- **Group owner:** open Multiple Branches; the figures load for linked branches.
- **Branch:** open Multiple Branches, enter the group owner's Outlet ID, Link this branch.

## Limits

- Only today's figures. History needs its own report.
- Figures are read live, so a large group with many bills per branch loads more slowly.
- Staff and menu of a branch are not shared.
- Several branches under one group are supported; a branch belongs to one group at a time.
