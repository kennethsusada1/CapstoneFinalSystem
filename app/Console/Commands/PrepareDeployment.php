<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class PrepareDeployment extends Command
{
    protected $signature = 'app:prepare-deployment';

    protected $description = 'Run deployment migrations, configured seeds, and reviewed LNA analytics';

    public function handle(): int
    {
        $migrationStatus = $this->call('migrate', ['--force' => true, '--seed' => true]);

        if ($migrationStatus !== self::SUCCESS) {
            return $migrationStatus;
        }

        return $this->call('lna:refresh-analytics');
    }
}
