import { Link } from '@inertiajs/react';

export default function GovernmentMasthead({ homeHref, actions = null }) {
    return (
        <header className="gov-masthead">
            <div className="gov-masthead-inner">
                <Link href={homeHref} className="gov-brand">
                    <img
                        src="/images/ld-logo.png"
                        alt=""
                        width="56"
                        height="56"
                    />
                    <span className="gov-brand-text">
                        <span className="gov-office">
                            Human Resource Management Office
                        </span>
                        <strong>Learning &amp; Development</strong>
                        <span className="gov-system-name">
                            Smart L&amp;D &middot; Personnel services
                        </span>
                    </span>
                </Link>
                {actions && <div className="gov-utility">{actions}</div>}
            </div>
        </header>
    );
}
