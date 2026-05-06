import { useEffect, useState } from 'react';
import { Banknote, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';
import Pagination from '../components/Pagination.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import MasterDataManager from '../components/MasterDataManager.jsx';
import { useConfirm } from '../components/ConfirmDialog.jsx';

const emptyExpense = { expense_category_id:'', title:'', amount:'', payment_method:'cash', note:'' };

export default function Expenses() {
    const [categories, setCategories] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const [categoryName, setCategoryName] = useState('');
    const [form, setForm] = useState(emptyExpense);
    const [editing, setEditing] = useState(null);
    const confirm = useConfirm();

    async function load() {
        const [c,e] = await Promise.all([api('/api/expense-categories'), api(`/api/expenses?page=${page}&per_page=${perPage}`)]);
        setCategories(c.data || []); setExpenses(e.data || []); setMeta(e.meta || e || { total: e.total || 0 });
    }
    useEffect(()=>{ load().catch(e=>toast.error(e.message)); }, [page, perPage]);

    async function saveCategory(e) {
        e.preventDefault();
        try { await api('/api/expense-categories', { method:'POST', body:JSON.stringify({ name:categoryName }) }); toast.success('Expense category added'); setCategoryName(''); load(); }
        catch (e) { toast.error(e.message); }
    }

    async function saveExpense(e) {
        e.preventDefault();
        try { await api(editing ? `/api/expenses/${editing.id}` : '/api/expenses', { method: editing ? 'PUT' : 'POST', body:JSON.stringify(form) }); toast.success(editing ? 'Expense updated' : 'Expense saved'); setForm(emptyExpense); setEditing(null); load(); }
        catch (e) { toast.error(e.message); }
    }

    function editExpense(expense) {
        setEditing(expense);
        setForm({ expense_category_id: expense.expense_category_id || '', title: expense.title || '', amount: expense.amount || '', payment_method: expense.payment_method || 'cash', note: expense.note || '', reference_no: expense.reference_no || '' });
    }

    async function deleteExpense(expense) {
        if (!(await confirm({ title: 'Delete expense?', message: `Delete expense ${expense.title}? This cannot be undone.`, confirmText: 'Delete expense' }))) return;
        try { await api(`/api/expenses/${expense.id}`, { method:'DELETE' }); toast.success('Expense deleted'); load(); }
        catch(e){ toast.error(e.message); }
    }

    return <section className="space-y-6">
        <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-xl">
            <h1 className="text-3xl font-black">Expense Management</h1>
            <p className="mt-2 text-stone-200">Rent, salary, transport, loading, repair, utility bills, and daily shop costs with edit/delete control.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
            <form onSubmit={saveExpense} className={`rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900 lg:col-span-2 ${editing ? "mobile-edit-sheet" : ""}`}>
                <div className="mb-4 flex items-center gap-2"><Banknote/><h2 className="text-xl font-black">{editing ? 'Edit Expense' : 'Add Expense'}</h2></div>
                <div className="grid gap-3 md:grid-cols-2">
                    <SearchableSelect value={form.expense_category_id} onChange={(v)=>setForm({...form,expense_category_id:v})} options={categories} placeholder="Select category" searchPlaceholder="Search expense category" getLabel={(c)=>c.name} />
                    <input className="input" placeholder="Title / purpose" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required/>
                    <input className="input" type="number" step="any" min="0.01" inputMode="decimal" placeholder="Amount" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} required/>
                    <select className="input" value={form.payment_method} onChange={e=>setForm({...form,payment_method:e.target.value})}><option value="cash">Cash</option><option value="bkash">bKash</option><option value="bank">Bank</option></select>
                </div>
                <textarea className="input mt-3" placeholder="Note" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/>
                <button className="mt-4 rounded-2xl bg-amber-600 px-5 py-3 font-bold text-white shadow-lg">{editing ? 'Update Expense' : 'Save Expense'}</button>
                {editing && <button type="button" onClick={()=>{setEditing(null);setForm(emptyExpense);}} className="ml-2 mt-4 rounded-2xl bg-slate-200 px-5 py-3 font-bold dark:bg-slate-800">Cancel</button>}
            </form>

            <form onSubmit={saveCategory} className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
                <div className="mb-4 flex items-center gap-2"><Plus/><h2 className="text-xl font-black">New Category</h2></div>
                <input className="input" placeholder="Example: Staff Salary" value={categoryName} onChange={e=>setCategoryName(e.target.value)} required/>
                <button className="mt-4 rounded-2xl bg-slate-900 px-5 py-3 font-bold text-white">Add Category</button>
                <div className="mt-4 flex flex-wrap gap-2">{categories.map(c=><span key={c.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold dark:bg-slate-800">{c.name}</span>)}</div>
            </form>
        </div>

        <MasterDataManager title="Manage Expense Categories" groups={[{ key:'expense_categories', label:'Expense Categories', endpoint:'/api/expense-categories', items: categories }]} onChanged={load} />

        <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900">
            <h2 className="mb-4 text-xl font-black">Recent Expenses</h2>
            <div className="table-wrap"><table className="data-table"><thead><tr className="text-left text-slate-500"><th className="p-3">Date</th><th>Category</th><th>Title</th><th>Method</th><th>Amount</th><th>Action</th></tr></thead><tbody>{expenses.map(e=><tr key={e.id} className="border-t dark:border-slate-800"><td className="p-3">{e.expense_date}</td><td>{e.category?.name || '-'}</td><td className="font-semibold">{e.title}</td><td>{e.payment_method}</td><td className="font-black text-rose-600">৳{Number(e.amount).toFixed(2)}</td><td><div className="flex gap-2"><button onClick={()=>editExpense(e)} className="rounded-xl bg-amber-100 p-2 text-amber-700"><Pencil className="h-4"/></button><button onClick={()=>deleteExpense(e)} className="rounded-xl bg-rose-100 p-2 text-rose-700"><Trash2 className="h-4"/></button></div></td></tr>)}</tbody></table></div>
            <Pagination meta={meta} page={page} perPage={perPage} label="expenses" onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} />
        </div>
    </section>;
}
