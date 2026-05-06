import { useState } from 'react';
import { motion } from 'framer-motion';
import { LockKeyhole, Store } from 'lucide-react';
import { toast } from 'sonner';

export default function Login({ onLogin }) {
    const [email, setEmail] = useState('owner@hardwarepro.test');
    const [password, setPassword] = useState('password');
    const [loading, setLoading] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setLoading(true);

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Login failed');
            }

            localStorage.setItem('hardware_token', data.token);
            localStorage.setItem('hardware_user', JSON.stringify(data.user));
            toast.success('Welcome to HardwarePro ERP');
            onLogin(data.user);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,#4f46e5,transparent_30%),linear-gradient(135deg,#020617,#0f172a_45%,#083344)] px-4 py-10 text-white">
            <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-10 lg:grid-cols-2">
                <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    <div className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 shadow-2xl backdrop-blur">
                        <Store className="h-7 w-7 text-amber-300" />
                        <span className="text-lg font-semibold">HardwarePro ERP</span>
                    </div>
                    <h1 className="text-4xl font-black leading-tight md:text-6xl">
                        Premium hardware shop management dashboard.
                    </h1>
                    <p className="max-w-xl text-lg text-slate-300">
                        Manage rod, cement, stock, sales, invoice, staff, due, suppliers and profit from one responsive admin panel.
                    </p>
                </motion.section>

                <motion.form onSubmit={submit} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="rounded-[2rem] border border-white/10 bg-white/10 p-6 shadow-2xl backdrop-blur-xl md:p-8">
                    <div className="mb-8 flex items-center gap-3">
                        <div className="rounded-2xl bg-amber-400/20 p-3 text-amber-200">
                            <LockKeyhole />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold">Owner Login</h2>
                            <p className="text-sm text-slate-300">Test credentials are prefilled for quick access.</p>
                        </div>
                    </div>

                    <label className="mb-4 block">
                        <span className="mb-2 block text-sm font-medium text-slate-200">Email</span>
                        <input value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 outline-none ring-amber-400/30 transition focus:ring-4" type="email" />
                    </label>

                    <label className="mb-6 block">
                        <span className="mb-2 block text-sm font-medium text-slate-200">Password</span>
                        <input value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 outline-none ring-amber-400/30 transition focus:ring-4" type="password" />
                    </label>

                    <button disabled={loading} className="w-full rounded-2xl bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-700 px-5 py-3 font-bold text-white shadow-xl shadow-stone-950/30 transition hover:scale-[1.01] disabled:opacity-60">
                        {loading ? 'Signing in...' : 'Sign in'}
                    </button>
                </motion.form>
            </div>
        </main>
    );
}
