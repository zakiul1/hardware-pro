# HardwarePro Phase 7.7.4 - Mobile ERP Table UI Fix

## Why this patch exists
Previous mobile table/card behavior was still hard to understand on phone screens because columns such as Category, Stock, Buy, Sell, Status, Label and Action appeared too far below each other or depended on unreliable horizontal swiping.

## What changed
This patch adds a system-wide responsive ERP table layer:

- Desktop/tablet keeps the normal full table view.
- Phone screens convert normal data tables into compact ERP record cards.
- Each record card has:
  - a highlighted primary information row,
  - two-column labelled information blocks,
  - clear labels for Category, Stock, Buy, Sell, Status, Label, Action, etc.,
  - full-width/wrapped action area so Edit/Delete/PDF/Print buttons remain usable.
- Editable line-item tables with inputs/searchable selects keep a real horizontal scroll table instead of being converted to cards.
- Editable tables get sticky first column behavior for easier product selection on mobile.
- The JavaScript table enhancer now refreshes labels for new rows after search, pagination, tab changes or API reloads instead of enhancing only once.

## Files changed
- `resources/js/App.jsx`
- `resources/css/app.css`

## Verification
- `npm install --ignore-scripts` completed successfully.
- `npm run build` completed successfully.

## Test pages to check on phone
- Products & Stock
- Customers & Due
- Sales Invoice recent invoices
- Purchases recent purchases
- Supplier list/ledger
- Expenses
- Advanced Reports
- Staff & Permission
- Activity Logs
- Database Backup
- Notifications
- Master data tables
