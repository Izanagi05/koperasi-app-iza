<?php

/**
 * Parsing Allowed Origins dari environment variables:
 * - CORS_ALLOWED_ORIGINS (dipisahkan koma, misal: 'https://domain.com,https://admin.domain.com')
 * - FRONTEND_URL (opsional, misal: 'http://localhost:5173')
 */
$configuredOrigins = env('CORS_ALLOWED_ORIGINS');
$envOrigins = $configuredOrigins
    ? array_filter(array_map('trim', explode(',', (string) $configuredOrigins)))
    : [];

if ($frontendUrl = env('FRONTEND_URL')) {
    $envOrigins[] = trim((string) $frontendUrl);
}

// Default origins fallback untuk development lokal
$defaultOrigins = [
    'http://localhost:5173',
    'http://localhost:8443',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:8443',
    'http://127.0.0.1:3000',
    'https://noncrenated-addisyn-leptophyllous.ngrok-free.dev'
];

$allowedOrigins = array_values(array_unique(array_filter(
    !empty($envOrigins) ? array_merge($envOrigins, $defaultOrigins) : $defaultOrigins
)));

/**
 * Parsing Allowed Origins Patterns:
 * Mengizinkan wildcard port untuk localhost, 127.0.0.1, dan LAN IP secara fleksibel dan aman,
 * serta mendukung pattern kustom tambahan melalui CORS_ALLOWED_ORIGINS_PATTERNS.
 */
$envPatterns = env('CORS_ALLOWED_ORIGINS_PATTERNS');
$customPatterns = $envPatterns
    ? array_filter(array_map('trim', explode(',', (string) $envPatterns)))
    : [];

$defaultPatterns = [
    // Izinkan semua port HTTP & HTTPS pada localhost dan 127.0.0.1 (Vite, custom port seperti 8443)
    '#^https?://localhost(:\d+)?$#',
    '#^https?://127\.0\.0\.1(:\d+)?$#',
    // Izinkan akses LAN lokal (misal testing dari HP / perangkat satu jaringan WiFi)
    '#^https?://192\.168\.\d+\.\d+(:\d+)?$#',
    '#^https?://10\.\d+\.\d+\.\d+(:\d+)?$#',
];

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => [
        'api/*',
        'sanctum/csrf-cookie',
        'storage/*',
        'broadcasting/auth',
    ],

    'allowed_methods' => ['*'],

    'allowed_origins' => $allowedOrigins,

    'allowed_origins_patterns' => array_values(array_unique(array_merge($defaultPatterns, $customPatterns))),

    'allowed_headers' => ['*'],

    'exposed_headers' => [
        'Authorization',
        'Content-Type',
        'Content-Disposition',
        'X-Total-Count',
        'X-Requested-With',
    ],

    'max_age' => 86400,

    'supports_credentials' => true,

];
