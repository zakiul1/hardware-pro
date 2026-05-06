import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';
import Pagination from '../components/Pagination.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';

export default function SaleReturns() {
    const [sales, setSales] = useState([]);
    const [returns, setReturns] = useState([]);
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const [saleId, setSaleId] = useState('');
    const [sale, setSale] = useState(null);
    const [items, setItems] = useState([]);
    const [reason, setReason] = useState('');
    const [method, setMethod] = useState('cash');

    async function load() {
        const [s, r] = await Promise.all([api('/api/sales?per_page=200'), api(`/api/sale-returns?page=${page}&per_page=${perPage}`)]);
        setSales(s.data || []);
        setReturns(r.data || []);
        setMeta(r.meta || r || { total: r.total || 0 });
    }

    useEffect(() => { load().catch((e) => toast.error(e.message)); }, [page, perPage]);

    async function selectSale(id) {
        setSaleId(id);
        setSale(null);
        setItems([]);
        if (!id) return;
        try {
            const res = await api(`/api/sales/${id}`);
            setSale(res.data);
            setItems((res.data.items || []).map((item) => ({ sale_item_id: item.id, product_name: item.product_name, sold: item.quantity, unit_price: item.unit_price, quantity: '' })));
        } catch (error) {
            toast.error(error.message);
        }
    }

    const total = useMemo(() => items.reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.unit_price || 0)), 0), [items]);
    const selectedItems = items.filter((item) => Number(item.quantity || 0) > 0);

    async function submit(e) {
        e.preventDefault();
        if (!saleId) return toast.error('Select invoice first');
        if (selectedItems.length === 0) return toast.error('Enter at least one return quantity');
        try {
            await api('/api/sale-returns', { method: 'POST', body: JSON.stringify({ sale_id: saleId, method, reason, items: selectedItems.map(({ sale_item_id, quantity }) => ({ sale_item_id, quantity })) }) });
            toast.success('Sale return completed');
            setSaleId(''); setSale(null); setItems([]); setReason('');
            load();
        } catch (error) {
            toast.error(error.message);
        }
    }

    return (
        <section className="space-y-6">
            <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-2xl">
                <p className="text-sm font-bold uppercase tracking-widest text-amber-200">Return & Refund</p>
                <h1 className="mt-2 text-3xl font-black">Sales Return Management</h1>
                <p className="mt-2 text-stone-200">Return sold products, restock automatically, adjust customer due and record cash refund.</p>
            </div>

            <form onSubmit={submit} className="rounded-[1.7rem] border border-stone-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center gap-2"><RotateCcw className="text-amber-500" /><h2 className="text-xl font-black">Create Sale Return</h2></div>
                <div className="grid gap-3 md:grid-cols-3">
                    <SearchableSelect value={saleId} onChange={(v)=>selectSale(v)} options={sales} endpoint="/api/sales" placeholder="Select invoice" searchPlaceholder="Search invoice/customer/phone" getLabel={(s)=>s.invoice_no} getSubLabel={(s)=>`${s.customer?.name || 'Walk-in'} ৳${Number(s.grand_total || 0).toFixed(2)}`} />
                    <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}><option value="cash">Cash</option><option value="bkash">bKash</option><option value="bank">Bank</option><option value="due_adjustment">Due Adjustment</option></select>
                    <input className="input" placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
                </div>

                {sale && <div className="mt-5 rounded-2xl bg-stone-50 p-4 dark:bg-slate-950"><p className="font-black">Invoice: {sale.invoice_no}</p><p className="text-sm text-stone-500 dark:text-slate-400">Customer: {sale.customer?.name || 'Walk-in'} • Due: ৳{Number(sale.due_amount || 0).toFixed(2)}</p></div>}

                <div className="table-wrap mt-5">
                    <table className="data-table"><thead><tr className="text-left text-stone-500"><th className="p-3">Product</th><th>Sold Qty</th><th>Rate</th><th>Return Qty</th><th>Total</th><th></th></tr></thead><tbody>
                        {items.map((item, i) => <tr key={item.sale_item_id} className="border-t dark:border-slate-800"><td className="p-3 font-bold">{item.product_name}</td><td>{Number(item.sold).toFixed(2)}</td><td>৳{Number(item.unit_price).toFixed(2)}</td><td><input className="input w-32" type="number" step="0.001" value={item.quantity} onChange={(e) => { const next = [...items]; next[i] = { ...item, quantity: e.target.value }; setItems(next); }} /></td><td className="font-black">৳{(Number(item.quantity || 0) * Number(item.unit_price || 0)).toFixed(2)}</td><td><button type="button" onClick={() => { const next = [...items]; next[i] = { ...item, quantity: '' }; setItems(next); }} className="rounded-xl bg-rose-100 p-2 text-rose-600"><Trash2 className="h-4 w-4" /></button></td></tr>)}
                        {items.length === 0 && <tr><td colSpan="6" className="p-8 text-center text-stone-500">Select an invoice to load sale items.</td></tr>}
                    </tbody></table>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 p-4 text-amber-900 dark:bg-amber-400/10 dark:text-amber-100"><b>Return Total: ৳{total.toFixed(2)}</b><button className="rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 font-black text-white shadow-lg">Complete Return</button></div>
            </form>

            <div className="rounded-[1.7rem] border border-stone-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <h2 className="mb-4 flex items-center gap-2 text-xl font-black"><Search className="text-amber-500" /> Recent Returns</h2>
                <div className="table-wrap"><table className="data-table"><thead><tr className="text-left text-stone-500"><th className="p-3">Return No</th><th>Invoice</th><th>Customer</th><th>Total</th><th>Due Adjusted</th><th>Cash Refunded</th></tr></thead><tbody>{returns.map((r) => <tr key={r.id} className="border-t dark:border-slate-800"><td className="p-3 font-black">{r.return_no}</td><td>{r.sale?.invoice_no}</td><td>{r.customer?.name || 'Walk-in'}</td><td>৳{Number(r.subtotal).toFixed(2)}</td><td>৳{Number(r.due_adjusted).toFixed(2)}</td><td>৳{Number(r.cash_refunded).toFixed(2)}</td></tr>)}</tbody></table></div>
                <Pagination meta={meta} page={page} perPage={perPage} label="returns" onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} />
            </div>
        </section>
    );
}
