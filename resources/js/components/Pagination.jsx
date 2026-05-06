import { ChevronLeft, ChevronRight } from 'lucide-react';

function normalizedMeta(meta = {}) {
    return {
        current_page: Number(meta.current_page || 1),
        last_page: Number(meta.last_page || 1),
        per_page: Number(meta.per_page || 20),
        total: Number(meta.total || 0),
        from: meta.from || 0,
        to: meta.to || 0,
    };
}

export default function Pagination({ meta, page, perPage, onPageChange, onPerPageChange, label = 'records' }) {
    const m = normalizedMeta(meta);
    const currentPage = Number(page || m.current_page || 1);
    const lastPage = Math.max(1, Number(m.last_page || 1));
    const total = Number(m.total || 0);
    const start = total ? ((currentPage - 1) * Number(perPage || m.per_page || 20)) + 1 : 0;
    const end = total ? Math.min(total, currentPage * Number(perPage || m.per_page || 20)) : 0;

    const pages = Array.from(new Set([
        1,
        currentPage - 1,
        currentPage,
        currentPage + 1,
        lastPage,
    ].filter((value) => value >= 1 && value <= lastPage))).sort((a, b) => a - b);

    return (
        <div className="mt-5 flex flex-col gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950/70 lg:flex-row lg:items-center lg:justify-between">
            <div className="font-bold text-slate-600 dark:text-slate-300">
                Showing <span className="text-slate-950 dark:text-white">{start}</span> to <span className="text-slate-950 dark:text-white">{end}</span> of <span className="text-slate-950 dark:text-white">{total}</span> {label}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <select
                    value={perPage || m.per_page || 20}
                    onChange={(event) => onPerPageChange(Number(event.target.value))}
                    className="rounded-2xl border border-slate-200 bg-white px-3 py-2 font-black outline-none dark:border-slate-800 dark:bg-slate-900"
                >
                    {[20, 50, 100].map((size) => <option key={size} value={size}>{size} / page</option>)}
                </select>

                <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => onPageChange(currentPage - 1)}
                    className="inline-flex items-center gap-1 rounded-2xl bg-white px-3 py-2 font-black shadow-sm disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-900"
                >
                    <ChevronLeft className="h-4 w-4" /> Prev
                </button>

                {pages.map((number, index) => (
                    <div key={number} className="flex items-center gap-2">
                        {index > 0 && number - pages[index - 1] > 1 && <span className="px-1 font-black text-slate-400">...</span>}
                        <button
                            type="button"
                            onClick={() => onPageChange(number)}
                            className={`rounded-2xl px-4 py-2 font-black shadow-sm ${number === currentPage ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' : 'bg-white dark:bg-slate-900'}`}
                        >
                            {number}
                        </button>
                    </div>
                ))}

                <button
                    type="button"
                    disabled={currentPage >= lastPage}
                    onClick={() => onPageChange(currentPage + 1)}
                    className="inline-flex items-center gap-1 rounded-2xl bg-white px-3 py-2 font-black shadow-sm disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-900"
                >
                    Next <ChevronRight className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
