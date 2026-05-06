import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Banknote, Boxes, Layers, PackageCheck, ShoppingCart, Truck, Users, WalletCards, ReceiptText, MapPin } from 'lucide-react';
import { api } from '../services/api.js';

export default function Dashboard({ setPage }) {
    const [stats, setStats] = useState({ products: 0, categories: 0, suppliers: 0, low_stock: 0, stock_in_today: 0, stock_out_today: 0, customers: 0, areas: 0, total_due: 0, today_sales: 0, today_profit: 0, today_purchases: 0, today_expenses: 0, supplier_due: 0, supplier_credit: 0, top_supplier_due: [], top_supplier_credit: [], recent_supplier_payments: [], recent_supplier_purchases: [] });

    useEffect(() => {
        api('/api/dashboard').then((res) => setStats(res.data)).catch(() => {});
    }, []);

    const cards = [
        { label: 'Total Products', value: stats.products, icon: Boxes },
        { label: 'Categories', value: stats.categories, icon: Layers },
        { label: 'Suppliers', value: stats.suppliers, icon: Truck },
        { label: 'Areas', value: stats.areas, icon: MapPin },
        { label: 'Customers', value: stats.customers, icon: Users },
        { label: 'Total Due', value: `৳ ${Number(stats.total_due || 0).toFixed(2)}`, icon: WalletCards },
        { label: 'Today Sales', value: `৳ ${Number(stats.today_sales || 0).toFixed(2)}`, icon: ReceiptText },
        { label: 'Today Purchases', value: `৳ ${Number(stats.today_purchases || 0).toFixed(2)}`, icon: ShoppingCart },
        { label: 'Today Expenses', value: `৳ ${Number(stats.today_expenses || 0).toFixed(2)}`, icon: Banknote },
        { label: 'Supplier Due', value: `৳ ${Number(stats.supplier_due || 0).toFixed(2)}`, icon: Truck },
        { label: 'Supplier Credit', value: `৳ ${Number(stats.supplier_credit || 0).toFixed(2)}`, icon: WalletCards },
        { label: 'Low Stock Alerts', value: stats.low_stock, icon: AlertTriangle },
        { label: 'Stock In Today', value: Number(stats.stock_in_today || 0).toFixed(2), icon: PackageCheck },
    ];

    return (
        <section className="space-y-8">
            <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-2xl shadow-stone-950/20 md:p-8">
                <p className="text-sm font-semibold uppercase tracking-widest text-amber-200">Premium Hardware Shop ERP</p>
                <h1 className="mt-2 text-3xl font-black md:text-5xl">Purchase, supplier due, expenses, cashbook and profit/loss</h1>
                <p className="mt-3 max-w-2xl text-stone-200">Manage sales, purchase stock-in, supplier dues, supplier credit, expenses, cash movement, and monthly profit/loss from one premium dashboard.</p>
                <div className="mt-6 flex flex-wrap gap-3"><button onClick={() => setPage('sales')} className="rounded-2xl bg-white px-5 py-3 font-black text-stone-900 shadow-xl">Create Invoice</button><button onClick={() => setPage('purchases')} className="rounded-2xl bg-black/25 px-5 py-3 font-black text-white ring-1 ring-white/30">Create Purchase</button><button onClick={() => setPage('reports')} className="rounded-2xl bg-black/25 px-5 py-3 font-black text-white ring-1 ring-white/30">Profit/Loss</button></div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                        <motion.div key={stat.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }} className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
                            <div className="mb-5 inline-flex rounded-2xl bg-amber-100 p-3 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"><Icon /></div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
                            <h3 className="mt-1 text-3xl font-black">{stat.value}</h3>
                        </motion.div>
                    );
                })}
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
                <MiniList title="Top Supplier Due" rows={stats.top_supplier_due || []} amountKey="current_due" empty="No supplier due." />
                <MiniList title="Top Supplier Credit" rows={stats.top_supplier_credit || []} amountKey="credit_balance" empty="No supplier credit." />
                <MiniList title="Recent Supplier Payments" rows={stats.recent_supplier_payments || []} amountKey="amount" nameGetter={(row)=>row.supplier?.name || '-'} empty="No recent payments." />
                <MiniList title="Recent Supplier Purchases" rows={stats.recent_supplier_purchases || []} amountKey="grand_total" nameGetter={(row)=>row.supplier?.name || row.purchase_no || '-'} empty="No recent purchases." />
            </div>
        </section>
    );
}

function MiniList({ title, rows = [], amountKey, nameGetter, empty }) {
    return <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
        <h2 className="mb-4 text-xl font-black">{title}</h2>
        <div className="space-y-2">
            {rows.map((row) => <div key={`${title}-${row.id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-950"><div className="min-w-0"><b className="block truncate">{nameGetter ? nameGetter(row) : row.name}</b><span className="text-xs text-slate-500">{row.phone || row.purchase_no || row.payment_date || ''}</span></div><span className="shrink-0 rounded-xl bg-amber-100 px-3 py-2 text-sm font-black text-amber-800 dark:bg-amber-400/10 dark:text-amber-300">৳ {Number(row[amountKey] || 0).toFixed(2)}</span></div>)}
            {rows.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700">{empty}</p>}
        </div>
    </div>;
}
