# 10. Expenses

## Where it lives

- Page: [app/expenses/page.tsx](../app/expenses/page.tsx)

## Purpose

Expenses record the outlet's running costs that are not bills: gas, electricity, packaging, cleaning, repairs, staff food and similar. The dashboard's profit summary uses them against sales.

## Where the data lives

Expenses are stored in the cloud under the outlet (`expenses`), so every device sees the same list.

## Adding an expense

- Choose a category, an amount, a date and a short note.
- Categories are for reporting; they do not change any balance by themselves.

## Editing and removing

- Any owner or staff member with access can add an expense.
- Only a manager can edit or delete one.

## Limits

- Expenses are not linked to suppliers or purchases. Stock bought from a supplier is recorded in [35](35_PURCHASES_SUPPLIERS.md).
- Dates use the device's date.
