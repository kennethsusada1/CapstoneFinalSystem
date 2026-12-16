import GuestLayout from '@/layouts/GuestLayout';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <GuestLayout>
            <section
                className="auth-form-card auth-simple-card"
                aria-labelledby="auth-page-title"
            >
                <div className="auth-card-heading">
                    <h1 id="auth-page-title">{title}</h1>
                    <p>{description}</p>
                </div>
                {children}
            </section>
        </GuestLayout>
    );
}
