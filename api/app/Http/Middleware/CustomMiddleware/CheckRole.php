<?php

namespace App\Http\Middleware\CustomMiddleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    /**
     * Handle an incoming request and authorize based on peran.nama.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     * @param  string  ...$roles
     */
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $user = auth('api')->user();
        if (!$user) {
            return response()->json([
                'message' => 'Unauthenticated. Token tidak valid atau sesi telah berakhir.',
                'status' => false,
                'data' => null,
                'error' => 'UNAUTHENTICATED',
            ], 401);
        }

        $userRole = strtolower(trim($user->peran?->nama ?? ''));
        if (!$userRole && $user->id_peran) {
            $peran = \App\Models\Sistem\Peran::find($user->id_peran);
            $userRole = strtolower(trim($peran?->nama ?? ''));
        }

        $allowedRoles = array_map(fn($r) => strtolower(trim($r)), $roles);

        if (empty($allowedRoles) || in_array($userRole, $allowedRoles, true)) {
            return $next($request);
        }

        return response()->json([
            'message' => 'Anda tidak memiliki hak akses (peran: ' . ($userRole ?: 'tidak diketahui') . ') untuk melakukan aksi ini.',
            'status' => false,
            'data' => null,
            'error' => 'FORBIDDEN',
        ], 403);
    }
}
