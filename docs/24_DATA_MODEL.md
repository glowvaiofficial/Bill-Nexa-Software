# 24. Data Model (Firestore Collections)

Every outlet collection carries `owner_id`, the outlet's id. The rules check this field.

## Outlet and profile

| Collection | Document id | Key fields | Written by | Read by |
|---|---|---|---|---|
| `users` | outlet uid | restaurant_name, phone, address, gstin, fssai_no, gst_default_rate, invoice_prefix, loyalty_earn_per_100, loyalty_value_per_point, max_discount_pct, service_charge_pct, receipt_footer, show_gstin_on_bill, upi_id, expiry_warn_days, pending_alert_minutes, plan, menu_limit, subscription_status, is_super_admin, is_frozen, last_active_at | owner (Settings); super admin; heartbeat | owner; super admin |
| `public_outlets` | outlet uid | name, phone, address, accepting_online, delivery_enabled, min_order, table_ordering_enabled, upi_id | owner (Settings) | anyone |
| `counters` | `{ownerUid}_invoice` | seq, owner_id | POS, inside a transaction | owner |
| `rate_limits` | hashed key | count, reset_at, expires_at | server routes only | nobody from the browser |

## Sales

| Collection | Document id | Key fields | Written by | Read by |
|---|---|---|---|---|
| `orders` | order id | order_number, invoice_no, invoice_seq, type, status, source (pos, qr_order, online, aggregator), payment_method, payments, total, tax, cgst, sgst, discount, extra_charges (includes service charge), tips, items (menu_item_id, item_name, qty, price, variant), customer_*, coupon_code, points_redeemed, points_earned, taken_by, platform, external_id, commission_pct, is_deleted | POS; table QR; online route; aggregator page | owner; linked group owner; super admin |
| `receipts` | order number and order id | public bill copy: restaurant_name, restaurant_phone, restaurant_fssai, restaurant_upi, items, totals | POS | anyone (read) |
| `cash_drawer` | entry id | type (in, out), amount, note, category, date, source | POS; returns; manual entries | owner; group owner |
| `shifts` | shift id | date, opening, cash_in, cash_out, closing, actual_cash, difference, closed_at | cash drawer close | owner; group owner |
| `voids` | id | order_number, total, payment_method, voided_at | deleting a bill | owner; group owner |
| `returns` | return id | order_id, lines, total, refund_method, reason, taken_by | returns page | owner; group owner |
| `coupons` | coupon id | code, type (percent, flat), value, min_order, valid_until, max_uses, uses, active | offers page; POS (uses count) | owner |
| `loyalty` | `{owner}_{phone}` | phone, name, points, visits, lifetime_spend | POS (earn and redeem) | owner |
| `campaigns` | campaign id | title, message, audience, recipients (with sent_at) | campaigns page | owner |

## Kitchen and floor

| Collection | Document id | Key fields | Written by | Read by |
|---|---|---|---|---|
| `kitchen_tickets` | `kt-…` | order_number, table_number, order_type, items (name, qty, variant, station), notes, status (new, cooking, ready), source (pos, qr_order, online, aggregator) | POS; QR route; online route | owner |
| `menu_categories` | category id | name, sort_order, menu_card | menu dashboard | anyone (public read) |
| `menu_items` | item id | owner_id, category_id, name, price, half_price, is_available, stock, track_stock, station (kitchen or bar), image_url | menu dashboard | anyone (public read) |
| `floor_tables` | `{owner}_t{n}` | table_number, section, seats | floor plan | owner; staff |
| `table_sessions` | `{owner}_{table}` | restaurant_id, table_number, status, session_token, orders (rounds), subtotal, discount, grand_total | QR table flow | public |

## Retail and stock

| Collection | Document id | Key fields | Written by | Read by |
|---|---|---|---|---|
| `products` | product id | barcode, name, category, price, cost, stock, low_stock_at, active | products page; POS sales; returns; purchases | owner |
| `batches` | batch id | product_id, lot_no, qty_remaining, expiry_date, unit_cost | purchases; returns; POS sales (depletion inside a transaction) | owner |
| `suppliers` | supplier id | name, phone, gstin | purchases page | owner |
| `purchases` | purchase id | supplier_name, invoice_no, purchase_date, lines, total, paid | purchases page | owner |
| `raw_materials` | material id | name, unit, quantity, min_threshold | raw materials page; POS sales (deduction inside a transaction) | owner |
| `stock_logs` | log id | item, change, reason, at | stock pages | owner |

## People and money

| Collection | Document id | Key fields | Written by | Read by |
|---|---|---|---|---|
| `staff` | staff id | name, role (owner, manager, cashier, waiter, kitchen), pin_hash, login_code, active | staff access page | owner; super admin |
| `employees` | employee id | name, role, phone, joined_at, salary, active | employees page | owner |
| `customers` | customer id | name, phone, total_due | khata page; POS | owner |
| `expenses` | expense id | category, amount, note, date | expenses page | owner |
| `shift_logs` | log id | shift details | shifts | owner |

## Branches and platform

| Collection | Document id | Key fields | Written by | Read by |
|---|---|---|---|---|
| `branch_links` | branch uid | branch_uid, group_owner_uid, name | branch (Multiple Branches page) | branch; group owner |
| `admin_audit` | id | actor_email, action, target, detail, at | super admin actions | super admin |
| `system` | `broadcast` | message, at, by | super admin | any signed-in user |

## Conventions

- Dates are stored as ISO strings (`created_at`) or as `YYYY-MM-DD` (`expiry_date`, `purchase_date`).
- Money is in rupees as numbers, rounded to two decimals.
- Composite ids join the outlet and a key with an underscore (`{owner}_{table}`, `{owner}_{phone}`, `{owner}_t{n}`).
- Optional fields are left out of a document, not written as `undefined`. Firestore rejects `undefined`.
