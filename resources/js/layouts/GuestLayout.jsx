import GovernmentMasthead from '@/components/GovernmentMasthead';

export default function GuestLayout({ children, actions = null }) {
    return (
        <div className="guest-shell">
            <a className="skip-link" href="#main-content">
                Skip to main content
            </a>
            <GovernmentMasthead homeHref="/login" actions={actions} />
            <main id="main-content" className="guest-main" tabIndex={-1}>
                {children}
            </main>
            <footer className="guest-footer">
                <span>
                    Smart L&amp;D &middot; Learning and Development Management
                    System
                </span>
                <span>Human Resource Management Office</span>
            </footer>
        </div>
    );
}
