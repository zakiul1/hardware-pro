# HardwarePro Phase 7.7 Final Mobile PDF Supplier Auth Patch

Implemented fixes in this patched project:

- Added reusable premium React `ConfirmDialog` and replaced destructive native browser `confirm()` calls in sales, purchases, backups, staff, customers, expenses, supplier documents, and master-data delete flows.
- Added system-wide mobile overflow safety CSS plus reusable mobile card utility classes for table/card responsive layouts.
- Redesigned supplier management on the Purchases page with a full inline supplier table/card section and a non-modal supplier profile panel.
- Added supplier due/credit computation using ledger balance: positive balance = due, negative balance = credit.
- Supplier overpayment now creates credit by allowing negative supplier ledger balances.
- Dashboard now returns and displays supplier due, supplier credit, top due/credit suppliers, recent supplier payments, and recent supplier purchases.
- Notifications now include supplier due and supplier credit alert lists with last purchase/payment hints.
- API wrapper now handles 401/419/unauthenticated/token-expired responses by clearing auth storage, showing a session-expired toast, and redirecting to `/login`.
- Added DomPDF config, PDF `@font-face` declarations, and a `money()` helper for safer currency rendering.
- Added `storage/fonts/README.md` documenting required Bengali-capable font filenames for PDFs.
- Numeric Product form inputs now use `step="any"` and decimal input mode to avoid browser step validation blocking valid amounts.
- Built frontend production assets successfully with `npm run build`.

Validation performed in this environment:

- `npm install --ignore-scripts` completed.
- `npm run build` completed successfully.
- PHP syntax checks passed for modified controllers, helper, and DomPDF config.

Could not run in this environment:

- `composer install`, `php artisan config:clear`, `php artisan cache:clear`, `php artisan storage:link`, and `php artisan migrate` because Composer is not installed in the execution container.
- DomPDF Bengali glyph rendering could not be end-to-end rendered here because font files are not bundled in the ZIP. Place `NotoSansBengali-Regular.ttf` and `NotoSansBengali-Bold.ttf` in `storage/fonts/` on your deployment/server before PDF generation.
