# 23. Printing and Receipts

## What it does

Bills and kitchen tickets print straight to a Bluetooth LE (BLE/GATT) or USB thermal printer from Chrome or Edge. Classic Bluetooth SPP, Serial and LAN printers are not available through these browser APIs; use a system print path or supported bridge. If no direct printer is connected, the same bill opens in the browser's print dialog.

## Where it lives

- Byte builder: [lib/escpos.ts](../lib/escpos.ts) (`generateReceiptESCPOS`, `generateKOTESCPOS`, `generateTestPrintESCPOS`, `getMaxChars`)
- Connection and sending: [lib/directPrinter.ts](../lib/directPrinter.ts)
- Pairing screen: `components/pos/DirectPrinterModal.tsx`
- On-screen bill and print fallback: `components/pos/ReceiptModal.tsx`
- KOT and fallback: `components/pos/KOTModal.tsx`
- Public receipt link: [app/receipt/page.tsx](../app/receipt/page.tsx)

## Paper widths

| Setting | Columns | Notes |
|---|---|---|
| 80mm (default) | 48 | Most common printers |
| 72mm | 42 | Narrower printers only |
| 58mm | 32 | Small handheld printers |
| RETSOL / Auto-fit | 48 | Same layout as 80mm |

## What a bill prints

Outlet name (wrapped if long), address, phone, FSSAI, GSTIN, order number, date, time, type, customer, items with wrapped names and line totals, subtotal, CGST and SGST (when GST applies), discount, extra charges, tips, grand total, invoice number, every payment line (for split bills), and the footer. The footer is the outlet's own message from System Settings, or a thank-you line by default. GSTIN is printed only when the owner has not switched off "Show GSTIN on the bill".

## What a KOT prints

Kitchen order ticket heading, token (order number), order type, time, items in large type with quantities, special note, cut.

## Browser print layout

Bills and KOTs print from `lib/thermalPrint.ts`. The lines are fixed-width text, so amounts line up to the right edge. The page is 80 mm, 72 mm or 58 mm wide to match the paper setting, and each section is as tall as its content. The bill and the KOT are separate sections, so a printer that cuts between sections gives a bill and a ticket. Copies repeat the bill, and the KOT prints once per copy.

## Failure handling

- If a copy fails part way, the cashier sees how many copies printed before the failure.
- If the printer is not connected, the bill opens in the browser print dialog instead, and a message explains the switch.

## How to use

1. Open Settings → Thermal Receipt Printer, choose the paper width, and set copies per bill.
2. Open the printer pairing screen and pair a Bluetooth or USB printer from Chrome or Edge.
3. Print a test page to confirm.
4. On any bill, press Print. Choose Bill only, KOT only or Bill and KOT.

## Limits

- The browser-print fallback (no hardware printer connected) uses the thermal layout in `lib/thermalPrint.ts`: text lines sized to the roll (48 columns on 80 mm), each section on its own page the width of the roll, with no screen buttons printed.
- The USB picker shows every USB device, because there is no reliable list of printer IDs to filter on.
- Bluetooth direct printing is BLE/GATT only; classic Bluetooth SPP printers must use a system print path or supported bridge.
- The paper width is saved per browser, so each device needs setting once.
- Not yet tested on real hardware.
