# 12. Employees

## Where it lives

- Page: [app/employees/page.tsx](../app/employees/page.tsx)
- Staff login (separate from this list): [27](27_STAFF_ROLES_AND_LOGIN.md)

## Purpose

The employee list is the outlet's record of its people: name, role, contact, joining date, monthly salary and whether they are still active. It is for the owner's records. It does not sign anyone in.

## Where the data lives

Employee records are stored in the cloud under the outlet (`employees`).

## What is recorded

- Name, role (free text, such as Head Chef or Floor Waiter), phone, joining date, monthly salary, active or inactive.

## Signing staff in

Staff who should use the app are created on the Staff Access page with a login link and PIN (see [27](27_STAFF_ROLES_AND_LOGIN.md)). Adding someone here does not give them access.

## Limits

- No payroll calculation, deductions or payslips.
- Salary is a recorded figure only. It is not added to expenses automatically (see [10](10_EXPENSES.md)).
- Only a manager can add, edit or remove an employee.
