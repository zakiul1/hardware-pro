import { useEffect, useMemo, useState } from 'react';
import { FileDown, MessageCircle, Plus, ReceiptText, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, downloadApiFile } from '../services/api.js';
import QuickCreate from '../components/QuickCreate.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import { useConfirm } from '../components/ConfirmDialog.jsx';
import Pagination from '../components/Pagination.jsx';

export default function Sales() {
    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]);
    const [sales, setSales] = useState([]);
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const emptyForm = { customer_id: '', discount: '', transport_cost: '', labour_cost: '', paid_amount: '', payment_method: 'cash', note: '' };
    const emptyItem = { product_id: '', quantity: '', unit_price: '', discount: '' };
    const [form, setForm] = useState(emptyForm);
    const [items, setItems] = useState([{ ...emptyItem }]);
    const [editingSale, setEditingSale] = useState(null);
    const confirm = useConfirm();
    const [pdfTemplate, setPdfTemplate] = useState('a4');

    async function load() {
        const [c, p, s] = await Promise.all([api('/api/customers?per_page=200'), api('/api/products?per_page=200'), api(`/api/sales?page=${page}&per_page=${perPage}`)]);
        setCustomers(c.data || []);
        setProducts(p.data || []);
        setSales(s.data || []);
        setMeta(s.meta || s || { total: s.total || 0 });
    }
    useEffect(() => { load().catch(e => toast.error(e.message)); }, [page, perPage]);

    const subtotal = useMemo(() => items.reduce((sum, item) => sum + Math.max(0, Number(item.quantity || 0) * Number(item.unit_price || 0) - Number(item.discount || 0)), 0), [items]);
    const grandTotal = Math.max(0, subtotal - Number(form.discount || 0) + Number(form.transport_cost || 0) + Number(form.labour_cost || 0));
    const due = Math.max(0, grandTotal - Number(form.paid_amount || 0));

    function selectProduct(index, productId, selectedProduct = null) {
        const product = selectedProduct || products.find(p => String(p.id) === String(productId));
        if (product && !products.some(p => String(p.id) === String(product.id))) setProducts((old) => [product, ...old]);
        const next = [...items];
        next[index] = { ...next[index], product_id: productId, unit_price: product?.selling_price || 0 };
        setItems(next);
    }


    async function downloadPdf(sale) {
        try {
            await downloadApiFile(`/api/sales/${sale.id}/pdf?template=${pdfTemplate}`, `${sale.invoice_no || 'invoice'}-${pdfTemplate}.pdf`);
            toast.success('PDF download started');
        } catch (e) {
            toast.error(e.message);
        }
    }

    async function save(e) {
        e.preventDefault();
        try {
            await api(editingSale ? `/api/sales/${editingSale.id}` : '/api/sales', { method: editingSale ? 'PUT' : 'POST', body: JSON.stringify({ ...form, items }) });
            toast.success(editingSale ? 'Invoice updated' : 'Invoice created');
            setForm(emptyForm);
            setItems([{ ...emptyItem }]);
            setEditingSale(null);
            load();
        } catch (e) { toast.error(e.message); }
    }

    return (
        <section className="space-y-6">
            <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-xl">
                <h1 className="text-3xl font-black">Sales Invoice + PDF + Due Ledger</h1>
                <p className="mt-2 text-stone-200">Create invoice, auto stock-out products, receive partial payment, and update customer due automatically.</p>
            </div>

            <form onSubmit={save} className={`rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900 ${editingSale ? "mobile-edit-sheet" : ""}`}>
                <div className="mb-4 flex items-center gap-2"><ReceiptText /><h2 className="text-xl font-black">Create New Invoice</h2></div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                    <div className="flex min-w-0 gap-2"><SearchableSelect className="min-w-0 flex-1" value={form.customer_id} onChange={(v)=>setForm({...form,customer_id:v})} options={customers} endpoint="/api/customers" placeholder="Walk-in / Select customer" searchPlaceholder="Search customer name/phone/area" getLabel={(c)=>c.name} getSubLabel={(c)=>`${c.phone || ''} ${c.area?.name || ''} Due ৳${c.total_due || 0}`} /><QuickCreate label="Customer" endpoint="/api/customers" fields={['name','phone','address']} payloadBuilder={(f)=>({name:f.name, phone:f.phone, address:f.address, customer_type:'regular', risk_level:'low', status:'active', opening_due:0})} onCreated={load} /></div>
                    <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder="Discount" value={form.discount} onChange={e=>setForm({...form,discount:e.target.value})} />
                    <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder="Transport cost" value={form.transport_cost} onChange={e=>setForm({...form,transport_cost:e.target.value})} />
                    <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder="Labour cost" value={form.labour_cost} onChange={e=>setForm({...form,labour_cost:e.target.value})} />
                </div>

                <div className="mt-5 space-y-3 overflow-visible">
                    <div className="hidden rounded-2xl bg-slate-100 px-4 py-3 text-xs font-black uppercase tracking-wide text-slate-500 dark:bg-slate-800 xl:grid xl:grid-cols-[minmax(280px,1.5fr)_110px_120px_130px_120px_120px_48px] xl:gap-3">
                        <span>Product</span><span>Stock</span><span>Qty</span><span>Rate</span><span>Discount</span><span>Total</span><span></span>
                    </div>
                    {items.map((item, i) => {
                        const product = products.find(p => String(p.id) === String(item.product_id));
                        const total = Math.max(0, Number(item.quantity || 0) * Number(item.unit_price || 0) - Number(item.discount || 0));
                        return <div key={i} className="rounded-3xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                            <div className="grid gap-3 xl:grid-cols-[minmax(280px,1.5fr)_110px_120px_130px_120px_120px_48px] xl:items-center">
                                <div className="min-w-0">
                                    <span className="mb-1 block text-xs font-black uppercase text-slate-400 xl:hidden">Product</span>
                                    <SearchableSelect className="min-w-0" value={item.product_id} onChange={(v, selectedProduct)=>selectProduct(i,v,selectedProduct)} required options={products} endpoint="/api/products" placeholder="Select product" searchPlaceholder="Search product name/SKU/barcode" getLabel={(p)=>p.name} getSubLabel={(p)=>`${p.sku || ''} Stock ${p.stock_qty} ${p.unit?.short_name || ''}`} />
                                </div>
                                <div className="rounded-2xl bg-white px-3 py-3 text-sm font-bold text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                                    <span className="block text-xs font-black uppercase text-slate-400 xl:hidden">Stock</span>{product ? `${product.stock_qty} ${product.unit?.short_name || ''}` : '-'}
                                </div>
                                <label className="grid gap-1 text-xs font-black uppercase text-slate-400">Qty<input className="input" type="number" min="0" step="0.001" placeholder="Qty" value={item.quantity} onChange={e=>{const n=[...items];n[i]={...item,quantity:e.target.value};setItems(n);}} /></label>
                                <label className="grid gap-1 text-xs font-black uppercase text-slate-400">Rate<input className="input" type="number" step="any" min="0" placeholder="Rate" value={item.unit_price} onChange={e=>{const n=[...items];n[i]={...item,unit_price:e.target.value};setItems(n);}} /></label>
                                <label className="grid gap-1 text-xs font-black uppercase text-slate-400">Discount<input className="input" type="number" step="any" min="0" placeholder="Discount" value={item.discount} onChange={e=>{const n=[...items];n[i]={...item,discount:e.target.value};setItems(n);}} /></label>
                                <div className="rounded-2xl bg-white px-3 py-3 font-black dark:bg-slate-900"><span className="block text-xs font-black uppercase text-slate-400">Total</span>৳{total.toFixed(2)}</div>
                                <button type="button" onClick={()=>setItems(items.filter((_,x)=>x!==i))} className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-100 text-rose-600"><Trash2 className="h-4"/></button>
                            </div>
                        </div>;
                    })}
                </div>
                <button type="button" onClick={()=>setItems([...items,{...emptyItem}])} className="mt-3 rounded-2xl bg-slate-200 px-4 py-2 font-bold dark:bg-slate-800"><Plus className="inline h-4" /> Add product</button>

                <div className="mt-5 grid gap-3 md:grid-cols-5">
                    <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder="Paid amount" value={form.paid_amount} onChange={e=>setForm({...form,paid_amount:e.target.value})} />
                    <select className="input" value={form.payment_method} onChange={e=>setForm({...form,payment_method:e.target.value})}><option value="cash">Cash</option><option value="bkash">bKash</option><option value="bank">Bank</option><option value="due">Due</option></select>
                    <div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">Subtotal<br/><b>৳{subtotal.toFixed(2)}</b></div>
                    <div className="rounded-2xl bg-amber-100 p-3 text-amber-800 dark:bg-amber-400/10 dark:text-amber-100">Grand Total<br/><b>৳{grandTotal.toFixed(2)}</b></div>
                    <div className="rounded-2xl bg-rose-100 p-3 text-rose-700 dark:bg-rose-950 dark:text-rose-100">Due<br/><b>৳{due.toFixed(2)}</b></div>
                </div>
                <textarea className="input mt-3" placeholder="Invoice note" value={form.note} onChange={e=>setForm({...form,note:e.target.value})} />
                <button className="mt-4 rounded-2xl bg-amber-500 px-5 py-3 font-bold text-white shadow-lg">{editingSale ? 'Update Invoice' : 'Save Invoice'}</button>{editingSale && <button type="button" onClick={()=>{setEditingSale(null);setForm(emptyForm);setItems([{...emptyItem}]);}} className="ml-2 mt-4 rounded-2xl bg-slate-200 px-5 py-3 font-bold dark:bg-slate-800">Cancel Edit</button>}
            </form>

            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Search /><h2 className="text-xl font-black">Recent Invoices</h2></div><select className="input w-48" value={pdfTemplate} onChange={(e)=>setPdfTemplate(e.target.value)}><option value="a4">Download A4 PDF</option><option value="pos">Download POS Memo</option></select></div>
                <div className="table-wrap"><table className="data-table"><thead><tr className="text-left text-slate-500"><th className="p-3">Invoice</th><th>Customer</th><th>Total</th><th>Paid</th><th>Due</th><th>Status</th><th>PDF / Action</th></tr></thead><tbody>{sales.map(s=><tr key={s.id} className="border-t dark:border-slate-800"><td className="p-3 font-black">{s.invoice_no}</td><td>{s.customer?.name || 'Walk-in'}</td><td>৳{Number(s.grand_total).toFixed(2)}</td><td>৳{Number(s.paid_amount).toFixed(2)}</td><td className="font-black text-rose-600">৳{Number(s.due_amount).toFixed(2)}</td><td>{s.payment_status}</td><td><div className="flex flex-wrap gap-2"><button type="button" onClick={() => downloadPdf(s)} className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-white transition hover:bg-amber-600 dark:bg-white dark:text-slate-950 dark:hover:bg-amber-300"><FileDown className="h-4"/> PDF</button><button type="button" onClick={async()=>{const res=await api(`/api/sales/${s.id}`); const d=res.data; setEditingSale(d); setForm({customer_id:d.customer_id || '', discount:d.discount || '', transport_cost:d.transport_cost || '', labour_cost:d.labour_cost || '', paid_amount:d.paid_amount || '', payment_method:d.payment_method || 'cash', note:d.note || ''}); setItems((d.items||[]).map(it=>({product_id:it.product_id, quantity:it.quantity, unit_price:it.unit_price, discount:it.discount || ''}))); }} className="rounded-xl bg-amber-100 px-3 py-2 font-bold text-amber-800">Edit</button><button type="button" onClick={async()=>{if(await confirm({ title: 'Delete invoice?', message: `Delete invoice ${s.invoice_no}? This cannot be undone.`, confirmText: 'Delete invoice' })){await api(`/api/sales/${s.id}`,{method:'DELETE'}); toast.success('Invoice deleted'); load();}}} className="rounded-xl bg-rose-100 px-3 py-2 font-bold text-rose-700">Delete</button>{s.customer?.phone && <a target="_blank" rel="noreferrer" href={`https://wa.me/${String(s.customer.phone).replace(/\D/g,'')}?text=${encodeURIComponent(`Invoice ${s.invoice_no} total ৳${Number(s.grand_total).toFixed(2)}, paid ৳${Number(s.paid_amount).toFixed(2)}, due ৳${Number(s.due_amount).toFixed(2)}.`)}`} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-white"><MessageCircle className="h-4"/> WhatsApp</a>}</div></td></tr>)}</tbody></table></div>
                <Pagination meta={meta} page={page} perPage={perPage} label="invoices" onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} />
            </div>
        </section>
    );
}
