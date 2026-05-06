import { useEffect, useState } from 'react';
import { AlertTriangle, Bell, Boxes, Truck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';

export default function Notifications() {
    const [data, setData] = useState({ low_stock: [], high_due_customers: [], supplier_dues: [], supplier_credits: [], total_alerts: 0 });

    async function load() {
        try {
            const res = await api('/api/notifications');
            setData(res.data);
        } catch (error) {
            toast.error(error.message);
        }
    }

    useEffect(() => { load(); }, []);

    return (
        <section className="space-y-6">
            <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-2xl">
                <p className="text-sm font-bold uppercase tracking-widest text-amber-200">Smart Alerts</p>
                <h1 className="mt-2 text-3xl font-black">Notifications & Risk Center</h1>
                <p className="mt-2 text-stone-200">Low stock, high customer due, supplier due and supplier credit alerts are collected in one place.</p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 font-black"><Bell className="h-5 w-5" /> Total alerts: {data.total_alerts}</div>
            </div>

            <div className="grid gap-6 xl:grid-cols-4">
                <AlertPanel title="Low Stock" icon={Boxes} count={data.low_stock.length}>
                    {data.low_stock.map((p) => <Row key={p.id} title={p.name} sub={`${p.category?.name || 'Product'} • Min ${p.min_stock_qty}`} value={`${Number(p.stock_qty).toFixed(2)} ${p.unit?.short_name || ''}`} danger />)}
                    {data.low_stock.length === 0 && <Empty text="No low stock product." />}
                </AlertPanel>
                <AlertPanel title="High Due Customers" icon={Users} count={data.high_due_customers.length}>
                    {data.high_due_customers.map((c) => <Row key={c.id} title={c.name} sub={`${c.phone || 'No phone'} • ${c.area?.name || 'No area'}`} value={`৳ ${Number(c.total_due).toFixed(2)}`} danger={c.risk_level === 'high'} />)}
                    {data.high_due_customers.length === 0 && <Empty text="No high-risk customer due." />}
                </AlertPanel>
                <AlertPanel title="Supplier Due" icon={Truck} count={data.supplier_dues.length}>
                    {data.supplier_dues.map((s) => <Row key={s.id} title={s.name} sub={`${s.phone || 'No phone'} • Last ${s.last_purchase_at || s.last_payment_at || '-'}`} value={`৳ ${Number(s.current_due || 0).toFixed(2)}`} />)}
                    {data.supplier_dues.length === 0 && <Empty text="No supplier due alert." />}
                </AlertPanel>
                <AlertPanel title="Supplier Credit" icon={Truck} count={data.supplier_credits.length}>
                    {data.supplier_credits.map((s) => <Row key={s.id} title={s.name} sub={`${s.phone || 'No phone'} • Last ${s.last_payment_at || s.last_purchase_at || '-'}`} value={`৳ ${Number(s.credit_balance || 0).toFixed(2)}`} />)}
                    {data.supplier_credits.length === 0 && <Empty text="No supplier credit." />}
                </AlertPanel>
            </div>
        </section>
    );
}

function AlertPanel({ title, icon: Icon, count, children }) {
    return <div className="rounded-[1.7rem] border border-stone-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900"><div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-xl font-black"><Icon className="text-amber-500" /> {title}</h2><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800 dark:bg-amber-400/10 dark:text-amber-300">{count}</span></div><div className="space-y-3">{children}</div></div>;
}

function Row({ title, sub, value, danger = false }) {
    return <div className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 p-3 dark:bg-slate-950"><div className="min-w-0"><p className="truncate font-black">{title}</p><p className="truncate text-xs text-stone-500 dark:text-slate-400">{sub}</p></div><div className={`shrink-0 rounded-xl px-3 py-2 text-sm font-black ${danger ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-400/10 dark:text-amber-300'}`}>{value}</div></div>;
}

function Empty({ text }) {
    return <div className="rounded-2xl border border-dashed border-stone-300 p-5 text-center text-sm text-stone-500 dark:border-slate-700 dark:text-slate-400"><AlertTriangle className="mx-auto mb-2 h-5 w-5" />{text}</div>;
}
