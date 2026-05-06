import { useEffect, useState } from 'react';
import { Camera, Edit3, Eye, FileDown, FileText, FileUp, Image as ImageIcon, MapPin, MessageCircle, Plus, Search, Trash2, UserPlus, WalletCards, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, downloadApiFile } from '../services/api.js';
import QuickCreate from '../components/QuickCreate.jsx';
import Pagination from '../components/Pagination.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import MasterDataManager from '../components/MasterDataManager.jsx';
import { useConfirm } from '../components/ConfirmDialog.jsx';

const emptyCustomer = {
    name: '', phone: '', alternative_phone: '', area_id: '', reference_customer_id: '', address: '',
    opening_due: '', credit_limit: '', customer_type: 'regular', guarantor_name: '', guarantor_phone: '',
    risk_level: 'low', status: 'active', note: '', photo: null,
};
const docTypes = [
    ['manual_memo', 'Manual memo'], ['customer_photo', 'Customer photo'], ['nid_front', 'NID front'],
    ['nid_back', 'NID back'], ['old_due_paper', 'Old due paper'], ['payment_proof', 'Payment proof'], ['other', 'Other'],
];

function formatDate(value) {
    if (!value) return '-';
    return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}
function money(value) { return `৳ ${Number(value || 0).toFixed(2)}`; }
function isImage(doc) { return (doc.mime_type || '').startsWith('image/'); }

export default function Customers() {
    const [customers, setCustomers] = useState([]);
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const [areas, setAreas] = useState([]);
    const [search, setSearch] = useState('');
    const [areaId, setAreaId] = useState('');
    const [form, setForm] = useState(emptyCustomer);
    const [areaName, setAreaName] = useState('');
    const [payment, setPayment] = useState({ customer_id: '', amount: '', method: 'cash', note: '' });
    const [upload, setUpload] = useState({ customer_id: '', type: 'manual_memo', title: '', files: [] });
    const [dueTotal, setDueTotal] = useState(0);
    const [selected, setSelected] = useState(null);
    const [editForm, setEditForm] = useState(emptyCustomer);
    const [profileTab, setProfileTab] = useState('overview');

    async function load() {
        const query = new URLSearchParams({ search, page, per_page: perPage, ...(areaId ? { area_id: areaId } : {}) }).toString();
        const [customerRes, areaRes, dueRes] = await Promise.all([
            api(`/api/customers?${query}`), api('/api/areas'), api(`/api/reports/customer-dues?${areaId ? `area_id=${areaId}` : ''}`),
        ]);
        setCustomers(customerRes.data || []);
        setMeta(customerRes.meta || customerRes || { total: customerRes.total || 0 });
        setAreas(areaRes.data || []);
        setDueTotal(dueRes.meta?.total_due || 0);
    }

    async function openProfile(customer, tab = 'overview') {
        try {
            const res = await api(`/api/customers/${customer.id}`);
            const data = res.data;
            setSelected(data);
            setProfileTab(tab);
            setEditForm({
                name: data.name || '', phone: data.phone || '', alternative_phone: data.alternative_phone || '',
                area_id: data.area_id || '', reference_customer_id: data.reference_customer_id || '', address: data.address || '',
                opening_due: data.opening_due || 0, credit_limit: data.credit_limit || 0, customer_type: data.customer_type || 'regular',
                guarantor_name: data.guarantor_name || '', guarantor_phone: data.guarantor_phone || '', risk_level: data.risk_level || 'low',
                status: data.status || 'active', note: data.note || '', photo: null,
            });
        } catch (e) { toast.error(e.message); }
    }

    useEffect(() => { load().catch((e) => toast.error(e.message)); }, [areaId, page, perPage]);

    function customerFormData(data) {
        const fd = new FormData();
        Object.entries(data).forEach(([key, value]) => {
            if (key === 'photo') { if (value) fd.append('photo', value); return; }
            fd.append(key, value ?? '');
        });
        return fd;
    }

    async function saveCustomer(e) {
        e.preventDefault();
        try {
            await api('/api/customers', { method: 'POST', body: customerFormData(form) });
            toast.success('Customer added');
            setForm(emptyCustomer);
            load();
        } catch (e) { toast.error(e.message); }
    }

    async function updateCustomer(e) {
        e.preventDefault();
        if (!selected) return;
        try {
            const fd = customerFormData(editForm);
            fd.append('_method', 'PUT');
            await api(`/api/customers/${selected.id}`, { method: 'POST', body: fd });
            toast.success('Customer updated');
            await openProfile(selected, 'overview');
            load();
        } catch (e) { toast.error(e.message); }
    }

    async function saveArea(e) {
        e.preventDefault();
        try {
            await api('/api/areas', { method: 'POST', body: JSON.stringify({ name: areaName, status: true }) });
            toast.success('Area added');
            setAreaName('');
            load();
        } catch (e) { toast.error(e.message); }
    }

    async function collectPayment(e) {
        e.preventDefault();
        try {
            await api('/api/payments', { method: 'POST', body: JSON.stringify(payment) });
            toast.success('Payment received');
            setPayment({ customer_id: '', amount: '', method: 'cash', note: '' });
            load();
            if (selected?.id) await openProfile(selected, 'ledger');
        } catch (e) { toast.error(e.message); }
    }

    async function downloadStatement(customer) {
        try { await downloadApiFile(`/api/customers/${customer.id}/statement/pdf`, `customer-statement-${customer.name}.pdf`); }
        catch (e) { toast.error(e.message); }
    }

    async function openReminder(customer) {
        try {
            const res = await api(`/api/customers/${customer.id}/due-reminder`);
            if (!res.data?.whatsapp_url) return toast.error('Customer phone number is missing');
            window.open(res.data.whatsapp_url, '_blank', 'noopener,noreferrer');
        } catch (e) { toast.error(e.message); }
    }

    async function uploadDocument(e, customerId = upload.customer_id) {
        e.preventDefault();
        if (!customerId || !upload.files?.length) return toast.error('Select customer and one or more files');
        const fd = new FormData();
        fd.append('type', upload.type);
        fd.append('title', upload.title);
        Array.from(upload.files).forEach((file) => fd.append('files[]', file));
        try {
            await api(`/api/customers/${customerId}/documents`, { method: 'POST', body: fd });
            toast.success('Document uploaded');
            setUpload({ customer_id: '', type: 'manual_memo', title: '', files: [] });
            load();
            if (selected?.id) await openProfile(selected, 'documents');
        } catch (e) { toast.error(e.message); }
    }

    async function deleteDocument(doc) {
        if (!selected || !(await confirm({ title: 'Delete document?', message: 'Delete this customer document? This cannot be undone.', confirmText: 'Delete document' }))) return;
        try {
            await api(`/api/customers/${selected.id}/documents/${doc.id}`, { method: 'DELETE' });
            toast.success('Document deleted');
            await openProfile(selected, 'documents');
            load();
        } catch (e) { toast.error(e.message); }
    }

    const Field = ({ label, children }) => <label className="space-y-1 text-xs font-black uppercase tracking-wide text-slate-500"><span>{label}</span>{children}</label>;

    return (
        <section className="space-y-6">
            <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-xl">
                <h1 className="text-3xl font-black">Customers, Profile & Due Management</h1>
                <p className="mt-2 text-stone-300">Customer profile, edit/update, area-wise due, reference, ledger, purchase history, payment history and manual memo documents.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-3xl bg-white p-5 shadow-xl dark:bg-slate-900"><p className="text-sm text-slate-500">Total Customers</p><h3 className="text-3xl font-black">{meta.total || customers.length}</h3></div>
                <div className="rounded-3xl bg-white p-5 shadow-xl dark:bg-slate-900"><p className="text-sm text-slate-500">Area Count</p><h3 className="text-3xl font-black">{areas.length}</h3></div>
                <div className="rounded-3xl bg-white p-5 shadow-xl dark:bg-slate-900"><p className="text-sm text-slate-500">Total Due</p><h3 className="text-3xl font-black">{money(dueTotal)}</h3></div>
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                <form onSubmit={saveCustomer} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900 xl:col-span-2">
                    <div className="mb-4 flex items-center gap-2"><UserPlus /><h2 className="text-xl font-black">Add Customer</h2></div>
                    <div className="grid gap-3 md:grid-cols-3">
                        <input className="input" placeholder="Customer name" value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} required />
                        <input className="input" placeholder="Phone" value={form.phone} onChange={(e)=>setForm({...form,phone:e.target.value})} />
                        <input className="input" placeholder="Alternative phone" value={form.alternative_phone} onChange={(e)=>setForm({...form,alternative_phone:e.target.value})} />
                        <div className="flex gap-2"><SearchableSelect value={form.area_id} onChange={(v)=>setForm({...form,area_id:v})} options={areas} placeholder="Select area" searchPlaceholder="Search area" getLabel={(a)=>a.name} /><QuickCreate label="Area" endpoint="/api/areas" payloadBuilder={(f)=>({name:f.name, status:true})} onCreated={load} /></div>
                        <SearchableSelect value={form.reference_customer_id} onChange={(v)=>setForm({...form,reference_customer_id:v})} options={customers} endpoint="/api/customers" placeholder="Reference customer" searchPlaceholder="Search reference customer name/phone" getLabel={(c)=>c.name} getSubLabel={(c)=>`${c.phone || ''} ${c.area?.name || ''}`} />
                        <select className="input" value={form.customer_type} onChange={(e)=>setForm({...form,customer_type:e.target.value})}><option value="regular">Regular</option><option value="dealer">Dealer</option><option value="contractor">Contractor</option><option value="retail">Retail</option></select>
                        <input className="input" type="number" step="any" placeholder="Opening due" value={form.opening_due} onChange={(e)=>setForm({...form,opening_due:e.target.value})} />
                        <input className="input" type="number" step="any" placeholder="Credit limit" value={form.credit_limit} onChange={(e)=>setForm({...form,credit_limit:e.target.value})} />
                        <select className="input" value={form.risk_level} onChange={(e)=>setForm({...form,risk_level:e.target.value})}><option value="low">Low risk</option><option value="medium">Medium risk</option><option value="high">High risk</option></select>
                        <input className="input" placeholder="Guarantor name" value={form.guarantor_name} onChange={(e)=>setForm({...form,guarantor_name:e.target.value})} />
                        <input className="input" placeholder="Guarantor phone" value={form.guarantor_phone} onChange={(e)=>setForm({...form,guarantor_phone:e.target.value})} />
                        <input className="input" type="file" accept="image/*" onChange={(e)=>setForm({...form, photo:e.target.files[0]})} />
                    </div>
                    <textarea className="input mt-3" placeholder="Full address / note" value={form.address} onChange={(e)=>setForm({...form,address:e.target.value})} />
                    <button className="mt-4 rounded-2xl bg-amber-500 px-5 py-3 font-bold text-white"><Plus className="inline h-4" /> Save Customer</button>
                </form>

                <div className="space-y-5">
                    <form onSubmit={saveArea} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                        <div className="mb-4 flex items-center gap-2"><MapPin /><h2 className="text-xl font-black">Add Area</h2></div>
                        <input className="input" placeholder="যেমন: পূর্বপাড়া" value={areaName} onChange={(e)=>setAreaName(e.target.value)} required />
                        <button className="mt-3 rounded-2xl bg-amber-500 px-4 py-3 font-bold text-white">Add Area</button>
                    </form>
                    <form onSubmit={collectPayment} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                        <div className="mb-4 flex items-center gap-2"><WalletCards /><h2 className="text-xl font-black">Due Collection</h2></div>
                        <SearchableSelect className="mb-2" value={payment.customer_id} onChange={(v)=>setPayment({...payment,customer_id:v})} required options={customers} endpoint="/api/customers" placeholder="Select customer" searchPlaceholder="Search customer name/phone/area" getLabel={(c)=>c.name} getSubLabel={(c)=>`${c.phone || ''} ${c.area?.name || ''} Due ${money(c.total_due)}`} />
                        <input className="input mb-2" type="number" step="any" placeholder="Amount" value={payment.amount} onChange={(e)=>setPayment({...payment,amount:e.target.value})} required />
                        <input className="input mb-2" placeholder="Note" value={payment.note} onChange={(e)=>setPayment({...payment,note:e.target.value})} />
                        <button className="rounded-2xl bg-amber-500 px-4 py-3 font-bold text-white">Receive</button>
                    </form>
                </div>
            </div>

            <form onSubmit={uploadDocument} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                <div className="mb-4 flex items-center gap-2"><FileUp /><h2 className="text-xl font-black">Upload Customer Documents / Manual Memo</h2></div>
                <div className="grid gap-3 md:grid-cols-4">
                    <SearchableSelect value={upload.customer_id} onChange={(v)=>setUpload({...upload,customer_id:v})} options={customers} endpoint="/api/customers" placeholder="Customer" searchPlaceholder="Search customer name/phone" getLabel={(c)=>c.name} getSubLabel={(c)=>`${c.phone || ''} ${c.area?.name || ''}`} />
                    <select className="input" value={upload.type} onChange={(e)=>setUpload({...upload,type:e.target.value})}>{docTypes.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
                    <input className="input" placeholder="Title" value={upload.title} onChange={(e)=>setUpload({...upload,title:e.target.value})} />
                    <input className="input" multiple type="file" accept="image/*,.pdf" onChange={(e)=>setUpload({...upload,files:e.target.files})} />
                </div>
                <button className="mt-3 rounded-2xl bg-slate-900 px-4 py-3 font-bold text-white dark:bg-white dark:text-slate-900">Upload</button>
            </form>

            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                <div className="mb-4 flex flex-wrap gap-3">
                    <div className="relative grow"><Search className="absolute left-3 top-3 h-5 text-slate-400" /><input className="input pl-10" placeholder="Search name/phone" value={search} onChange={(e)=>setSearch(e.target.value)} onKeyDown={(e)=>e.key==='Enter'&&load()} /></div>
                    <div className="w-56"><SearchableSelect value={areaId} onChange={setAreaId} options={areas} placeholder="All areas" searchPlaceholder="Search area" getLabel={(a)=>a.name} /></div>
                    <button onClick={load} className="rounded-2xl bg-amber-500 px-5 py-3 font-bold text-white">Search</button>
                </div>
                <div className="table-wrap"><table className="data-table"><thead><tr className="text-left text-slate-500"><th className="p-3">Customer</th><th>Area</th><th>Reference</th><th>Limit</th><th>Due</th><th>Docs</th><th>Last Purchase</th><th>Action</th></tr></thead><tbody>{customers.map(c=><tr key={c.id} className="border-t dark:border-slate-800"><td className="p-3 font-bold"><div className="flex items-center gap-3">{c.photo_url ? <img src={c.photo_url} className="h-11 w-11 rounded-2xl object-cover"/> : <div className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-100 text-amber-700"><Camera className="h-5"/></div>}<div>{c.name}<br/><span className="font-normal text-slate-500">{c.phone}</span></div></div></td><td>{c.area?.name || '-'}</td><td>{c.reference_customer?.name || '-'}</td><td>{money(c.credit_limit)}</td><td className="font-black text-rose-600">{money(c.total_due)}</td><td>{c.documents_count}</td><td>{formatDate(c.last_purchase_at)}</td><td><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>openProfile(c)} className="rounded-xl bg-amber-500 px-3 py-2 text-white"><Eye className="h-4"/></button><button type="button" onClick={()=>downloadStatement(c)} className="rounded-xl bg-slate-900 px-3 py-2 text-white dark:bg-white dark:text-slate-950"><FileDown className="h-4"/></button>{Number(c.total_due)>0 && <button type="button" onClick={()=>openReminder(c)} className="rounded-xl bg-emerald-600 px-3 py-2 text-white"><MessageCircle className="h-4"/></button>}</div></td></tr>)}</tbody></table></div>
                <Pagination meta={meta} page={page} perPage={perPage} label="customers" onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} />
            </div>

            <MasterDataManager title="Manage Areas" onChanged={load} groups={[{ key:'areas', label:'Areas', endpoint:'/api/areas', items: areas }]} />

            {selected && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-3 md:p-6">
                    <div className="mx-auto max-w-7xl rounded-[2rem] bg-stone-50 p-4 shadow-2xl dark:bg-slate-950 md:p-6">
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-5 text-white">
                            <div className="flex items-center gap-4">
                                {selected.photo_url ? <img src={selected.photo_url} className="h-20 w-20 rounded-3xl object-cover ring-4 ring-white/20"/> : <div className="grid h-20 w-20 place-items-center rounded-3xl bg-white/10"><Camera /></div>}
                                <div><p className="text-xs font-black uppercase tracking-[0.25em] text-amber-200">Customer Profile</p><h2 className="text-3xl font-black">{selected.name}</h2><p className="text-stone-300">{selected.phone || 'No phone'} • {selected.area?.name || 'No area'} • Due {money(selected.total_due)}</p></div>
                            </div>
                            <button onClick={()=>setSelected(null)} className="rounded-2xl bg-white/10 p-3 hover:bg-white/20"><X /></button>
                        </div>

                        <div className="mb-5 flex flex-wrap gap-2">
                            {[['overview','Overview'],['edit','Edit Info'],['documents','Documents & Memo'],['ledger','Ledger'],['sales','Purchase History'],['payments','Payment History']].map(([v,l])=><button key={v} onClick={()=>setProfileTab(v)} className={`rounded-2xl px-4 py-2 text-sm font-black ${profileTab===v?'bg-amber-500 text-white':'bg-white text-slate-700 shadow dark:bg-slate-900 dark:text-slate-200'}`}>{l}</button>)}
                        </div>

                        {profileTab === 'overview' && <div className="grid gap-5 lg:grid-cols-3">
                            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><p className="text-sm text-slate-500">Total Purchase</p><h3 className="text-3xl font-black">{money(selected.total_purchase)}</h3></div>
                            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><p className="text-sm text-slate-500">Total Paid</p><h3 className="text-3xl font-black text-emerald-600">{money(selected.total_paid)}</h3></div>
                            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><p className="text-sm text-slate-500">Current Due</p><h3 className="text-3xl font-black text-rose-600">{money(selected.total_due)}</h3></div>
                            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900 lg:col-span-3">
                                <h3 className="mb-4 text-xl font-black">Customer Details</h3>
                                <div className="grid gap-3 md:grid-cols-3">
                                    <p><b>Area:</b> {selected.area?.name || '-'}</p><p><b>Reference:</b> {selected.reference_customer?.name || '-'}</p><p><b>Type:</b> {selected.customer_type}</p>
                                    <p><b>Credit Limit:</b> {money(selected.credit_limit)}</p><p><b>Risk:</b> {selected.risk_level}</p><p><b>Status:</b> {selected.status}</p>
                                    <p><b>Alternative Phone:</b> {selected.alternative_phone || '-'}</p><p><b>Guarantor:</b> {selected.guarantor_name || '-'}</p><p><b>Guarantor Phone:</b> {selected.guarantor_phone || '-'}</p>
                                    <p className="md:col-span-3"><b>Address:</b> {selected.address || '-'}</p>
                                    <p className="md:col-span-3"><b>Note:</b> {selected.note || '-'}</p>
                                </div>
                            </div>
                        </div>}

                        {profileTab === 'edit' && <form onSubmit={updateCustomer} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                            <div className="mb-4 flex items-center gap-2"><Edit3 /><h3 className="text-xl font-black">Edit Customer Information</h3></div>
                            <div className="grid gap-3 md:grid-cols-3">
                                <Field label="Name"><input className="input" value={editForm.name} onChange={(e)=>setEditForm({...editForm,name:e.target.value})} required /></Field>
                                <Field label="Phone"><input className="input" value={editForm.phone || ''} onChange={(e)=>setEditForm({...editForm,phone:e.target.value})} /></Field>
                                <Field label="Alternative Phone"><input className="input" value={editForm.alternative_phone || ''} onChange={(e)=>setEditForm({...editForm,alternative_phone:e.target.value})} /></Field>
                                <Field label="Area"><SearchableSelect value={editForm.area_id || ''} onChange={(v)=>setEditForm({...editForm,area_id:v})} options={areas} placeholder="Select area" searchPlaceholder="Search area" getLabel={(a)=>a.name} /></Field>
                                <Field label="Reference"><SearchableSelect value={editForm.reference_customer_id || ''} onChange={(v)=>setEditForm({...editForm,reference_customer_id:v})} options={customers.filter(c=>c.id!==selected.id)} endpoint="/api/customers" placeholder="Reference customer" searchPlaceholder="Search reference customer name/phone" getLabel={(c)=>c.name} getSubLabel={(c)=>`${c.phone || ''} ${c.area?.name || ''}`} /></Field>
                                <Field label="Customer Type"><select className="input" value={editForm.customer_type} onChange={(e)=>setEditForm({...editForm,customer_type:e.target.value})}><option value="regular">Regular</option><option value="dealer">Dealer</option><option value="contractor">Contractor</option><option value="retail">Retail</option></select></Field>
                                <Field label="Opening Due"><input className="input" type="number" step="any" value={editForm.opening_due} onChange={(e)=>setEditForm({...editForm,opening_due:e.target.value})} /></Field>
                                <Field label="Credit Limit"><input className="input" type="number" step="any" value={editForm.credit_limit} onChange={(e)=>setEditForm({...editForm,credit_limit:e.target.value})} /></Field>
                                <Field label="Risk"><select className="input" value={editForm.risk_level} onChange={(e)=>setEditForm({...editForm,risk_level:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></Field>
                                <Field label="Guarantor Name"><input className="input" value={editForm.guarantor_name || ''} onChange={(e)=>setEditForm({...editForm,guarantor_name:e.target.value})} /></Field>
                                <Field label="Guarantor Phone"><input className="input" value={editForm.guarantor_phone || ''} onChange={(e)=>setEditForm({...editForm,guarantor_phone:e.target.value})} /></Field>
                                <Field label="Photo"><input className="input" type="file" accept="image/*" onChange={(e)=>setEditForm({...editForm,photo:e.target.files[0]})} /></Field>
                            </div>
                            <Field label="Address"><textarea className="input mt-3" value={editForm.address || ''} onChange={(e)=>setEditForm({...editForm,address:e.target.value})} /></Field>
                            <Field label="Note"><textarea className="input mt-3" value={editForm.note || ''} onChange={(e)=>setEditForm({...editForm,note:e.target.value})} /></Field>
                            <button className="mt-4 rounded-2xl bg-amber-500 px-5 py-3 font-black text-white">Update Customer</button>
                        </form>}

                        {profileTab === 'documents' && <div className="grid gap-5 lg:grid-cols-3">
                            <form onSubmit={(e)=>uploadDocument(e, selected.id)} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                                <h3 className="mb-4 text-xl font-black">Upload Multiple Documents</h3>
                                <select className="input mb-3" value={upload.type} onChange={(e)=>setUpload({...upload,type:e.target.value})}>{docTypes.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
                                <input className="input mb-3" placeholder="Title / note" value={upload.title} onChange={(e)=>setUpload({...upload,title:e.target.value})} />
                                <input className="input mb-3" multiple type="file" accept="image/*,.pdf" onChange={(e)=>setUpload({...upload,files:e.target.files})} />
                                <button className="rounded-2xl bg-slate-900 px-4 py-3 font-bold text-white dark:bg-white dark:text-slate-900">Upload</button>
                            </form>
                            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900 lg:col-span-2">
                                <h3 className="mb-4 text-xl font-black">Saved Documents & Manual Memos</h3>
                                <div className="grid gap-4 md:grid-cols-2">
                                    {(selected.documents || []).map(doc=><div key={doc.id} className="rounded-3xl border border-stone-200 bg-stone-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                                        <div className="mb-3 flex items-center justify-between gap-2"><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-700">{docTypes.find(d=>d[0]===doc.type)?.[1] || doc.type}</span><button onClick={()=>deleteDocument(doc)} className="rounded-xl bg-rose-100 p-2 text-rose-600"><Trash2 className="h-4"/></button></div>
                                        {isImage(doc) ? <a href={doc.url} target="_blank" className="block"><img src={doc.url} className="h-48 w-full rounded-2xl object-cover" /></a> : <a href={doc.url} target="_blank" className="flex h-48 items-center justify-center rounded-2xl bg-white text-slate-600 dark:bg-slate-900"><FileText className="mr-2"/> View PDF/File</a>}
                                        <p className="mt-3 font-bold">{doc.title || doc.file_name}</p><p className="text-xs text-slate-500">Uploaded: {formatDate(doc.created_at)}</p>
                                    </div>)}
                                    {(selected.documents || []).length === 0 && <div className="rounded-3xl border border-dashed p-8 text-center text-slate-500 md:col-span-2"><ImageIcon className="mx-auto mb-2"/>No document uploaded yet.</div>}
                                </div>
                            </div>
                        </div>}

                        {profileTab === 'ledger' && <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><h3 className="mb-4 text-xl font-black">Complete Due Ledger</h3><div className="table-wrap"><table className="data-table"><thead><tr><th>Date & Time</th><th>Type</th><th>Invoice</th><th>Debit</th><th>Credit</th><th>Balance</th><th>Note</th></tr></thead><tbody>{(selected.ledgers || []).map(row=><tr key={row.id} className="border-t dark:border-slate-800"><td>{formatDate(row.created_at)}</td><td className="font-bold capitalize">{row.type?.replace('_',' ')}</td><td>{row.sale?.invoice_no || '-'}</td><td className="text-rose-600">{money(row.debit)}</td><td className="text-emerald-600">{money(row.credit)}</td><td className="font-black">{money(row.balance)}</td><td>{row.note || '-'}</td></tr>)}</tbody></table></div></div>}

                        {profileTab === 'sales' && <div className="space-y-4">{(selected.sales || []).map(sale=><div key={sale.id} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><div className="flex flex-wrap justify-between gap-2"><div><h3 className="text-xl font-black">{sale.invoice_no}</h3><p className="text-sm text-slate-500">Purchased: {formatDate(sale.created_at)} • Sale date: {sale.sale_date}</p></div><div className="text-right"><p className="font-black">Total {money(sale.grand_total)}</p><p className="text-rose-600">Due {money(sale.due_amount)}</p></div></div><div className="mt-4 table-wrap"><table className="data-table"><thead><tr><th>Product</th><th>Qty</th><th>Rate</th><th>Discount</th><th>Total</th></tr></thead><tbody>{(sale.items || []).map(item=><tr key={item.id} className="border-t dark:border-slate-800"><td>{item.product_name}<br/><span className="text-xs text-slate-500">{item.sku}</span></td><td>{Number(item.quantity).toFixed(3)} {item.product?.unit?.name || ''}</td><td>{money(item.unit_price)}</td><td>{money(item.discount)}</td><td className="font-black">{money(item.line_total)}</td></tr>)}</tbody></table></div></div>)}{(selected.sales || []).length===0 && <div className="rounded-[2rem] bg-white p-8 text-center text-slate-500 shadow-xl dark:bg-slate-900">No purchase history yet.</div>}</div>}

                        {profileTab === 'payments' && <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900"><h3 className="mb-4 text-xl font-black">Payment History</h3><div className="table-wrap"><table className="data-table"><thead><tr><th>Date & Time</th><th>Payment Date</th><th>Amount</th><th>Method</th><th>Reference</th><th>Note</th></tr></thead><tbody>{(selected.payments || []).map(p=><tr key={p.id} className="border-t dark:border-slate-800"><td>{formatDate(p.created_at)}</td><td>{p.payment_date}</td><td className="font-black text-emerald-600">{money(p.amount)}</td><td>{p.method}</td><td>{p.reference_no || '-'}</td><td>{p.note || '-'}</td></tr>)}</tbody></table></div></div>}
                    </div>
                </div>
            )}
        </section>
    );
}
