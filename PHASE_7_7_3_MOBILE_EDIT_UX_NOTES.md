# Phase 7.7.3 Mobile Edit UX Patch

## What changed
- Existing record edit forms now open as a focused full-screen mobile sheet on phones instead of forcing users to scroll down to the shared create/edit form.
- Desktop and tablet layouts keep the normal ERP page/sidebar form behavior.
- Applied to product edit, invoice edit, expense edit, staff edit, and master data edit forms.
- Removed forced window scroll calls from edit actions where the mobile sheet now handles visibility.
- Added sticky mobile sheet header styling, safe viewport height, mobile input sizing, and sticky action support where action bars exist.

## Why
Mobile shop users should be able to tap Edit from any record and immediately see the editable form in the current viewport. This follows the common ERP/POS mobile pattern: list/card for browsing and a focused sheet/page for edit tasks.
