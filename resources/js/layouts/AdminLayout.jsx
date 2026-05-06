import { useState } from 'react';
import Sidebar from '../components/Sidebar.jsx';
import Topbar from '../components/Topbar.jsx';

export default function AdminLayout({ children, user, onLogout, onUserUpdate, activePage, onNavigate }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen overflow-x-hidden bg-[#f8f3eb] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
            <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} activePage={activePage} onNavigate={onNavigate} user={user} />
            <div className="min-w-0 lg:pl-72">
                <Topbar user={user} onMenu={() => setSidebarOpen(true)} onLogout={onLogout} onUserUpdate={onUserUpdate} onNavigate={onNavigate} />
                <main className="mx-auto w-full max-w-[1600px] min-w-0 p-2 sm:p-4 md:p-6 xl:p-8">
                    <div className="min-w-0">{children}</div>
                </main>
            </div>
        </div>
    );
}
