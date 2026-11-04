<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Bus\DispatchesJobs;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Routing\Controller as BaseController;
use Throwable;

/**
 * Base controller bawaan aplikasi Laravel.
 * Helper respons JSON diletakkan di sini supaya seluruh controller modul
 * dapat langsung memakai $this->success(), $this->failure(), dan
 * $this->exceptionResponse() tanpa menulis ulang di setiap file.
 */
class Controller extends BaseController
{
    use AuthorizesRequests, DispatchesJobs, ValidatesRequests;

    protected function success(string $message, mixed $data, int $httpStatus = 200): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'status' => true,
            'data' => $data,
            'error' => null,
        ], $httpStatus);
    }

    protected function failure(string $message, mixed $error = null, int $httpStatus = 400): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'status' => false,
            'data' => null,
            'error' => $error,
        ], $httpStatus);
    }

    protected function exceptionResponse(string $message, Throwable $e): JsonResponse
    {
        $error = config('app.debug')
            ? $e->getMessage()
            : 'Terjadi kesalahan pada server.';

        return $this->failure($message, $error, 500);
    }
}
