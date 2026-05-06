import { useEffect, useMemo, useState } from 'react';
import { Banknote, Bell, Boxes, ChartNoAxesCombined, ClipboardList, DatabaseBackup, LayoutDashboard, ReceiptText, RotateCcw, Settings, ShieldCheck, ShoppingCart, UserCog, Users, X } from 'lucide-react';

const menus = [
    { key: 'dashboard', name: 'Dashboard', bn: 'ড্যাশবোর্ড', icon: LayoutDashboard, permission: 'dashboard.view' },
    { key: 'products', name: 'Products & Stock', bn: 'পণ্য ও স্টক', icon: Boxes, permission: 'products.manage' },
    { key: 'customers', name: 'Customers & Due', bn: 'কাস্টমার ও বাকী', icon: Users, permission: 'customers.manage' },
    { key: 'sales', name: 'Sales Invoice', bn: 'সেলস ইনভয়েস', icon: ReceiptText, permission: 'sales.view' },
    { key: 'returns', name: 'Sales Return', bn: 'সেলস রিটার্ন', icon: RotateCcw, permission: 'returns.manage' },
    { key: 'purchases', name: 'Purchases', bn: 'ক্রয়', icon: ShoppingCart, permission: 'purchases.manage' },
    { key: 'expenses', name: 'Expenses', bn: 'খরচ', icon: Banknote, permission: 'expenses.manage' },
    { key: 'reports', name: 'Advanced Reports', bn: 'রিপোর্ট', icon: ChartNoAxesCombined, permission: 'reports.view' },
    { key: 'staff', name: 'Staff & Permission', bn: 'স্টাফ ও পারমিশন', icon: UserCog, permission: 'staff.manage' },
    { key: 'notifications', name: 'Notifications', bn: 'নোটিফিকেশন', icon: Bell, permission: 'notifications.view' },
    { key: 'activity', name: 'Activity Logs', bn: 'অ্যাক্টিভিটি লগ', icon: ClipboardList, permission: 'activity.view' },
    { key: 'backups', name: 'Database Backup', bn: 'ডাটাবেস ব্যাকআপ', icon: DatabaseBackup, permission: 'backup.manage' },
    { key: 'settings', name: 'Shop Settings', bn: 'দোকান সেটিংস', icon: Settings, permission: 'settings.manage' },
];

export default function Sidebar({ open, setOpen, activePage, onNavigate, user }) {
    const [locale, setLocale] = useState(() => localStorage.getItem('hardware_locale') || 'en');
    useEffect(() => {
        const handler = (event) => setLocale(event.detail || localStorage.getItem('hardware_locale') || 'en');
        window.addEventListener('hardware-locale-change', handler);
        return () => window.removeEventListener('hardware-locale-change', handler);
    }, []);
    const copy = useMemo(() => locale === 'bn' ? { subtitle:'প্রিমিয়াম ERP অ্যাডমিন', ownerHelp:'Owner স্টাফ অ্যাক্সেস, ব্যাকআপ, প্রফিট রিপোর্ট এবং অডিট হিস্টরি নিয়ন্ত্রণ করবে।' } : { subtitle:'Premium ERP Admin', ownerHelp:'Owner controls staff access, backups, profit reports and audit history.' }, [locale]);
    function go(menu) {
        onNavigate(menu.key);
        setOpen(false);
    }

    return (
        <>
            <div onClick={() => setOpen(false)} className={`fixed inset-0 z-30 bg-slate-950/60 lg:hidden ${open ? 'block' : 'hidden'}`} />
            <aside className={`fixed inset-y-0 left-0 z-40 w-[86vw] max-w-72 transform overflow-y-auto border-r border-white/10 bg-gradient-to-b from-zinc-950 via-stone-950 to-amber-950 p-4 text-white shadow-2xl transition lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="mb-6 rounded-[1.7rem] border border-white/10 bg-white/[0.06] p-4 shadow-xl">
                    <div className="flex items-start justify-between">
                        <div>
                            <h1 className="text-2xl font-black tracking-tight">HardwarePro</h1>
                            <p className="text-xs font-semibold text-amber-200">{copy.subtitle}</p>
                        </div>
                        <button onClick={() => setOpen(false)} className="rounded-xl bg-white/10 p-2 lg:hidden"><X /></button>
                    </div>
                    <div className="mt-4 flex items-center gap-3 rounded-2xl bg-black/20 p-3">
                        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 font-black text-slate-950">{user?.name?.[0] || 'U'}</div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-black">{user?.name}</p>
                            <p className="truncate text-xs text-stone-300">{user?.roles?.[0] || 'User'}</p>
                        </div>
                    </div>
                </div>
                <nav className="space-y-1.5">
                    {menus.filter((m) => user?.roles?.includes('Owner') || !m.permission || user?.permissions?.includes(m.permission)).map((menu) => {
                        const Icon = menu.icon;
                        const active = activePage === menu.key;
                        return (
                            <button key={menu.key} onClick={() => go(menu)} className={`group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold transition ${active ? 'bg-amber-400 text-slate-950 shadow-xl shadow-amber-950/30' : 'text-stone-200 hover:bg-white/10 hover:text-white'}`}>
                                <Icon className="h-5 w-5" />
                                <span>{locale === 'bn' ? menu.bn : menu.name}</span>
                            </button>
                        );
                    })}
                </nav>
                <div className="mt-6 rounded-[1.5rem] border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-50">
                    <ShieldCheck className="mb-2 h-5 w-5 text-amber-300" />
                    {copy.ownerHelp}
                </div>
            </aside>
        </>
    );
}
