<?php

namespace App\Providers;

use App\Http\Responses\RoleBasedLoginResponse;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Middleware\RedirectIfAuthenticated;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Laravel\Fortify\Contracts\LoginResponse;
use LogicException;
use Symfony\Component\HttpClient\HttpClient;
use Symfony\Component\Mailer\Bridge\Brevo\Transport\BrevoApiTransport;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(LoginResponse::class, RoleBasedLoginResponse::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureAuthRedirects();
        $this->configureMailTransports();
    }

    protected function configureMailTransports(): void
    {
        Mail::extend('brevo', function (array $config): BrevoApiTransport {
            $key = (string) config('services.brevo.key');
            if (blank($key)) {
                throw new LogicException('Brevo email delivery requires BREVO_API_KEY to be configured.');
            }

            $timeout = (int) ($config['timeout'] ?? 20);

            return new BrevoApiTransport($key, HttpClient::create([
                'timeout' => $timeout,
                'max_duration' => $timeout,
            ]));
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        // Force HTTPS scheme when the app URL is https (e.g. behind ngrok or a reverse proxy).
        // This ensures asset URLs use https:// and avoids mixed-content browser blocks.
        if (str_starts_with(config('app.url', ''), 'https')) {
            URL::forceScheme('https');
        }

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    protected function configureAuthRedirects(): void
    {
        RedirectIfAuthenticated::redirectUsing(function () {
            if (auth()->guest()) {
                return null;
            }

            $role = auth()->user()?->getRoleNames()->first();

            return match ($role) {
                'system-admin' => '/admin',
                'secretariat' => '/secretariat',
                'hrdc' => '/hrdc',
                'supervisor' => '/supervisor',
                default => '/employee',
            };
        });
    }
}
