import { useEffect, useState } from 'react';
import { DatabaseBackup, Download, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { api, downloadApiFile } from '../services/api.js';
import { useConfirm } from '../components/ConfirmDialog.jsx';

export default function Backups() {
    const [backups, setBackups] = useState([]);
    const [loading, setLoading] = useState(false);
    const [restoreFile, setRestoreFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const confirm = useConfirm();
    async function load() { const res = await api('/api/backups'); setBackups(res.data || []); }
    useEffect(() => { load().catch(e => toast.error(e.message)); }, []);
    async function createBackup() {
        setLoading(true);
        try { await api('/api/backups', { method: 'POST', body: JSON.stringify({}) }); toast.success('Backup created'); load(); }
        catch(e){ toast.error(e.message); } finally { setLoading(false); }
    }
    async function downloadBackup(backup) {
        try { await downloadApiFile(`/api/backups/${backup.id}/download`, backup.file_name || 'database-backup.sql'); }
        catch (e) { toast.error(e.message); }
    }
    async function deleteBackup(backup) {
        if (!(await confirm({ title: 'Delete backup?', message: `Delete backup ${backup.file_name}? This cannot be undone.`, confirmText: 'Delete backup' }))) return;
        try { await api(`/api/backups/${backup.id}`, { method:'DELETE' }); toast.success('Backup deleted'); load(); }
        catch (e) { toast.error(e.message); }
    }
    async function uploadRestore(e) {
        e.preventDefault();
        if (!restoreFile) return toast.error('Select a SQL backup file first');
        setUploading(true);
        const fd = new FormData();
        fd.append('backup_file', restoreFile);
        try {
            const res = await api('/api/backups/restore', { method: 'POST', body: fd });
            toast.success(res.message || 'Restore file uploaded');
            setRestoreFile(null);
        } catch (e) { toast.error(e.message); } finally { setUploading(false); }
    }
    return <section className="space-y-6">
        <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-xl"><h1 className="text-3xl font-black">Database Backup & Safe Restore</h1><p className="mt-2 text-stone-200">Create backups, download SQL files and stage restore files for owner verification.</p></div>
        <div className="grid gap-6 xl:grid-cols-3">
            <div className="rounded-[2rem] bg-white p-5 shadow-xl dark:bg-slate-900 xl:col-span-2">
                <button onClick={createBackup} disabled={loading} className="rounded-2xl bg-amber-600 px-5 py-3 font-bold text-white"><DatabaseBackup className="inline h-4"/> {loading?'Creating...':'Create Backup'}</button>
                <div className="table-wrap mt-5"><table className="data-table"><thead><tr className="text-left text-slate-500"><th className="p-3">File</th><th>Size</th><th>Date</th><th>Action</th></tr></thead><tbody>{backups.map(b=><tr key={b.id} className="border-t dark:border-slate-800"><td className="p-3 font-bold">{b.file_name}</td><td>{(Number(b.file_size)/1024).toFixed(2)} KB</td><td>{new Date(b.created_at).toLocaleString()}</td><td><div className="flex gap-2"><button type="button" onClick={() => downloadBackup(b)} className="inline-flex rounded-xl bg-slate-900 px-3 py-2 text-white transition hover:bg-amber-600 dark:bg-white dark:text-slate-950"><Download className="h-4"/></button><button type="button" onClick={() => deleteBackup(b)} className="inline-flex rounded-xl bg-rose-100 px-3 py-2 text-rose-700"><Trash2 className="h-4"/></button></div></td></tr>)}</tbody></table></div>
            </div>
            <form onSubmit={uploadRestore} className="rounded-[2rem] border border-amber-300/50 bg-amber-50 p-5 shadow-xl dark:border-amber-400/20 dark:bg-amber-400/10">
                <div className="mb-3 flex items-center gap-2"><UploadCloud className="h-5 text-amber-700 dark:text-amber-300"/><h2 className="text-xl font-black">Restore File Upload</h2></div>
                <p className="mb-4 text-sm text-stone-600 dark:text-amber-100">For data safety this does not overwrite your live database automatically. It stores the SQL file so the owner/developer can verify and restore safely.</p>
                <input className="input" type="file" accept=".sql,.txt" onChange={(e)=>setRestoreFile(e.target.files?.[0] || null)} />
                <button disabled={uploading} className="mt-3 rounded-2xl bg-slate-950 px-5 py-3 font-bold text-white disabled:opacity-60 dark:bg-white dark:text-slate-950">{uploading ? 'Uploading...' : 'Upload Restore File'}</button>
            </form>
        </div>
    </section>;
}
