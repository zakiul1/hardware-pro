import { Bell, ChevronDown, Languages, LogOut, Menu, Moon, Search, Sun, UserRound, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../services/api.js';

export default function Topbar({ user, onMenu, onLogout, onUserUpdate, onNavigate }) {
    const [dark, setDark] = useState(() => localStorage.getItem('hardware_theme') === 'dark');
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [locale, setLocale] = useState(() => localStorage.getItem('hardware_locale') || 'en');
    const [saving, setSaving] = useState(false);
    const [alertCount, setAlertCount] = useState(0);
    const [search, setSearch] = useState('');
    const [results, setResults] = useState([]);
    const [searchOpen, setSearchOpen] = useState(false);
    const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', password: '', password_confirmation: '' });
    const t = useMemo(() => ({
        en: { search: 'Search invoices, products, customers, suppliers...', app: 'HardwarePro ERP', welcome: 'Welcome', profile: 'Profile edit', logout: 'Logout', languageTitle: 'Switch language', noResult: 'No result found.' },
        bn: { search: 'ইনভয়েস, পণ্য, কাস্টমার, সাপ্লায়ার খুঁজুন...', app: 'হার্ডওয়্যারপ্রো ERP', welcome: 'স্বাগতম', profile: 'প্রোফাইল এডিট', logout: 'লগআউট', languageTitle: 'ভাষা পরিবর্তন', noResult: 'কোন ফলাফল পাওয়া যায়নি।' }
    })[locale] || {}, [locale]);
    const initials = useMemo(() => (user?.name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase(), [user?.name]);

    useEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
        localStorage.setItem('hardware_theme', dark ? 'dark' : 'light');
    }, [dark]);

    useEffect(() => {
        document.documentElement.lang = locale === 'bn' ? 'bn' : 'en';
        localStorage.setItem('hardware_locale', locale);
        window.dispatchEvent(new CustomEvent('hardware-locale-change', { detail: locale }));
    }, [locale]);

    useEffect(() => {
        setProfile({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', password: '', password_confirmation: '' });
    }, [user]);

    useEffect(() => {
        let active = true;
        async function loadAlertCount() {
            try {
                const res = await api('/api/notifications');
                if (active) setAlertCount(Number(res.data?.total_alerts || 0));
            } catch (_) {
                if (active) setAlertCount(0);
            }
        }
        loadAlertCount();
        const timer = setInterval(loadAlertCount, 60000);
        return () => { active = false; clearInterval(timer); };
    }, []);

    useEffect(() => {
        const q = search.trim();
        if (q.length < 2) { setResults([]); return; }
        const timer = setTimeout(async () => {
            try {
                const res = await api(`/api/search?q=${encodeURIComponent(q)}`);
                setResults(res.data || []);
                setSearchOpen(true);
            } catch (_) { setResults([]); }
        }, 250);
        return () => clearTimeout(timer);
    }, [search]);

    async function logout() {
        try { await api('/api/logout', { method: 'POST' }); } catch (_) {}
        localStorage.removeItem('hardware_token');
        localStorage.removeItem('hardware_user');
        onLogout();
    }

    async function saveProfile() {
        setSaving(true);
        try {
            const payload = { name: profile.name, email: profile.email, phone: profile.phone };
            if (profile.password) {
                payload.password = profile.password;
                payload.password_confirmation = profile.password_confirmation;
            }
            const res = await api('/api/profile', { method: 'PUT', body: JSON.stringify(payload) });
            localStorage.setItem('hardware_user', JSON.stringify(res.user));
            onUserUpdate?.(res.user);
            setProfileOpen(false);
            toast.success('Profile updated successfully');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setSaving(false);
        }
    }

    function chooseResult(item) {
        setSearchOpen(false);
        setSearch('');
        onNavigate?.(item.page || 'dashboard');
    }

    return (
        <header className="sticky top-0 z-20 border-b border-stone-200/70 bg-[#f8f3eb]/85 px-3 py-3 shadow-sm shadow-stone-950/5 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85 md:px-6">
            <div className="flex min-w-0 items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <button type="button" onClick={onMenu} className="rounded-2xl bg-white p-2 text-stone-700 shadow-sm dark:bg-slate-900 dark:text-slate-100 lg:hidden"><Menu /></button>
                    <div className="relative hidden md:block">
                        <div className="rounded-2xl border border-stone-200 bg-white/80 px-3 py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:flex md:w-96 md:items-center md:gap-2">
                            <Search className="h-4 w-4 text-stone-400" />
                            <input value={search} onChange={(e) => setSearch(e.target.value)} onFocus={() => setSearchOpen(true)} className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400" placeholder={t.search} />
                        </div>
                        {searchOpen && search.trim().length >= 2 && (
                            <div className="absolute left-0 top-12 z-50 w-[30rem] overflow-hidden rounded-[1.4rem] border border-stone-200 bg-white shadow-2xl shadow-stone-950/15 dark:border-slate-800 dark:bg-slate-900">
                                {results.length === 0 ? <div className="p-4 text-sm font-semibold text-stone-500 dark:text-slate-400">{t.noResult}</div> : results.map((item, i) => (
                                    <button key={`${item.type}-${i}`} onMouseDown={() => chooseResult(item)} className="flex w-full items-start gap-3 border-b border-stone-100 px-4 py-3 text-left hover:bg-amber-50 dark:border-slate-800 dark:hover:bg-slate-800">
                                        <span className="rounded-xl bg-amber-100 px-2 py-1 text-[10px] font-black uppercase text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">{item.type}</span>
                                        <span className="min-w-0"><span className="block truncate text-sm font-black text-stone-950 dark:text-white">{item.title}</span><span className="block truncate text-xs text-stone-500 dark:text-slate-400">{item.subtitle}</span></span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">{t.app}</p>
                        <h2 className="truncate text-lg font-black text-stone-950 dark:text-white md:text-xl">{t.welcome}, {user?.name}</h2>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 md:gap-3">
                    <button type="button" onClick={() => setLocale(locale === 'bn' ? 'en' : 'bn')} className="rounded-2xl border border-stone-200 bg-white px-3 py-3 text-sm font-black text-stone-700 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:text-amber-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100" title={t.languageTitle}>
                        <span className="flex items-center gap-1"><Languages className="h-5 w-5" /> <span className="hidden sm:inline">{locale === 'bn' ? 'EN' : 'বাংলা'}</span></span>
                    </button>
                    <button type="button" onClick={() => setDark(!dark)} className={`rounded-2xl border p-3 shadow-sm transition hover:-translate-y-0.5 ${dark ? 'border-amber-400/30 bg-amber-400/10 text-amber-300 shadow-amber-900/10' : 'border-stone-200 bg-white text-stone-700 shadow-stone-900/5'}`} title="Toggle dark mode">
                        {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                    </button>
                    <button type="button" onClick={() => onNavigate?.('notifications')} className="relative rounded-2xl border border-stone-200 bg-white p-3 text-stone-700 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:text-amber-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-amber-500/50" title="Open notifications">
                        <Bell className="h-5 w-5" />
                        {alertCount > 0 && <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-amber-500 px-1 text-[10px] font-black text-stone-950 ring-2 ring-white dark:ring-slate-950">{alertCount > 99 ? '99+' : alertCount}</span>}
                        {alertCount === 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-500" />}
                    </button>
                    <div className="relative">
                        <button type="button" onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-2 py-2 shadow-sm transition hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900 md:px-3">
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-sm font-black text-stone-950">{initials}</span>
                            <span className="hidden text-left md:block">
                                <span className="block max-w-32 truncate text-sm font-black text-stone-900 dark:text-white">{user?.name}</span>
                                <span className="block text-xs font-semibold text-stone-500 dark:text-slate-400">{user?.roles?.[0] || 'User'}</span>
                            </span>
                            <ChevronDown className="h-4 w-4 text-stone-500" />
                        </button>
                        {menuOpen && (
                            <div className="absolute right-0 top-14 z-40 w-64 overflow-hidden rounded-[1.4rem] border border-stone-200 bg-white shadow-2xl shadow-stone-950/15 dark:border-slate-800 dark:bg-slate-900">
                                <button type="button" onClick={() => { setProfileOpen(true); setMenuOpen(false); }} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-bold text-stone-700 hover:bg-stone-50 dark:text-slate-100 dark:hover:bg-slate-800"><UserRound className="h-4 w-4" />{t.profile}</button>
                                <button type="button" onClick={logout} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"><LogOut className="h-4 w-4" />{t.logout}</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="relative mt-3 md:hidden">
                <div className="rounded-2xl border border-stone-200 bg-white/80 px-3 py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex items-center gap-2">
                    <Search className="h-4 w-4 text-stone-400" />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} onFocus={() => setSearchOpen(true)} className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-stone-400" placeholder={t.search} />
                </div>
                {searchOpen && search.trim().length >= 2 && (
                    <div className="absolute left-0 right-0 top-12 z-50 max-h-80 overflow-y-auto rounded-[1.4rem] border border-stone-200 bg-white shadow-2xl shadow-stone-950/15 dark:border-slate-800 dark:bg-slate-900">
                        {results.length === 0 ? <div className="p-4 text-sm font-semibold text-stone-500 dark:text-slate-400">{t.noResult}</div> : results.map((item, i) => (
                            <button key={`${item.type}-mobile-${i}`} onMouseDown={() => chooseResult(item)} className="flex w-full items-start gap-3 border-b border-stone-100 px-4 py-3 text-left hover:bg-amber-50 dark:border-slate-800 dark:hover:bg-slate-800">
                                <span className="rounded-xl bg-amber-100 px-2 py-1 text-[10px] font-black uppercase text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">{item.type}</span>
                                <span className="min-w-0"><span className="block truncate text-sm font-black text-stone-950 dark:text-white">{item.title}</span><span className="block truncate text-xs text-stone-500 dark:text-slate-400">{item.subtitle}</span></span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {profileOpen && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-lg rounded-[2rem] border border-stone-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">Account</p>
                                <h3 className="text-2xl font-black text-stone-950 dark:text-white">Edit profile</h3>
                            </div>
                            <button type="button" onClick={() => setProfileOpen(false)} className="rounded-2xl bg-stone-100 p-3 dark:bg-slate-800"><X className="h-5 w-5" /></button>
                        </div>
                        <div className="grid gap-3">
                            <input className="input" placeholder="Name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                            <input className="input" placeholder="Email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                            <input className="input" placeholder="Phone" value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                            <div className="grid gap-3 sm:grid-cols-2">
                                <input type="password" className="input" placeholder="New password (optional)" value={profile.password} onChange={(e) => setProfile({ ...profile, password: e.target.value })} />
                                <input type="password" className="input" placeholder="Confirm password" value={profile.password_confirmation} onChange={(e) => setProfile({ ...profile, password_confirmation: e.target.value })} />
                            </div>
                            <button type="button" disabled={saving} onClick={saveProfile} className="btn-primary disabled:opacity-60">{saving ? 'Saving...' : 'Save profile'}</button>
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}
