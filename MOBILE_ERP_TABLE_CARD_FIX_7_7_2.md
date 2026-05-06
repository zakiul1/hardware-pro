# Phase 7.7.2 Mobile ERP Table/Card Fix

This patch fixes the issue where mobile tables were squeezed into one-letter columns and horizontal swiping was unreliable on phone-sized screens.

## What changed

- Added a global React table enhancer in `resources/js/App.jsx`.
  - It reads each table header and adds `data-label` to every cell.
  - This lets every table become a readable mobile record/card without editing every page manually.
- Added a true phone layout in `resources/css/app.css`.
  - On screens up to 640px, tables inside `.table-wrap` become stacked ERP-style cards.
  - Every column is shown as Label + Value inside each record.
  - Actions/buttons wrap safely inside the card.
  - No one-letter column breaking.
  - No dependence on unreliable horizontal drag for daily phone use.
- Tablet/small laptop still keeps normal table behavior with horizontal scrolling.
- Rebuilt production assets with `npm run build`.

## Files updated

- `resources/js/App.jsx`
- `resources/css/app.css`
- `public/build/assets/app-CYzQtOxl.css`
- `public/build/assets/app-DoYH6ev6.js`
- `public/build/manifest.json`

## Verification commands run

```bash
npm install --ignore-scripts
npm run build
```

Build completed successfully.

## Test focus

Check these pages in mobile width 360px / 412px:

1. Products & Stock
2. Customers & Due
3. Sales invoices
4. Purchases
5. Expenses
6. Advanced Reports
7. Staff & Permission
8. Activity Logs
9. Database Backup
10. Notifications
11. Master data tables

Expected result: on phone, tables display as professional mobile cards. On tablet/desktop, tables remain normal with scroll if needed.
