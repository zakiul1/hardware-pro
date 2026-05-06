import { Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../services/api.js';

export default function QuickCreate({ type, label, fields = ['name'], endpoint, payloadBuilder, onCreated }) {
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return undefined;
        const handleKey = (event) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('keydown', handleKey);
        document.body.classList.add('quick-create-open');
        return () => {
            document.removeEventListener('keydown', handleKey);
            document.body.classList.remove('quick-create-open');
        };
    }, [open]);

    async function save() {
        if (saving) return;
        if (!form.name?.trim()) return toast.error(`${label} name is required`);
        setSaving(true);
        try {
            const payload = payloadBuilder ? payloadBuilder(form) : { ...form, is_active: true };
            const created = await api(endpoint, { method: 'POST', body: JSON.stringify(payload) });
            toast.success(`${label} added successfully`);
            setForm({});
            setOpen(false);
            onCreated?.(created?.data || created);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setSaving(false);
        }
    }

    function handleKeyDown(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            save();
        }
    }

    return (
        <div className="quick-create-root relative shrink-0" onClick={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => setOpen(!open)} className="grid h-12 w-12 place-items-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-amber-100 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300" title={`Add ${label}`}>
                {open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </button>
            {open && (
                <div className="quick-create-layer" onMouseDown={() => setOpen(false)}>
                    <div className="quick-create-panel" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={`Quick add ${label}`}>
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <p className="text-sm font-black text-slate-900 dark:text-white">Quick add {label}</p>
                            <button type="button" onClick={() => setOpen(false)} className="rounded-xl bg-slate-100 p-2 text-slate-500 dark:bg-slate-800 dark:text-slate-300"><X className="h-4 w-4" /></button>
                        </div>
                        <div className="space-y-2">
                            {fields.map((field) => (
                                <input key={field} className="input" placeholder={field.replaceAll('_', ' ')} value={form[field] || ''} onChange={(e) => setForm({ ...form, [field]: e.target.value })} onKeyDown={handleKeyDown} required={field === 'name'} autoFocus={field === fields[0]} />
                            ))}
                        </div>
                        <button type="button" disabled={saving} onClick={save} className="btn-primary mt-3 w-full disabled:cursor-not-allowed disabled:opacity-60">{saving ? 'Saving...' : `Save ${label}`}</button>
                    </div>
                </div>
            )}
        </div>
    );
}
