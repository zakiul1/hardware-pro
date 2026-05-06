import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
    const [dialog, setDialog] = useState(null);

    const confirm = useCallback((options = {}) => new Promise((resolve) => {
        setDialog({
            title: options.title || 'Are you sure?',
            message: options.message || 'This action cannot be undone.',
            confirmText: options.confirmText || 'Delete',
            cancelText: options.cancelText || 'Cancel',
            danger: options.danger !== false,
            resolve,
        });
    }), []);

    const close = useCallback((answer) => {
        setDialog((current) => {
            current?.resolve(Boolean(answer));
            return null;
        });
    }, []);

    useEffect(() => {
        if (!dialog) return undefined;
        const onKey = (event) => { if (event.key === 'Escape') close(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [dialog, close]);

    const value = useMemo(() => ({ confirm }), [confirm]);

    return <ConfirmContext.Provider value={value}>
        {children}
        {dialog && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/70 p-3 backdrop-blur-sm" onMouseDown={() => close(false)}>
            <div className="w-full max-w-md overflow-hidden rounded-[1.75rem] border border-white/10 bg-white shadow-2xl shadow-slate-950/30 dark:bg-slate-950" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
                <div className="bg-gradient-to-r from-stone-950 via-stone-900 to-amber-900 p-5 text-white">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-amber-200"><AlertTriangle className="h-5 w-5" /></span>
                            <div><p className="text-xs font-black uppercase tracking-widest text-amber-200">Confirmation</p><h2 className="text-xl font-black">{dialog.title}</h2></div>
                        </div>
                        <button type="button" onClick={() => close(false)} className="rounded-xl bg-white/10 p-2 transition hover:bg-white/20"><X className="h-4 w-4" /></button>
                    </div>
                </div>
                <div className="p-5">
                    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{dialog.message}</p>
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                        <button type="button" onClick={() => close(false)} className="rounded-2xl bg-slate-100 px-4 py-3 font-black text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">{dialog.cancelText}</button>
                        <button type="button" onClick={() => close(true)} className={`rounded-2xl px-4 py-3 font-black text-white shadow-lg transition hover:scale-[1.01] ${dialog.danger ? 'bg-gradient-to-r from-rose-600 to-orange-500 shadow-rose-950/20' : 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-950/20'}`}>{dialog.confirmText}</button>
                    </div>
                </div>
            </div>
        </div>}
    </ConfirmContext.Provider>;
}

export function useConfirm() {
    const context = useContext(ConfirmContext);
    if (!context) throw new Error('useConfirm must be used inside ConfirmProvider');
    return context.confirm;
}
