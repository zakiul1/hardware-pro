import { useEffect, useState } from 'react';
import { Save, Settings as SettingsIcon, Store } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api.js';

const fields = [
    ['shop_name', 'Shop Name'],
    ['shop_phone', 'Shop Phone'],
    ['shop_address', 'Shop Address'],
    ['currency_symbol', 'Currency Symbol'],
    ['default_payment_method', 'Default Payment Method'],
    ['invoice_footer', 'Invoice Footer'],
    ['invoice_terms', 'Invoice Terms'],
    ['invoice_template', 'Default Invoice Template'],
    ['whatsapp_country_code', 'WhatsApp Country Code'],
    ['low_stock_days_note', 'Stock Alert Note'],
];

export default function Settings() {
    const [form, setForm] = useState({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api('/api/settings').then((res) => setForm(res.data)).catch((e) => toast.error(e.message));
    }, []);

    async function save(e) {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await api('/api/settings', { method: 'PUT', body: JSON.stringify(form) });
            setForm(res.data);
            toast.success('Settings saved successfully');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="space-y-6">
            <div className="rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-2xl">
                <p className="text-sm font-bold uppercase tracking-widest text-amber-200">Business Control</p>
                <h1 className="mt-2 text-3xl font-black">Shop Settings</h1>
                <p className="mt-2 text-stone-200">Control invoice footer, shop identity, currency and long-term operational notes.</p>
            </div>

            <form onSubmit={save} className="rounded-[1.7rem] border border-stone-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-5 flex items-center gap-3"><div className="rounded-2xl bg-amber-100 p-3 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"><Store /></div><div><h2 className="text-xl font-black">Business Information</h2><p className="text-sm text-stone-500 dark:text-slate-400">These values will be used for invoices, reports and print-ready screens.</p></div></div>
                <div className="grid gap-4 md:grid-cols-2">
                    {fields.map(([key, label]) => key === 'invoice_template' ? (
                        <label key={key} className="grid gap-1"><span className="text-sm font-bold text-stone-600 dark:text-slate-300">{label}</span><select className="input" value={form[key] || 'a4'} onChange={(e) => setForm({ ...form, [key]: e.target.value })}><option value="a4">A4 full invoice</option><option value="pos">POS thermal memo</option></select></label>
                    ) : key.includes('footer') || key.includes('terms') || key.includes('note') || key.includes('address') ? (
                        <label key={key} className="grid gap-1 md:col-span-2"><span className="text-sm font-bold text-stone-600 dark:text-slate-300">{label}</span><textarea className="input min-h-24" value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
                    ) : (
                        <label key={key} className="grid gap-1"><span className="text-sm font-bold text-stone-600 dark:text-slate-300">{label}</span><input className="input" value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
                    ))}
                </div>
                <button disabled={saving} className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 font-black text-white shadow-lg disabled:opacity-60"><Save className="h-5 w-5" /> {saving ? 'Saving...' : 'Save Settings'}</button>
            </form>

            <div className="rounded-[1.7rem] border border-amber-300/40 bg-amber-50 p-5 text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100">
                <h3 className="flex items-center gap-2 font-black"><SettingsIcon className="h-5 w-5" /> Future Ready</h3>
                <p className="mt-2 text-sm">This settings module is prepared so invoice design, backup policy, SMS gateway and WhatsApp integration can be added without changing the core database structure.</p>
            </div>
        </section>
    );
}
