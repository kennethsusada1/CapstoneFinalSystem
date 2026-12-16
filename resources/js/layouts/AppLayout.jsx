import { Head, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmProvider } from '@/components/ConfirmDialog';
import GovernmentMasthead from '@/components/GovernmentMasthead';
import Sidebar from '@/components/Sidebar';
import { ToastProvider } from '@/components/Snackbar';
import Topbar from '@/components/Topbar';

export default function AppLayout({ children, title, description = '' }) {
    const { auth } = usePage().props;
    const role = auth?.user?.roles?.[0] ?? 'employee';
    const homeHref = `/${role === 'system-admin' ? 'admin' : role}`;
    const [darkMode, setDarkMode] = useState(
        () => localStorage.getItem('theme') === 'dark',
    );
    const [collapsed, setCollapsed] = useState(
        () => localStorage.getItem('sb-collapsed') === '1',
    );
    const [mobileOpen, setMobileOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        document.documentElement.setAttribute(
            'data-theme',
            darkMode ? 'dark' : 'light',
        );
        localStorage.setItem('theme', darkMode ? 'dark' : 'light');
    }, [darkMode]);

    const fetchNotifications = useCallback(async () => {
        try {
            const { data } = await axios.get('/api/notifications');
            setNotifications(Array.isArray(data) ? data : []);
        } catch {
            setNotifications([]);
        }
    }, []);

    useEffect(() => {
        const initialRefresh = window.setTimeout(fetchNotifications, 0);

        const refreshWhenVisible = () => {
            if (document.visibilityState === 'visible') {
                fetchNotifications();
            }
        };
        const interval = window.setInterval(refreshWhenVisible, 30_000);

        window.addEventListener('focus', refreshWhenVisible);
        document.addEventListener('visibilitychange', refreshWhenVisible);

        return () => {
            window.clearTimeout(initialRefresh);
            window.clearInterval(interval);
            window.removeEventListener('focus', refreshWhenVisible);
            document.removeEventListener(
                'visibilitychange',
                refreshWhenVisible,
            );
        };
    }, [fetchNotifications]);

    return (
        <ToastProvider>
            <ConfirmProvider>
                <Head title={title}>
                    {description && (
                        <meta name="description" content={description} />
                    )}
                </Head>
                <a className="skip-link" href="#main-content">
                    Skip to main content
                </a>
                <div
                    className="app-shell"
                    style={{ '--sidebar-width': collapsed ? '184px' : '248px' }}
                >
                    <Sidebar
                        collapsed={collapsed}
                        onToggle={() =>
                            setCollapsed((value) => {
                                localStorage.setItem(
                                    'sb-collapsed',
                                    value ? '0' : '1',
                                );

                                return !value;
                            })
                        }
                        mobileOpen={mobileOpen}
                        onMobileClose={() => setMobileOpen(false)}
                    />
                    <div className="app-main">
                        <GovernmentMasthead homeHref={homeHref} />
                        <Topbar
                            title={title}
                            darkMode={darkMode}
                            onToggleDarkMode={() =>
                                setDarkMode((value) => !value)
                            }
                            onMobileMenuToggle={() => setMobileOpen(true)}
                            mobileOpen={mobileOpen}
                            notifications={notifications}
                            setNotifications={setNotifications}
                        />
                        <main
                            id="main-content"
                            className="admin-content"
                            tabIndex={-1}
                        >
                            {children}
                        </main>
                        <footer className="app-footer">
                            <div className="app-footer-inner">
                                <span>
                                    Smart L&amp;D &middot; Learning and
                                    Development Management System
                                </span>
                                <span>Human Resource Management Office</span>
                            </div>
                        </footer>
                    </div>
                </div>
            </ConfirmProvider>
        </ToastProvider>
    );
}
