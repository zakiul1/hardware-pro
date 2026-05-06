import { useEffect, useMemo, useState } from 'react';
import { Eye, FileImage, Plus, ShoppingCart, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';
import QuickCreate from '../components/QuickCreate.jsx';
import Pagination from '../components/Pagination.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import { useConfirm } from '../components/ConfirmDialog.jsx';

const emptyPurchaseForm = { supplier_id:'', discount:'', transport_cost:'', labour_cost:'', paid_amount:'', payment_method:'cash', note:'' };
const emptyItem = { product_id:'', quantity:'', unit_cost:'', discount:'' };

export default function Purchases() {
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [payments, setPayments] = useState([]);
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const [payment, setPayment] = useState({ supplier_id:'', amount:'', method:'cash', note:'' });
    const [form, setForm] = useState(emptyPurchaseForm);
    const [items, setItems] = useState([{ ...emptyItem }]);
    const [selectedSupplier, setSelectedSupplier] = useState(null);
    const [supplierDoc, setSupplierDoc] = useState({ type:'supplier_memo', title:'', files:[] });
    const confirm = useConfirm();

    async function load() {
        const [s,p,pr,pay] = await Promise.all([
            api('/api/suppliers?per_page=0'),
            api('/api/products?per_page=500'),
            api(`/api/purchases?page=${page}&per_page=${perPage}`),
            api('/api/supplier-payments?per_page=10'),
        ]);
        setSuppliers(s.data || []); setProducts(p.data || []); setPurchases(pr.data || []); setPayments(pay.data || []);
        setMeta(pr.meta || pr || { total: pr.total || 0 });
    }
    useEffect(()=>{ load().catch(e=>toast.error(e.message)); }, [page, perPage]);

    const subtotal = useMemo(()=>items.reduce((sum,item)=>sum + Math.max(0, Number(item.quantity||0)*Number(item.unit_cost||0)-Number(item.discount||0)),0),[items]);
    const grandTotal = Math.max(0, subtotal - Number(form.discount||0) + Number(form.transport_cost||0) + Number(form.labour_cost||0));
    const due = Math.max(0, grandTotal - Number(form.paid_amount||0));

    function selectProduct(index, productId, selectedProduct = null) {
        const product = selectedProduct || products.find(p=>String(p.id)===String(productId));
        if (product && !products.some(p => String(p.id) === String(product.id))) setProducts((old) => [product, ...old]);
        const next = [...items]; next[index] = { ...next[index], product_id:productId, unit_cost: product?.purchase_price || '' }; setItems(next);
    }

    async function save(e) {
        e.preventDefault();
        try {
            await api('/api/purchases', { method:'POST', body: JSON.stringify({ ...form, items }) });
            toast.success('Purchase saved and stock increased');
            setForm(emptyPurchaseForm); setItems([{ ...emptyItem }]); load();
        } catch (e) { toast.error(e.message); }
    }

    async function deletePurchase(purchase) {
        if (!(await confirm({ title: 'Delete purchase?', message: `Delete purchase ${purchase.purchase_no}? Stock and supplier ledger will be adjusted.`, confirmText: 'Delete purchase' }))) return;
        try { await api(`/api/purchases/${purchase.id}`, { method:'DELETE' }); toast.success('Purchase deleted'); load(); }
        catch (e) { toast.error(e.message); }
    }

    async function paySupplier(e) {
        e.preventDefault();
        try { await api('/api/supplier-payments', { method:'POST', body: JSON.stringify(payment) }); toast.success('Supplier payment saved'); setPayment({ supplier_id:'', amount:'', method:'cash', note:'' }); load(); }
        catch (e) { toast.error(e.message); }
    }

    async function openSupplier(id) {
        try { const res = await api(`/api/suppliers/${id}`); setSelectedSupplier(res.data); }
        catch (e) { toast.error(e.message); }
    }

    async function uploadSupplierDocs(e) {
        e.preventDefault();
        if (!selectedSupplier) return;
        const fd = new FormData();
        fd.append('type', supplierDoc.type); fd.append('title', supplierDoc.title || '');
        [...supplierDoc.files].forEach(file => fd.append('files[]', file));
        try { await api(`/api/suppliers/${selectedSupplier.id}/documents`, { method:'POST', body: fd }); toast.success('Supplier memo uploaded'); setSupplierDoc({ type:'supplier_memo', title:'', files:[] }); openSupplier(selectedSupplier.id); }
        catch (e) { toast.error(e.message); }
    }

    async function deleteSupplierDoc(doc) {
        if (!(await confirm({ title: 'Delete supplier document?', message: 'Delete this supplier document? This cannot be undone.', confirmText: 'Delete document' }))) return;
        try { await api(`/api/suppliers/${selectedSupplier.id}/documents/${doc.id}`, { method:'DELETE' }); toast.success('Document deleted'); openSupplier(selectedSupplier.id); }
        catch(e){ toast.error(e.message); }
    }

    return <section className="space-y-6">
        <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-xl">
            <h1 className="text-3xl font-black">Purchase + Supplier Due</h1>
            <p className="mt-2 text-emerald-50">Searchable product/supplier selection, supplier ledger, memo upload, payment tracking and stock-in.</p>
        </div>

        <form onSubmit={save} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2"><ShoppingCart /><h2 className="text-xl font-black">Create Purchase</h2></div>
            <div className="grid gap-3 md:grid-cols-5">
                <div className="flex gap-2"><SearchableSelect value={form.supplier_id} onChange={(v)=>setForm({...form,supplier_id:v})} options={suppliers} endpoint="/api/suppliers" placeholder="Select supplier" searchPlaceholder="Search supplier name/phone" getLabel={(s)=>s.name} getSubLabel={(s)=>`${s.phone || ''} Due ৳${Number(s.current_due || s.opening_due || 0).toFixed(2)}`} /><QuickCreate label="Supplier" endpoint="/api/suppliers" fields={['name','phone','email','address']} payloadBuilder={(f)=>({name:f.name, phone:f.phone, email:f.email, address:f.address, opening_due:0, is_active:true})} onCreated={load} /></div>
                <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder="Discount" value={form.discount} onChange={e=>setForm({...form,discount:e.target.value})}/>
                <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder="Transport cost" value={form.transport_cost} onChange={e=>setForm({...form,transport_cost:e.target.value})}/>
                <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder="Labour cost" value={form.labour_cost} onChange={e=>setForm({...form,labour_cost:e.target.value})}/>
                <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder="Paid amount" value={form.paid_amount} onChange={e=>setForm({...form,paid_amount:e.target.value})}/>
            </div>
            <div className="table-wrap mt-5"><table className="data-table"><thead><tr className="bg-slate-100 text-left dark:bg-slate-800"><th className="p-3">Product</th><th>Current Stock</th><th>Qty</th><th>Cost</th><th>Discount</th><th>Total</th><th></th></tr></thead><tbody>{items.map((item,i)=>{ const product=products.find(p=>String(p.id)===String(item.product_id)); const total=Math.max(0,Number(item.quantity||0)*Number(item.unit_cost||0)-Number(item.discount||0)); return <tr key={i} className="border-t dark:border-slate-800"><td className="p-3 min-w-80"><SearchableSelect value={item.product_id} onChange={(v, selectedProduct)=>selectProduct(i,v,selectedProduct)} required options={products} endpoint="/api/products" placeholder="Select product" searchPlaceholder="Search product name/SKU/barcode" getLabel={(p)=>p.name} getSubLabel={(p)=>`${p.sku || ''} Stock ${p.stock_qty} ${p.unit?.short_name || ''}`} /></td><td>{product ? `${product.stock_qty} ${product.unit?.short_name || ''}` : '-'}</td><td><input className="input w-28" type="number" min="0" step="0.001" placeholder="Qty" value={item.quantity} onChange={e=>{const n=[...items];n[i]={...item,quantity:e.target.value};setItems(n);}}/></td><td><input className="input w-32" type="number" step="any" min="0" placeholder="Cost" value={item.unit_cost} onChange={e=>{const n=[...items];n[i]={...item,unit_cost:e.target.value};setItems(n);}}/></td><td><input className="input w-28" type="number" step="any" min="0" placeholder="Discount" value={item.discount} onChange={e=>{const n=[...items];n[i]={...item,discount:e.target.value};setItems(n);}}/></td><td className="font-black">৳{total.toFixed(2)}</td><td><button type="button" onClick={()=>setItems(items.filter((_,x)=>x!==i))} className="rounded-xl bg-rose-100 p-2 text-rose-600"><Trash2 className="h-4"/></button></td></tr>})}</tbody></table></div>
            <button type="button" onClick={()=>setItems([...items,{...emptyItem}])} className="mt-3 rounded-2xl bg-slate-200 px-4 py-2 font-bold dark:bg-slate-800"><Plus className="inline h-4"/> Add product</button>
            <div className="mt-5 grid gap-3 md:grid-cols-4"><select className="input" value={form.payment_method} onChange={e=>setForm({...form,payment_method:e.target.value})}><option value="cash">Cash</option><option value="bkash">bKash</option><option value="bank">Bank</option><option value="due">Due</option></select><div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">Subtotal<br/><b>৳{subtotal.toFixed(2)}</b></div><div className="rounded-2xl bg-amber-100 p-3 text-amber-800 dark:bg-amber-400/10 dark:text-amber-100">Grand Total<br/><b>৳{grandTotal.toFixed(2)}</b></div><div className="rounded-2xl bg-rose-100 p-3 text-rose-700 dark:bg-rose-950 dark:text-rose-100">Supplier Due<br/><b>৳{due.toFixed(2)}</b></div></div>
            <textarea className="input mt-3" placeholder="Purchase note" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/>
            <button className="mt-4 rounded-2xl bg-amber-500 px-5 py-3 font-bold text-white shadow-lg">Save Purchase</button>
        </form>

        <div className="grid gap-6 xl:grid-cols-2">
            <form onSubmit={paySupplier} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                <h2 className="mb-4 text-xl font-black">Supplier Payment</h2>
                <div className="grid gap-3 md:grid-cols-2"><SearchableSelect value={payment.supplier_id} onChange={(v)=>setPayment({...payment,supplier_id:v})} required options={suppliers} endpoint="/api/suppliers" placeholder="Select supplier" searchPlaceholder="Search supplier" getLabel={(s)=>s.name} getSubLabel={(s)=>`${s.phone || ''} Due ৳${Number(s.current_due || 0).toFixed(2)}`} /><input className="input" type="number" step="any" min="0.01" placeholder="Amount" value={payment.amount} onChange={e=>setPayment({...payment,amount:e.target.value})} required/><select className="input" value={payment.method} onChange={e=>setPayment({...payment,method:e.target.value})}><option value="cash">Cash</option><option value="bkash">bKash</option><option value="bank">Bank</option></select><input className="input" placeholder="Note / reference" value={payment.note} onChange={e=>setPayment({...payment,note:e.target.value})}/></div>
                <button className="mt-4 rounded-2xl bg-slate-900 px-5 py-3 font-bold text-white">Save Payment</button>
            </form>
            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><h2 className="mb-4 text-xl font-black">Latest Supplier Payments</h2><div className="space-y-2">{payments.map(p=><div key={p.id} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800"><b>{p.supplier?.name}</b> paid <b>৳{Number(p.amount).toFixed(2)}</b><br/><span className="text-xs text-slate-500">{p.payment_date} · {p.method} · {p.note || '-'}</span></div>)}</div></div>
        </div>

        <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><h2 className="mb-4 text-xl font-black">Supplier Management</h2><div className="mobile-card-list">{suppliers.map(s=><div key={s.id} className="mobile-data-card"><div className="mb-3 flex items-start justify-between gap-3"><div><b>{s.name}</b><p className="text-xs text-slate-500">{s.phone || '-'} · {s.address || '-'}</p></div><button type="button" onClick={()=>openSupplier(s.id)} className="rounded-xl bg-amber-100 px-3 py-2 text-sm font-black text-amber-700">View</button></div><div className="mobile-kv"><span>Total purchase</span><span>৳{Number(s.total_purchase || 0).toFixed(2)}</span></div><div className="mobile-kv"><span>Total paid</span><span>৳{Number(s.total_paid || 0).toFixed(2)}</span></div><div className="mobile-kv"><span>Current due</span><span className="text-rose-600">৳{Number(s.current_due || 0).toFixed(2)}</span></div><div className="mobile-kv"><span>Credit</span><span className="text-emerald-600">৳{Number(s.credit_balance || 0).toFixed(2)}</span></div><div className="mobile-kv"><span>Documents</span><span>{s.documents_count || 0}</span></div></div>)}</div><div className="table-wrap desktop-table"><table className="data-table"><thead><tr><th className="data-th">Supplier</th><th className="data-th">Phone</th><th className="data-th">Total Purchase</th><th className="data-th">Total Paid</th><th className="data-th">Current Due</th><th className="data-th">Credit</th><th className="data-th">Last Purchase/Payment</th><th className="data-th">Docs</th><th className="data-th">Action</th></tr></thead><tbody>{suppliers.map(s=><tr key={s.id}><td className="data-td font-black">{s.name}<p className="text-xs font-normal text-slate-500">{s.address || '-'}</p></td><td className="data-td">{s.phone || '-'}</td><td className="data-td">৳{Number(s.total_purchase || 0).toFixed(2)}</td><td className="data-td">৳{Number(s.total_paid || 0).toFixed(2)}</td><td className="data-td font-black text-rose-600">৳{Number(s.current_due || 0).toFixed(2)}</td><td className="data-td font-black text-emerald-600">৳{Number(s.credit_balance || 0).toFixed(2)}</td><td className="data-td">{s.last_purchase_at || '-'} / {s.last_payment_at || '-'}</td><td className="data-td">{s.documents_count || 0}</td><td className="data-td"><button type="button" onClick={()=>openSupplier(s.id)} className="rounded-xl bg-amber-100 px-3 py-2 font-bold text-amber-700">View</button></td></tr>)}</tbody></table></div></div>

        <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><h2 className="mb-4 text-xl font-black">Recent Purchases</h2><div className="table-wrap"><table className="data-table"><thead><tr className="text-left text-slate-500"><th className="p-3">Purchase No</th><th>Supplier</th><th>Total</th><th>Paid</th><th>Due</th><th>Status</th><th>Action</th></tr></thead><tbody>{purchases.map(p=><tr key={p.id} className="border-t dark:border-slate-800"><td className="p-3 font-black">{p.purchase_no}</td><td>{p.supplier?.name || '-'}</td><td>৳{Number(p.grand_total).toFixed(2)}</td><td>৳{Number(p.paid_amount).toFixed(2)}</td><td className="font-black text-rose-600">৳{Number(p.due_amount).toFixed(2)}</td><td>{p.payment_status}</td><td><div className="flex gap-2">{p.supplier_id && <button type="button" onClick={()=>openSupplier(p.supplier_id)} className="rounded-xl bg-amber-100 p-2 text-amber-700"><Eye className="h-4"/></button>}<button type="button" onClick={()=>deletePurchase(p)} className="rounded-xl bg-rose-100 p-2 text-rose-700"><Trash2 className="h-4"/></button></div></td></tr>)}</tbody></table></div><Pagination meta={meta} page={page} perPage={perPage} label="purchases" onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} /></div>

        {selectedSupplier && <div className="rounded-[2rem] border border-amber-200 bg-white p-5 shadow-2xl dark:border-amber-400/20 dark:bg-slate-950">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-black uppercase tracking-widest text-amber-500">Supplier Profile</p>
                    <h2 className="text-3xl font-black">{selectedSupplier.name}</h2>
                    <p>{selectedSupplier.phone || '-'} · Due ৳{Number(selectedSupplier.current_due || 0).toFixed(2)} · Credit ৳{Number(selectedSupplier.credit_balance || 0).toFixed(2)}</p>
                </div>
                <button type="button" onClick={()=>setSelectedSupplier(null)} className="rounded-2xl bg-slate-100 px-4 py-2 font-black dark:bg-slate-800">Close</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <div className="rounded-2xl bg-amber-50 p-4 dark:bg-amber-400/10"><p className="text-xs font-black text-amber-700">Total Purchase</p><b>৳{Number(selectedSupplier.total_purchase || 0).toFixed(2)}</b></div>
                <div className="rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-400/10"><p className="text-xs font-black text-emerald-700">Total Paid</p><b>৳{Number(selectedSupplier.total_paid || 0).toFixed(2)}</b></div>
                <div className="rounded-2xl bg-rose-50 p-4 dark:bg-rose-400/10"><p className="text-xs font-black text-rose-700">Current Due</p><b>৳{Number(selectedSupplier.current_due || 0).toFixed(2)}</b></div>
                <div className="rounded-2xl bg-sky-50 p-4 dark:bg-sky-400/10"><p className="text-xs font-black text-sky-700">Credit Balance</p><b>৳{Number(selectedSupplier.credit_balance || 0).toFixed(2)}</b></div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900"><p className="text-xs font-black text-slate-500">Documents</p><b>{selectedSupplier.documents_count || selectedSupplier.documents?.length || 0}</b></div>
            </div>
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900">
                    <h3 className="mb-3 text-lg font-black">Ledger History</h3>
                    <div className="table-wrap"><table className="data-table"><thead><tr><th className="data-th">Date</th><th className="data-th">Type</th><th className="data-th">Payment</th><th className="data-th">Purchase</th><th className="data-th">Balance</th></tr></thead><tbody>{selectedSupplier.supplier_ledgers?.map(l=><tr key={l.id}><td className="data-td">{new Date(l.created_at).toLocaleString()}</td><td className="data-td">{l.type}</td><td className="data-td">৳{Number(l.debit).toFixed(2)}</td><td className="data-td">৳{Number(l.credit).toFixed(2)}</td><td className="data-td font-black">৳{Number(l.balance).toFixed(2)}</td></tr>)}</tbody></table></div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900">
                    <h3 className="mb-3 flex items-center gap-2 text-lg font-black"><FileImage/> Supplier Memo / Documents</h3>
                    <form onSubmit={uploadSupplierDocs} className="grid gap-2"><select className="input" value={supplierDoc.type} onChange={e=>setSupplierDoc({...supplierDoc,type:e.target.value})}><option value="supplier_memo">Supplier memo</option><option value="payment_proof">Payment proof</option><option value="other">Other</option></select><input className="input" placeholder="Title / note" value={supplierDoc.title} onChange={e=>setSupplierDoc({...supplierDoc,title:e.target.value})}/><input className="input" type="file" multiple accept="image/*,.pdf" onChange={e=>setSupplierDoc({...supplierDoc,files:e.target.files})}/><button className="rounded-2xl bg-slate-900 px-4 py-2 font-bold text-white"><UploadCloud className="inline h-4"/> Upload</button></form>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">{selectedSupplier.documents?.map(doc=><div key={doc.id} className="rounded-2xl border p-3 dark:border-slate-700"><p className="mb-2 text-xs font-black text-amber-600">{doc.type}</p>{doc.mime_type?.startsWith('image/') ? <a href={doc.file_url} target="_blank"><img src={doc.file_url} className="h-32 w-full rounded-xl object-cover"/></a> : <a href={doc.file_url} target="_blank" className="font-bold underline">Open file</a>}<p className="mt-2 text-sm font-bold">{doc.title || doc.file_name}</p><button onClick={()=>deleteSupplierDoc(doc)} className="mt-2 rounded-xl bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">Delete</button></div>)}</div>
                </div>
            </div>
        </div>}
    </section>;
}
