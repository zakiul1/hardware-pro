# HardwarePro Phase 7.7.5 - Mobile Modal Centering + Unauthorized Logout Fix

## Fixed

### Mobile quick-create modal centering
- Reworked `resources/js/components/QuickCreate.jsx` so quick-create forms such as Add Area, Add Brand, Add Unit, Add Supplier, and similar inline add forms no longer render as a small absolute dropdown on phones.
- On mobile, quick-create now opens as a centered dialog with backdrop blur, safe viewport padding, scrollable content, Escape/backdrop close, and 16px inputs to avoid browser zoom.
- On desktop/tablet, quick-create remains a compact anchored popup.

### System-wide dropdown/modal hardening
- Added global CSS under `resources/css/app.css` for `.quick-create-layer` and `.quick-create-panel`.
- Mobile searchable select menus are constrained to the viewport and centered so they do not clip outside the screen.

### Unauthorized/session expired handling
- Hardened `resources/js/services/api.js` to clear auth data and redirect immediately to `/login` for 401, 403, 419, unauthenticated, unauthorized, token expired, CSRF mismatch, and permission-denied responses.
- Hardened `App.jsx` logout to clear localStorage/sessionStorage and replace browser history with `/login`.

## Verified
- `npm install --ignore-scripts` succeeded.
- `npm run build` succeeded.
- PHP syntax lint passed for app/routes/config files.

## After install
Run:

```bash
npm install
npm run build
php artisan optimize:clear
```

Then hard-refresh mobile browser and test:
1. Customers & Due > Add Customer > Select Area > plus button.
2. Add Area modal should open centered.
3. Click outside/Escape should close it.
4. Expired/invalid token API response should redirect to login immediately.
