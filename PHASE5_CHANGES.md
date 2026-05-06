# HardwarePro Phase 5

Added:
- Staff management
- Owner/Staff role and permission management
- Activity/audit logs
- Advanced sales, purchase and stock reports
- CSV report export
- Working dark mode toggle
- Redesigned premium topbar
- Redesigned sidebar with non-blue dark stone/amber theme
- Improved responsive layout wrappers to prevent broken overflow
- Runtime quick-add buttons for Area, Customer, Category, Brand, Unit and Supplier in important forms
- Better reusable table/card/input CSS classes

Run:
```bash
composer install
npm install
php artisan config:clear
php artisan cache:clear
php artisan storage:link
php artisan migrate:fresh --seed
npm run dev
php artisan serve
```

Login:
- Owner: owner@hardwarepro.test / password
- Staff: staff@hardwarepro.test / password
