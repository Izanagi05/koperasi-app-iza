<?php

namespace App\Http\Middleware\CustomMiddleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class ApiAuthenticate
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next, ...$guards): Response
    {
        // Gunakan guard 'api' secara default jika tidak disebutkan
        $guard = empty($guards) ? 'api' : $guards[0];

        if (!Auth::guard($guard)->check()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated. Anda belum login atau sesi telah berakhir.'
            ], 401);
        }

        return $next($request);
    }
}
