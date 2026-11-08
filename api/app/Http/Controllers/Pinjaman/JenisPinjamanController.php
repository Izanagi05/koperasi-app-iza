<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\JenisPinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;


class JenisPinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

            $query = DB::table('jenis_pinjaman');

            if ($request->filled('status')) {
                $query->where('status', $request->query('status'));
            }

            if ($request->filled('search')) {
                $query->where(
                    'nama',
                    'like',
                    '%' . $request->query('search') . '%'
                );
            }

            $items = $query
                ->orderByDesc('id_jenis_pinjaman')
                ->paginate($perPage);

            return $this->success('Data jenis pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil jenis pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'nama' => ['required', 'string', 'max:255'],
                'minimal_pinjaman' => ['required', 'numeric', 'min:0.01'],
                'maksimal_pinjaman' => ['required', 'numeric', 'min:0.01'],
                'biaya_administrasi' => ['sometimes', 'numeric', 'min:0'],
                'periode_biaya_bulan' => [
                    'sometimes',
                    'integer',
                    'min:1',
                    'max:65535',
                ],
                'status' => [
                    'sometimes',
                    'string',
                    Rule::in(['aktif', 'nonaktif']),
                ],
            ]);

            $minimal = $validated['minimal_pinjaman'];
            $maksimal = $validated['maksimal_pinjaman'];

            if ((float) $minimal > (float) $maksimal) {
                throw ValidationException::withMessages([
                    'minimal_pinjaman' => 'Minimal pinjaman tidak boleh lebih besar dari maksimal pinjaman.',
                ]);
            }

            $id = DB::transaction(function () use ($validated) {
                return DB::table('jenis_pinjaman')->insertGetId([
                    'nama' => $validated['nama'],
                    'minimal_pinjaman' => $validated['minimal_pinjaman'],
                    'maksimal_pinjaman' => $validated['maksimal_pinjaman'],
                    'biaya_administrasi' => $validated['biaya_administrasi'] ?? 0,
                    'periode_biaya_bulan' => $validated['periode_biaya_bulan'] ?? 1,
                    'status' => $validated['status'] ?? 'aktif',
                ], 'id_jenis_pinjaman');
            });

            $item = DB::table('jenis_pinjaman')
                ->where('id_jenis_pinjaman', $id)
                ->first();

            return $this->success(
                'Jenis pinjaman berhasil ditambahkan.',
                $item,
                201
            );
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan jenis pinjaman.', $e);
        }
    }

    public function show(int $id_jenis_pinjaman): JsonResponse
    {
        try {
            $item = DB::table('jenis_pinjaman')
                ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                ->first();

            if (!$item) {
                return $this->failure(
                    'Jenis pinjaman tidak ditemukan.',
                    null,
                    404
                );
            }

            return $this->success('Detail jenis pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail jenis pinjaman.', $e);
        }
    }

    public function update(
        Request $request,
        int $id_jenis_pinjaman
    ): JsonResponse {
        try {
            $validated = $request->validate([
                'nama' => ['sometimes', 'string', 'max:255'],
                'minimal_pinjaman' => ['sometimes', 'numeric', 'min:0.01'],
                'maksimal_pinjaman' => ['sometimes', 'numeric', 'min:0.01'],
                'biaya_administrasi' => ['sometimes', 'numeric', 'min:0'],
                'periode_biaya_bulan' => [
                    'sometimes',
                    'integer',
                    'min:1',
                    'max:65535',
                ],
                'status' => [
                    'sometimes',
                    'string',
                    Rule::in(['aktif', 'nonaktif']),
                ],
            ]);

            $item = DB::transaction(function () use (
                $id_jenis_pinjaman,
                $validated
            ) {
                $item = DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->lockForUpdate()
                    ->first();

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_jenis_pinjaman' => 'Jenis pinjaman tidak ditemukan.',
                    ]);
                }

                $minimal = $validated['minimal_pinjaman']
                    ?? $item->minimal_pinjaman;

                $maksimal = $validated['maksimal_pinjaman']
                    ?? $item->maksimal_pinjaman;

                if ((float) $minimal > (float) $maksimal) {
                    throw ValidationException::withMessages([
                        'minimal_pinjaman' => 'Minimal pinjaman tidak boleh lebih besar dari maksimal pinjaman.',
                    ]);
                }

                DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->update($validated);

                return DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->first();
            });

            return $this->success('Jenis pinjaman berhasil diperbarui.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui jenis pinjaman.', $e);
        }
    }

public function destroy(
    Request $request,
    int $id_jenis_pinjaman
): JsonResponse
    {
        try {
            DB::transaction(function () use ($id_jenis_pinjaman) {
                $item = DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->lockForUpdate()
                    ->first();

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_jenis_pinjaman' => 'Jenis pinjaman tidak ditemukan.',
                    ]);
                }

                $sudahDigunakan = DB::table('pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->exists();

                if ($sudahDigunakan) {
                    throw ValidationException::withMessages([
                        'id_jenis_pinjaman' => 'Jenis pinjaman sudah digunakan. Nonaktifkan jenis pinjaman agar tidak digunakan pada pengajuan baru.',
                    ]);
                }

                DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->delete();
            });

            return $this->success(
                'Jenis pinjaman berhasil dihapus.',
                ['id_jenis_pinjaman' => $id_jenis_pinjaman]
            );
        } catch (ValidationException $e) {
            return $this->failure('Proses penghapusan gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus jenis pinjaman.', $e);
        }
    }
}
