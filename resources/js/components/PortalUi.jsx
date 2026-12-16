import { Link } from '@inertiajs/react';

export const panelStyle = {
    background: 'var(--admin-card)',
    border: '1px solid var(--admin-border)',
    borderRadius: 'var(--admin-radius)',
};

// Preserve portal class names while sharing the same components and stylesheet.
export function createPortalComponents(prefix) {
    function PageHero({ kicker, title, description, href, action, actions }) {
        return (
            <section className={`${prefix}-hero portal-heading`}>
                <div>
                    {kicker && (
                        <div className={`${prefix}-kicker`}>{kicker}</div>
                    )}
                    <h1>{title}</h1>
                    {description && <p>{description}</p>}
                </div>
                {(actions || href) && (
                    <div className="portal-heading-actions">
                        {actions ||
                            (href.includes('/export') ? (
                                <a
                                    className="portal-primary-action"
                                    href={href}
                                >
                                    {action}
                                </a>
                            ) : (
                                <Link
                                    className="portal-primary-action"
                                    href={href}
                                >
                                    {action}
                                </Link>
                            ))}
                    </div>
                )}
            </section>
        );
    }

    function StatCard({ label, value }) {
        return (
            <div className={`${prefix}-stat portal-stat`}>
                <div>
                    <span>{label}</span>
                    <strong>{value}</strong>
                </div>
            </div>
        );
    }

    function Panel({ id, title, subtitle, action, children, className = '' }) {
        return (
            <section
                id={id}
                className={`${prefix}-panel portal-panel ${className}`}
            >
                {(title || action) && (
                    <div className={`${prefix}-panel-head portal-panel-head`}>
                        <div>
                            {title && <h2>{title}</h2>}
                            {subtitle && <p>{subtitle}</p>}
                        </div>
                        {action && (
                            <div className="portal-panel-actions">{action}</div>
                        )}
                    </div>
                )}
                {children}
            </section>
        );
    }

    function StatusPill({ children, tone = 'info' }) {
        return (
            <span className={`${prefix}-pill portal-status`} data-tone={tone}>
                {children}
            </span>
        );
    }

    function EmptyState({ title, text }) {
        return (
            <div className={`${prefix}-empty portal-empty`}>
                <strong>{title}</strong>
                {text && <span>{text}</span>}
            </div>
        );
    }

    return { PageHero, StatCard, Panel, StatusPill, EmptyState };
}
