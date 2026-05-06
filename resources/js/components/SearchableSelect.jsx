import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ChevronDown, X, Loader2 } from 'lucide-react';
import { api } from '../services/api.js';

export default function SearchableSelect({
    value,
    onChange,
    options = [],
    placeholder = 'Select',
    searchPlaceholder = 'Type to search...',
    getLabel = (item) => item?.name || '',
    getSubLabel = () => '',
    required = false,
    disabled = false,
    className = '',
    endpoint = '',
    searchParam = 'search',
    perPage = 25,
    initialOptions = [],
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [menuStyle, setMenuStyle] = useState({});
    const [remoteOptions, setRemoteOptions] = useState([]);
    const [remoteLoading, setRemoteLoading] = useState(false);
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const allOptions = endpoint ? mergeOptions(initialOptions, options, remoteOptions) : options;
    const selected = allOptions.find((item) => String(item.id) === String(value));

    const filtered = useMemo(() => {
        const q = query.trim().toLocaleLowerCase('bn-BD');
        if (endpoint) return (q ? mergeOptions(remoteOptions, selected ? [selected] : []) : allOptions).slice(0, 100);
        if (!q) return allOptions.slice(0, 100);
        return allOptions
            .filter((item) => `${getLabel(item)} ${getSubLabel(item)}`.toLocaleLowerCase('bn-BD').includes(q))
            .slice(0, 100);
    }, [query, allOptions, endpoint, remoteOptions, selected, getLabel, getSubLabel]);

    useEffect(() => {
        if (!endpoint || !open) return;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setRemoteLoading(true);
            try {
                const params = new URLSearchParams({ per_page: String(perPage) });
                if (query.trim()) params.set(searchParam, query.trim());
                const separator = endpoint.includes('?') ? '&' : '?';
                const response = await api(`${endpoint}${separator}${params.toString()}`, { signal: controller.signal });
                if (!controller.signal.aborted) setRemoteOptions(Array.isArray(response?.data) ? response.data : (Array.isArray(response) ? response : []));
            } catch (error) {
                if (!controller.signal.aborted) setRemoteOptions([]);
            } finally {
                if (!controller.signal.aborted) setRemoteLoading(false);
            }
        }, 220);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [endpoint, open, query, searchParam, perPage]);

    function updateMenuPosition() {
        const rect = buttonRef.current?.getBoundingClientRect();
        if (!rect) return;
        const isPhone = window.innerWidth <= 640;
        const desiredWidth = Math.max(rect.width, isPhone ? 0 : 320);
        const width = isPhone ? Math.max(280, window.innerWidth - 24) : Math.min(desiredWidth, window.innerWidth - 24);
        const left = Math.min(Math.max(12, rect.left), window.innerWidth - width - 12);
        const belowSpace = window.innerHeight - rect.bottom - 12;
        const aboveSpace = rect.top - 12;
        const openUp = belowSpace < 260 && aboveSpace > belowSpace;
        setMenuStyle({
            position: 'fixed',
            left: isPhone ? '12px' : `${left}px`,
            top: isPhone ? '50%' : (openUp ? 'auto' : `${rect.bottom + 8}px`),
            bottom: isPhone ? 'auto' : (openUp ? `${window.innerHeight - rect.top + 8}px` : 'auto'),
            transform: isPhone ? 'translateY(-50%)' : 'none',
            width: `${width}px`,
            maxHeight: isPhone ? 'min(75dvh, 520px)' : `${Math.max(220, Math.min(openUp ? aboveSpace : belowSpace, 420))}px`,
        });
    }

    useEffect(() => {
        if (!open) return;
        updateMenuPosition();
        const handleWindow = () => updateMenuPosition();
        const handleClick = (event) => {
            if (!rootRef.current?.contains(event.target) && !event.target.closest('[data-searchable-select-menu="true"]')) {
                setOpen(false);
            }
        };
        window.addEventListener('resize', handleWindow);
        window.addEventListener('scroll', handleWindow, true);
        document.addEventListener('mousedown', handleClick);
        return () => {
            window.removeEventListener('resize', handleWindow);
            window.removeEventListener('scroll', handleWindow, true);
            document.removeEventListener('mousedown', handleClick);
        };
    }, [open]);

    return <div ref={rootRef} className={`relative min-w-0 ${className}`}>
        <button
            ref={buttonRef}
            type="button"
            disabled={disabled}
            onClick={() => { setOpen(!open); setTimeout(updateMenuPosition, 0); }}
            className="input flex w-full min-w-0 items-center justify-between gap-2 text-left disabled:opacity-60"
        >
            <span className={selected ? 'min-w-0 truncate' : 'min-w-0 truncate text-slate-400'}>{selected ? getLabel(selected) : placeholder}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        </button>
        {required && <input className="pointer-events-none absolute h-0 w-0 opacity-0" value={value || ''} required onChange={() => {}} />}
        {open && <div data-searchable-select-menu="true" style={menuStyle} className="z-[9999] rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/20 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/50">
            <div className="mb-2 flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input autoFocus value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={searchPlaceholder} className="w-full min-w-0 bg-transparent text-sm outline-none dark:text-white" />
                {query && <button type="button" onClick={() => setQuery('')}><X className="h-4 w-4 text-slate-400" /></button>}
            </div>
            <div className="overflow-y-auto pr-1" style={{ maxHeight: 'calc(100% - 3.25rem)' }}>
                <button type="button" onClick={() => { onChange(''); setOpen(false); setQuery(''); }} className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-500 hover:bg-amber-50 dark:hover:bg-slate-800">{placeholder}</button>
                {filtered.map((item) => <button key={item.id} type="button" onClick={() => { onChange(item.id, item); setOpen(false); setQuery(''); }} className={`w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-amber-50 dark:hover:bg-slate-800 ${String(value) === String(item.id) ? 'bg-amber-100 font-black text-amber-800 dark:bg-amber-400/20 dark:text-amber-100' : ''}`}>
                    <span className="block truncate font-semibold">{getLabel(item)}</span>
                    {getSubLabel(item) && <span className="block truncate text-xs text-slate-500">{getSubLabel(item)}</span>}
                </button>)}
                {remoteLoading && <p className="flex items-center justify-center gap-2 px-3 py-5 text-sm font-semibold text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Searching...</p>}
                {!remoteLoading && filtered.length === 0 && <p className="px-3 py-6 text-center text-sm text-slate-500">No match found.</p>}
            </div>
        </div>}
    </div>;
}


function mergeOptions(...groups) {
    const map = new Map();
    groups.flat().filter(Boolean).forEach((item) => {
        if (item?.id !== undefined && item?.id !== null) map.set(String(item.id), item);
    });
    return Array.from(map.values());
}
