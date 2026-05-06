import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import AdminLayout from './layouts/AdminLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Products from './pages/Products.jsx';
import Customers from './pages/Customers.jsx';
import Sales from './pages/Sales.jsx';
import Backups from './pages/Backups.jsx';
import Purchases from './pages/Purchases.jsx';
import Expenses from './pages/Expenses.jsx';
import AdvancedReports from './pages/AdvancedReports.jsx';
import Staff from './pages/Staff.jsx';
import ActivityLogs from './pages/ActivityLogs.jsx';
import SaleReturns from './pages/SaleReturns.jsx';
import Notifications from './pages/Notifications.jsx';
import Settings from './pages/Settings.jsx';
import { ConfirmProvider } from './components/ConfirmDialog.jsx';

const pageRoutes = {
    dashboard: '/dashboard',
    products: '/products-stock',
    customers: '/customers-due',
    sales: '/sales-invoices',
    returns: '/sales-returns',
    purchases: '/purchases',
    expenses: '/expenses',
    reports: '/advanced-reports',
    staff: '/staff-permissions',
    notifications: '/notifications',
    activity: '/activity-logs',
    backups: '/database-backup',
    settings: '/shop-settings',
};

const pathPages = Object.fromEntries(Object.entries(pageRoutes).map(([page, path]) => [path, page]));

function pageFromPath() {
    return pathPages[window.location.pathname] || 'dashboard';
}
function isKnownAppPath(path) { return Object.values(pageRoutes).includes(path); }

function enhanceMobileTables(root = document) {
    const tables = root.querySelectorAll('.table-wrap table, table.data-table');
    tables.forEach((table) => {
        const wrapper = table.closest('.table-wrap, .overflow-x-auto');
        const headers = Array.from(table.querySelectorAll('thead th')).map((th, index) => {
            const label = th.textContent.trim().replace(/\s+/g, ' ');
            if (label) return label;
            if (index === 0) return 'Details';
            return index === table.querySelectorAll('thead th').length - 1 ? 'Action' : 'Info';
        });

        if (wrapper) {
            wrapper.classList.add('erp-table-mobile-ready');
            const hasEditableControls = !!table.querySelector('input, select, textarea, [role="combobox"]');
            wrapper.classList.toggle('erp-table-editable-scroll', hasEditableControls);
            wrapper.classList.toggle('erp-table-record-cards', !hasEditableControls);
            wrapper.setAttribute('tabindex', '0');
            wrapper.setAttribute('role', 'region');
            wrapper.setAttribute('aria-label', wrapper.getAttribute('aria-label') || 'Responsive ERP data table');
        }

        table.querySelectorAll('tbody tr').forEach((row) => {
            const cells = Array.from(row.children);
            cells.forEach((cell, index) => {
                const isLast = index === cells.length - 1;
                const label = headers[index] || (isLast ? 'Action' : 'Info');
                cell.setAttribute('data-label', cell.getAttribute('data-label') || label);
                cell.classList.toggle('erp-primary-cell', index === 0 && !cell.hasAttribute('colspan'));
                cell.classList.toggle('erp-action-cell', /action|pdf|label|download|delete|edit|view/i.test(label));
            });
        });
        table.dataset.mobileEnhanced = '1';
    });
}

function useResponsiveErpTables(dependency) {
    useEffect(() => {
        const run = () => enhanceMobileTables();
        run();
        const observer = new MutationObserver(run);
        observer.observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
        window.addEventListener('resize', run);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', run);
        };
    }, [dependency]);
}

export default function App() {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('hardware_user');
        return savedUser ? JSON.parse(savedUser) : null;
    });
    const [page, setPage] = useState(pageFromPath);
    useResponsiveErpTables(page);

    useEffect(() => {
        if (user && (window.location.pathname === '/login' || !isKnownAppPath(window.location.pathname))) {
            window.history.replaceState({ page: 'dashboard' }, '', pageRoutes.dashboard);
            setPage('dashboard');
        }
        const onPopState = () => setPage(pageFromPath());
        const onAuthExpired = (event) => { setUser(null); toast.error(event.detail?.message || 'Session expired. Please login again.'); };
        window.addEventListener('popstate', onPopState);
        window.addEventListener('hardware-auth-expired', onAuthExpired);
        return () => { window.removeEventListener('popstate', onPopState); window.removeEventListener('hardware-auth-expired', onAuthExpired); };
    }, []);

    const navigate = (nextPage) => {
        const target = pageRoutes[nextPage] || pageRoutes.dashboard;
        setPage(nextPage);
        if (window.location.pathname !== target) {
            window.history.pushState({ page: nextPage }, '', target);
        }
    };

    function handleLogin(nextUser) {
        setUser(nextUser);
        navigate('dashboard');
    }

    function handleLogout() {
        localStorage.removeItem('hardware_token');
        localStorage.removeItem('hardware_user');
        sessionStorage.clear();
        setUser(null);
        window.history.replaceState({}, '', '/login');
    }

    const pages = useMemo(() => ({
        dashboard: <Dashboard user={user} setPage={navigate} />,
        products: <Products />,
        customers: <Customers />,
        sales: <Sales />,
        purchases: <Purchases />,
        expenses: <Expenses />,
        reports: <AdvancedReports />,
        returns: <SaleReturns />,
        notifications: <Notifications />,
        settings: <Settings />,
        staff: <Staff />,
        activity: <ActivityLogs />,
        backups: <Backups />,
    }), [user]);

    if (!user) {
        if (window.location.pathname !== '/login') window.history.replaceState({}, '', '/login');
        return <Login onLogin={handleLogin} />;
    }

    return (
        <ConfirmProvider>
        <AdminLayout user={user} onLogout={handleLogout} onUserUpdate={setUser} activePage={page} onNavigate={navigate}>
            {pages[page] || pages.dashboard}
        </AdminLayout>
        </ConfirmProvider>
    );
}
