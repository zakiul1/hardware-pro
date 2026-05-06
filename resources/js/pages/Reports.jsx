import { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';

export default function Reports() {
    const [report, setReport] = useState(null);
    async function load() { const r = await api('/api/reports/profit-loss'); setReport(r.data); }
    useEffect(()=>{ load().catch(e=>toast.error(e.message)); }, []);
    const cards = report ? [
        ['Sales Total', report.sales_total], ['Sales Paid', report.sales_paid], ['Customer Due', report.customer_due],
        ['Purchase Total', report.purchase_total], ['Purchase Paid', report.purchase_paid], ['Supplier Due', report.supplier_due],
        ['Expenses', report.expense_total], ['Gross Profit', report.gross_profit], ['Net Profit', report.net_profit],
        ['Cash In', report.cash_in], ['Cash Out', report.cash_out], ['Cash Balance', Number(report.cash_in)-Number(report.cash_out)],
    ] : [];
    return <section className="space-y-6">
        <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-xl">
            <h1 className="text-3xl font-black">Profit / Loss + Cash Flow</h1>
            <p className="mt-2 text-stone-200">Monthly sales, purchase, supplier due, customer due, expense, net profit and cashbook overview.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">{cards.map(([title,value])=><div key={title} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"><TrendingUp className="h-5"/></div><p className="text-sm text-slate-500">{title}</p><h2 className={`mt-1 text-2xl font-black ${title.includes('Due') || title.includes('Expense') || title.includes('Out') ? 'text-rose-600' : 'text-slate-900 dark:text-white'}`}>৳{Number(value || 0).toFixed(2)}</h2></div>)}</div>
    </section>;
}
