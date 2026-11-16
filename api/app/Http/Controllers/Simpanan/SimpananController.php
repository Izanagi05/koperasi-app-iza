<?php

namespace App\Http\Controllers\Simpanan;

use App\Http\Controllers\Controller;
use App\Models\Simpanan\Simpanan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class SimpananController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);
            $query = Simpanan::query()
                ->orderBy('id_simpanan', 'desc')
                ->with(['anggota', 'jenisSimpanan', 'transaksi']);

            $currentUser = auth('api')->user() ?? $request->user('api');
            $role = $this->getUserRole($currentUser);
            $isPengelola = $this->isPengelola($role);

            // Jika role non-pengurus (anggota / calon_anggota), otomatis kunci hanya rekening miliknya
            if (!$isPengelola) {
                $idAnggota = $this->getIdAnggota($currentUser);
                if ($idAnggota) {
                    $query->where('id_anggota', $idAnggota);
                } else {
                    $query->whereRaw('1 = 0');
                }
            } else {
                if ($request->boolean('saya') || $request->boolean('my')) {
                    $myId = $this->getIdAnggota($currentUser);
                    $query->where('id_anggota', $myId ?: -1);
                } else {
                    $memberId = $request->query('memberId') ?? $request->query('id_anggota');
                    if ($memberId) {
                        $query->where('id_anggota', (int) $memberId);
                    }
                }
            }

            if ($request->filled('status')) {
                $query->where('status', (string) $request->query('status'));
            }

            $items = $query->paginate($perPage);
            return $this->success('Data simpanan berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data simpanan.', $e);
        }
    }

    /**
     * Endpoint khusus rekening simpanan milik anggota yang login.
     */
    public function saya(Request $request): JsonResponse
    {
        $currentUser = auth('api')->user() ?? $request->user('api');
        $idAnggota = $this->getIdAnggota($currentUser);
        $request->merge(['id_anggota' => $idAnggota ?: -1]);
        return $this->index($request);
    }

    public function store(Request $request): JsonResponse
    {
        try {
            if (!$request->filled('nomor_rekening_simpanan') && $request->filled('id_anggota') && $request->filled('id_jenis_simpanan')) {
                $request->merge([
                    'nomor_rekening_simpanan' => \App\Services\NomorUnikService::generateNomorRekeningSimpanan(
                        $request->id_anggota,
                        $request->id_jenis_simpanan
                    ),
                ]);
            }

            $validated = $request->validate([
                'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
                'id_jenis_simpanan' => ['required', 'integer', 'exists:jenis_simpanan,id_jenis_simpanan'],
                'nomor_rekening_simpanan' => ['sometimes', 'nullable', 'string', Rule::unique('simpanan', 'nomor_rekening_simpanan')],
                'target_simpanan' => ['nullable', 'numeric'],
                'tanggal_dibuka' => ['nullable', 'date'],
                'status' => ['sometimes', 'string'],
            ]);

            if (empty($validated['nomor_rekening_simpanan'])) {
                $validated['nomor_rekening_simpanan'] = \App\Services\NomorUnikService::generateNomorRekeningSimpanan(
                    $validated['id_anggota'],
                    $validated['id_jenis_simpanan']
                );
            }

            $item = Simpanan::query()->create($validated);
            return $this->success('Data simpanan berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data simpanan.', $e);
        }
    }

    public function show(int $id_simpanan): JsonResponse
    {
        try {
            $item = Simpanan::query()->with(['anggota', 'jenisSimpanan', 'transaksi'])->find($id_simpanan);
            if (!$item) {
                return $this->failure('Data simpanan tidak ditemukan.', null, 404);
            }

            $currentUser = auth('api')->user() ?? request()->user('api');
            $role = $this->getUserRole($currentUser);
            if (!$this->isPengelola($role)) {
                $idAnggota = $this->getIdAnggota($currentUser);
                if ((int) $item->id_anggota !== (int) $idAnggota) {
                    return $this->failure('Anda tidak memiliki akses ke data rekening simpanan ini.', null, 403);
                }
            }

            return $this->success('Data simpanan berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail simpanan.', $e);
        }
    }

    public function update(Request $request, int $id_simpanan): JsonResponse
    {
        try {
            $item = Simpanan::query()->find($id_simpanan);
            if (!$item) {
                return $this->failure('Data simpanan tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_anggota' => ['sometimes', 'integer', 'exists:anggota,id_anggota'],
                'id_jenis_simpanan' => ['sometimes', 'integer', 'exists:jenis_simpanan,id_jenis_simpanan'],
                'nomor_rekening_simpanan' => ['sometimes', 'string', Rule::unique('simpanan', 'nomor_rekening_simpanan')->ignore($id_simpanan, 'id_simpanan')],
                'target_simpanan' => ['nullable', 'numeric'],
                'tanggal_dibuka' => ['nullable', 'date'],
                'status' => ['sometimes', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data simpanan berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data simpanan.', $e);
        }
    }

    public function destroy(int $id_simpanan): JsonResponse
    {
        try {
            $item = Simpanan::query()->find($id_simpanan);
            if (!$item) {
                return $this->failure('Data simpanan tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data simpanan berhasil dihapus.', ['id_simpanan' => $id_simpanan]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data simpanan.', $e);
        }
    }

    /**
     * Mengambil nama peran (role) dari user saat ini.
     */
    private function getUserRole($user): string
    {
        if (!$user) {
            return '';
        }

        $role = $user->peran?->nama;
        if (!$role && $user->id_peran) {
            $role = DB::table('peran')->where('id_peran', $user->id_peran)->value('nama');
        }

        return is_string($role) ? strtolower(trim($role)) : '';
    }

    /**
     * Memeriksa apakah peran termasuk pengelola/pengurus yang berhak mengakses seluruh data.
     */
    private function isPengelola(string $role): bool
    {
        return in_array($role, [
            'admin',
            'ketua',
            'bendahara',
            'sekretaris',
            'pengawas',
        ], true);
    }

    /**
     * Mengambil id_anggota yang terasosiasi dengan user login.
     */
    private function getIdAnggota($user): ?int
    {
        if (!$user) {
            return null;
        }

        $anggota = $user->anggota;
        if (!$anggota) {
            $anggota = DB::table('anggota')->where('id_pengguna', $user->id)->first();
        }

        return $anggota ? (int) $anggota->id_anggota : null;
    }
}
