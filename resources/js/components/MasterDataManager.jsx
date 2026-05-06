import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';
import { useConfirm } from './ConfirmDialog.jsx';

export default function MasterDataManager({ title = 'Manage Master Data', groups = [], onChanged }) {
    const [active, setActive] = useState(groups[0]?.key || '');
    const [editing, setEditing] = useState(null);
    const confirm = useConfirm();
    const group = groups.find(g => g.key === active) || groups[0];
    if (!group) return null;

    async function save(e) {
        e.preventDefault();
        try {
            await api(`${group.endpoint}/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) });
            toast.success(`${group.label} updated`); setEditing(null); onChanged?.();
        } catch (e) { toast.error(e.message); }
    }
    async function destroy(item) {
        if (!(await confirm({ title: `Delete ${group.label}?`, message: `Delete ${item.name}? This cannot be undone.`, confirmText: 'Delete' }))) return;
        try { await api(`${group.endpoint}/${item.id}`, { method:'DELETE' }); toast.success(`${group.label} deleted`); onChanged?.(); }
        catch (e) { toast.error(e.message); }
    }

    return <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-xl font-black">{title}</h2>
        <div className="mb-4 flex flex-wrap gap-2">{groups.map(g=><button key={g.key} type="button" onClick={()=>{setActive(g.key);setEditing(null);}} className={`rounded-2xl px-4 py-2 text-sm font-black ${active===g.key?'bg-amber-500 text-white':'bg-slate-100 dark:bg-slate-800'}`}>{g.label}</button>)}</div>
        {editing && <form onSubmit={save} className="mobile-edit-sheet mb-4 grid gap-2 rounded-2xl bg-amber-50 p-3 dark:bg-amber-400/10 md:grid-cols-4">
            <input className="input" placeholder="Name" value={editing.name || ''} onChange={e=>setEditing({...editing,name:e.target.value})} required />
            {group.key === 'units' && <input className="input" placeholder="Short name" value={editing.short_name || ''} onChange={e=>setEditing({...editing,short_name:e.target.value})} />}
            {group.key === 'brands' && <input className="input" placeholder="Country" value={editing.country || ''} onChange={e=>setEditing({...editing,country:e.target.value})} />}
            {group.key === 'suppliers' && <input className="input" placeholder="Phone" value={editing.phone || ''} onChange={e=>setEditing({...editing,phone:e.target.value})} />}
            <div className="flex gap-2"><button className="rounded-xl bg-amber-600 px-4 py-2 font-bold text-white">Update</button><button type="button" onClick={()=>setEditing(null)} className="rounded-xl bg-slate-200 px-4 py-2 font-bold dark:bg-slate-700">Cancel</button></div>
        </form>}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{(group.items || []).map(item=><div key={item.id} className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800"><div><b>{item.name}</b><p className="text-xs text-slate-500">{item.short_name || item.phone || item.country || item.email || ''}</p></div><div className="flex gap-2"><button type="button" onClick={()=>setEditing(item)} className="rounded-xl bg-amber-100 p-2 text-amber-700"><Pencil className="h-4"/></button><button type="button" onClick={()=>destroy(item)} className="rounded-xl bg-rose-100 p-2 text-rose-700"><Trash2 className="h-4"/></button></div></div>)}</div>
    </div>;
}
