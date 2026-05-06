import { useEffect, useMemo, useState } from 'react';
import { Edit3, Search, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';
import Pagination from '../components/Pagination.jsx';
import { useConfirm } from '../components/ConfirmDialog.jsx';

const blank = { name: '', email: '', phone: '', password: '', role: 'Staff', status: 'active', permissions: [] };

export default function Staff() {
    const [staff, setStaff] = useState([]);
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const [permissions, setPermissions] = useState([]);
    const [roles, setRoles] = useState([]);
    const [search, setSearch] = useState('');
    const [form, setForm] = useState(blank);
    const [editing, setEditing] = useState(null);
    const confirm = useConfirm();

    const groups = useMemo(() => permissions.reduce((acc, p) => {
        const group = p.name.split('.')[0];
        acc[group] = acc[group] || [];
        acc[group].push(p.name);
        return acc;
    }, {}), [permissions]);

    async function load() {
        const [users, perm] = await Promise.all([
            api(`/api/staff?search=${encodeURIComponent(search)}&page=${page}&per_page=${perPage}`),
            api('/api/staff/permissions'),
        ]);
        setStaff(users.data || []);
        setMeta(users.meta || users || { total: users.total || 0 });
        setPermissions(perm.permissions || []);
        setRoles(perm.roles || []);
    }

    useEffect(() => { load().catch(e => toast.error(e.message)); }, [page, perPage]);

    function edit(row) {
        setEditing(row.id);
        setForm({
            name: row.name || '', email: row.email || '', phone: row.phone || '', password: '',
            role: row.roles?.[0]?.name || 'Staff', status: row.status || 'active',
            permissions: (row.permissions || []).map(p => p.name),
        });
    }

    function togglePermission(name) {
        setForm((old) => old.permissions.includes(name)
            ? { ...old, permissions: old.permissions.filter(p => p !== name) }
            : { ...old, permissions: [...old.permissions, name] });
    }

    async function save(e) {
        e.preventDefault();
        try {
            const method = editing ? 'PUT' : 'POST';
            const url = editing ? `/api/staff/${editing}` : '/api/staff';
            const payload = { ...form };
            if (editing && !payload.password) delete payload.password;
            await api(url, { method, body: JSON.stringify(payload) });
            toast.success(editing ? 'Staff updated' : 'Staff created');
            setEditing(null); setForm(blank); load();
        } catch (e) { toast.error(e.message); }
    }

    async function remove(row) {
        if (!(await confirm({ title: 'Delete staff member?', message: `Delete ${row.name}? This cannot be undone.`, confirmText: 'Delete staff' }))) return;
        try { await api(`/api/staff/${row.id}`, { method: 'DELETE' }); toast.success('Staff deleted'); load(); }
        catch (e) { toast.error(e.message); }
    }

    return <section className="space-y-6">
        <div className="premium-header">
            <p className="text-sm font-black uppercase tracking-widest text-amber-300">Security & Access Control</p>
            <h1 className="mt-2 text-3xl font-black">Staff & Permission Management</h1>
            <p className="mt-2 max-w-3xl text-stone-300">Create staff accounts, assign Owner/Staff roles and control access like sales, due collection, profit view, backup and reports.</p>
        </div>

        <form onSubmit={save} className={`card ${editing ? "mobile-edit-sheet" : ""}`}>
            <div className="mb-4 flex items-center gap-2"><UserCog /><h2 className="panel-title">{editing ? 'Edit Staff' : 'Create Staff'}</h2></div>
            <div className="form-grid">
                <input className="input" placeholder="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
                <input className="input" type="email" placeholder="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required />
                <input className="input" placeholder="Phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} />
                <input className="input" type="password" placeholder={editing ? 'New password optional' : 'Password'} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required={!editing} />
                <select className="input" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>{roles.map(r=><option key={r.id}>{r.name}</option>)}</select>
                <select className="input" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="active">Active</option><option value="inactive">Inactive</option></select>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {Object.entries(groups).map(([group, names]) => <div key={group} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="mb-3 font-black capitalize">{group}</p>
                    <div className="space-y-2">{names.map(name => <label key={name} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.permissions.includes(name)} onChange={()=>togglePermission(name)} /> {name}</label>)}</div>
                </div>)}
            </div>
            <div className="mt-5 flex flex-wrap gap-3"><button className="btn-primary">{editing ? 'Update Staff' : 'Save Staff'}</button>{editing && <button type="button" className="btn-soft" onClick={()=>{setEditing(null);setForm(blank);}}>Cancel</button>}</div>
        </form>

        <div className="card">
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><h2 className="panel-title">Staff List ({meta.total || staff.length})</h2><div className="flex gap-2"><input className="input md:w-80" placeholder="Search staff" value={search} onChange={e=>setSearch(e.target.value)} /><button onClick={() => (page !== 1 ? setPage(1) : load())} className="btn-dark"><Search className="inline h-4"/> Search</button></div></div>
            <div className="table-wrap"><table className="data-table"><thead><tr><th className="data-th">Staff</th><th className="data-th">Role</th><th className="data-th">Permissions</th><th className="data-th">Status</th><th className="data-th">Action</th></tr></thead><tbody>{staff.map(row=><tr key={row.id}><td className="data-td"><b>{row.name}</b><p className="text-xs text-slate-500">{row.email} {row.phone ? ` • ${row.phone}` : ''}</p></td><td className="data-td">{row.roles?.map(r=>r.name).join(', ')}</td><td className="data-td"><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">{row.permissions?.length || 0} custom</span></td><td className="data-td"><span className={`rounded-full px-3 py-1 text-xs font-black ${row.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{row.status}</span></td><td className="data-td"><button className="btn-soft mr-2" onClick={()=>edit(row)}><Edit3 className="h-4"/></button><button className="rounded-2xl bg-rose-100 p-3 text-rose-600" onClick={()=>remove(row)}><Trash2 className="h-4"/></button></td></tr>)}</tbody></table></div>
            <Pagination meta={meta} page={page} perPage={perPage} label="staff" onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} />
        </div>
    </section>;
}
