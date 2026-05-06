import { useEffect, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';
import Pagination from '../components/Pagination.jsx';

export default function ActivityLogs() {
    const [logs, setLogs] = useState([]);
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(30);
    const [filter, setFilter] = useState({ search:'', module:'', action:'', from:'', to:'' });

    async function load() {
        const params = new URLSearchParams({ ...Object.fromEntries(Object.entries(filter).filter(([,v])=>v)), page, per_page: perPage }).toString();
        const res = await api(`/api/activity-logs?${params}`);
        setLogs(res.data || []);
        setMeta(res.meta || res || { total: res.total || 0 });
    }
    useEffect(()=>{ load().catch(e=>toast.error(e.message)); }, [page, perPage]);

    return <section className="space-y-6">
        <div className="premium-header"><p className="text-sm font-black uppercase tracking-widest text-amber-300">Audit Trail</p><h1 className="mt-2 text-3xl font-black">Activity Logs</h1><p className="mt-2 text-stone-300">Track who created invoices, edited staff, collected due, changed stock or downloaded backups.</p></div>
        <div className="card">
            <div className="mb-4 flex items-center gap-2"><ClipboardList/><h2 className="panel-title">Filter Logs</h2></div>
            <div className="form-grid"><input className="input" placeholder="Search description" value={filter.search} onChange={e=>setFilter({...filter,search:e.target.value})}/><input className="input" placeholder="Module e.g. staff" value={filter.module} onChange={e=>setFilter({...filter,module:e.target.value})}/><input className="input" placeholder="Action e.g. create" value={filter.action} onChange={e=>setFilter({...filter,action:e.target.value})}/><input className="input" type="date" value={filter.from} onChange={e=>setFilter({...filter,from:e.target.value})}/><input className="input" type="date" value={filter.to} onChange={e=>setFilter({...filter,to:e.target.value})}/><button className="btn-primary" onClick={() => (page !== 1 ? setPage(1) : load())}><Search className="inline h-4"/> Search</button></div>
        </div>
        <div className="card"><div className="table-wrap"><table className="data-table"><thead><tr><th className="data-th">Time</th><th className="data-th">User</th><th className="data-th">Module</th><th className="data-th">Action</th><th className="data-th">Description</th><th className="data-th">IP</th></tr></thead><tbody>{logs.map(log=><tr key={log.id}><td className="data-td whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td><td className="data-td">{log.user?.name || '-'}</td><td className="data-td"><b>{log.module}</b></td><td className="data-td">{log.action}</td><td className="data-td">{log.description}</td><td className="data-td">{log.ip_address || '-'}</td></tr>)}</tbody></table></div><Pagination meta={meta} page={page} perPage={perPage} label="logs" onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} /></div>
    </section>;
}
