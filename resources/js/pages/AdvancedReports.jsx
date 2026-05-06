import { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';
import Pagination from '../components/Pagination.jsx';

export default function AdvancedReports() {
    const [tab, setTab] = useState('sales');
    const [filter, setFilter] = useState({ from: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0,10), to: new Date().toISOString().slice(0,10), payment_status: '' });
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState({});
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(30);

    async function load() {
        const params = new URLSearchParams({ ...Object.fromEntries(Object.entries(filter).filter(([,v])=>v)), page, per_page: perPage }).toString();
        const endpoint = tab === 'stock' ? '/api/reports/stock' : (tab === 'closing' ? '/api/reports/closing' : `/api/reports/${tab}`);
        const res = await api(`${endpoint}?${params}`);
        if (tab === 'stock') { setRows(res.data || []); setMeta(res.meta || res || { total: res.total || 0 }); setSummary({ total: res.total || res.meta?.total || 0 }); }
        else if (tab === 'closing') { setRows([]); setSummary(res.data || {}); }
        else { setRows(res.data?.data || []); setMeta(res.data || { total: 0, current_page: 1, last_page: 1 }); setSummary(res.summary || {}); }
    }

    useEffect(()=>{ load().catch(e=>toast.error(e.message)); }, [tab, page, perPage]);

    async function exportCsv() {
        const token = localStorage.getItem('hardware_token');
        const params = new URLSearchParams(Object.fromEntries(Object.entries(filter).filter(([,v])=>v))).toString();
        const response = await fetch(`/api/reports/export/${tab}?${params}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'text/csv' } });
        if (!response.ok) return toast.error('Export failed');
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `${tab}-report.csv`; a.click(); URL.revokeObjectURL(url);
    }

    return <section className="space-y-6">
        <div className="premium-header"><p className="text-sm font-black uppercase tracking-widest text-amber-300">Reports & Export</p><h1 className="mt-2 text-3xl font-black">Advanced Reports & Export</h1><p className="mt-2 text-stone-300">Sales, purchase, stock and due reports with date range filters and CSV export.</p></div>
        <div className="card">
            <div className="mb-4 flex flex-wrap gap-2">{['sales','purchases','stock','closing'].map(t=><button key={t} onClick={()=>{setTab(t);setPage(1);}} className={`rounded-2xl px-4 py-3 text-sm font-black capitalize ${tab===t?'bg-amber-400 text-slate-950':'bg-slate-100 dark:bg-slate-800'}`}>{t}</button>)}</div>
            <div className="form-grid">
                {tab !== 'stock' && <><input className="input" type="date" value={filter.from} onChange={e=>setFilter({...filter,from:e.target.value})}/><input className="input" type="date" value={filter.to} onChange={e=>setFilter({...filter,to:e.target.value})}/><select className="input" value={filter.payment_status} onChange={e=>setFilter({...filter,payment_status:e.target.value})}><option value="">All payment status</option><option value="paid">Paid</option><option value="partial">Partial</option><option value="due">Due</option></select></>}
                {tab === 'stock' && <><input className="input" placeholder="Search product/SKU" value={filter.search || ''} onChange={e=>setFilter({...filter,search:e.target.value})}/><select className="input" value={filter.stock_status || ''} onChange={e=>setFilter({...filter,stock_status:e.target.value})}><option value="">All stock</option><option value="low">Low stock only</option></select></>}
                <button className="btn-primary" onClick={() => (page !== 1 ? setPage(1) : load())}><Search className="inline h-4"/> Load</button>{tab !== 'closing' && <button className="btn-dark" onClick={exportCsv}><Download className="inline h-4"/> Export CSV</button>}
            </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(summary).map(([k,v])=><div key={k} className="card"><p className="text-xs font-black uppercase text-slate-500">{k.replaceAll('_',' ')}</p><h3 className="mt-2 text-2xl font-black">{typeof v === 'number' ? `৳${Number(v).toFixed(2)}` : v}</h3></div>)}
        </div>
        {tab !== 'closing' && <div className="card"><div className="table-wrap"><table className="data-table"><thead>{tab==='sales'?<tr><th className="data-th">Invoice</th><th className="data-th">Customer</th><th className="data-th">Area</th><th className="data-th">Total</th><th className="data-th">Paid</th><th className="data-th">Due</th><th className="data-th">Profit</th><th className="data-th">Status</th></tr>:tab==='purchases'?<tr><th className="data-th">Purchase</th><th className="data-th">Supplier</th><th className="data-th">Total</th><th className="data-th">Paid</th><th className="data-th">Due</th><th className="data-th">Status</th></tr>:<tr><th className="data-th">Product</th><th className="data-th">Category</th><th className="data-th">Brand</th><th className="data-th">Stock</th><th className="data-th">Buy</th><th className="data-th">Sell</th><th className="data-th">Status</th></tr>}</thead><tbody>{rows.map(row=> tab==='sales'?<tr key={row.id}><td className="data-td font-black">{row.invoice_no}</td><td className="data-td">{row.customer?.name || '-'}</td><td className="data-td">{row.area?.name || '-'}</td><td className="data-td">৳{Number(row.grand_total).toFixed(2)}</td><td className="data-td">৳{Number(row.paid_amount).toFixed(2)}</td><td className="data-td text-rose-600">৳{Number(row.due_amount).toFixed(2)}</td><td className="data-td text-emerald-600">৳{Number(row.profit_amount).toFixed(2)}</td><td className="data-td">{row.payment_status}</td></tr>:tab==='purchases'?<tr key={row.id}><td className="data-td font-black">{row.purchase_no}</td><td className="data-td">{row.supplier?.name || '-'}</td><td className="data-td">৳{Number(row.grand_total).toFixed(2)}</td><td className="data-td">৳{Number(row.paid_amount).toFixed(2)}</td><td className="data-td text-rose-600">৳{Number(row.due_amount).toFixed(2)}</td><td className="data-td">{row.payment_status}</td></tr>:<tr key={row.id}><td className="data-td"><b>{row.name}</b><p className="text-xs text-slate-500">{row.sku}</p></td><td className="data-td">{row.category?.name}</td><td className="data-td">{row.brand?.name || '-'}</td><td className="data-td font-black">{row.stock_qty} {row.unit?.short_name}</td><td className="data-td">৳{Number(row.purchase_price).toFixed(2)}</td><td className="data-td">৳{Number(row.selling_price).toFixed(2)}</td><td className="data-td">{Number(row.stock_qty)<=Number(row.min_stock_qty)?'Low':'OK'}</td></tr>)}</tbody></table></div><Pagination meta={meta} page={page} perPage={perPage} label={tab === 'stock' ? 'products' : tab} onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} /></div>}
    </section>;
}
