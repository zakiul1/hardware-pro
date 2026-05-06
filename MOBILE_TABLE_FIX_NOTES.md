# Phase 7.7.1 Mobile Table Scroll Fix

Based on the uploaded mobile screenshot, the product table was wrapping each table header/cell into single letters because the table was allowed to shrink inside the phone viewport.

Fix applied:

- Added a global ERP-style mobile table rule in `resources/css/app.css`.
- Added the same compiled fallback rule to `public/build/assets/app-BZtzkmr0.css` so the fix works even before running a fresh Vite build.
- All table scroll wrappers now keep the table at a real minimum width on mobile and allow horizontal left/right scrolling.
- Table headers/cells now use `white-space: nowrap` on mobile so columns do not break into one-letter vertical text.
- First and last columns get practical minimum widths for product names and action buttons.
- The table container shows a mobile hint: `← Swipe / scroll left-right to see full table →`.
- Existing `.table-wrap`, `.overflow-x-auto`, and `.data-table` usages are all covered, so this applies system-wide across Products, Customers, Sales, Purchases, Expenses, Reports, Staff, Activity Logs, Backups, Notifications, and master data tables.

Important: run `npm run build` on your local/server machine after `npm install` to regenerate production assets. This package also includes a direct compiled CSS fallback for immediate testing.
