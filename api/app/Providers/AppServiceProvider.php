<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->loadMigrationsFrom(glob(database_path('migrations/*'), GLOB_ONLYDIR));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {

    }
}
