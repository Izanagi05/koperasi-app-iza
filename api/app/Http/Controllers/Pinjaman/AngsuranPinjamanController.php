<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\AngsuranPinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class AngsuranPinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = AngsuranPinjaman::query()->orderBy('id_angsuran', 'desc')->paginate($perPage);
            return $this->success('Data angsuran pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data angsuran pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_periode_pinjaman' => ['required', 'integer', 'exists:periode_pinjaman,id_periode_pinjaman'],
                'nomor_angsuran' => ['required', 'integer', 'min:0', Rule::unique('angsuran_pinjaman', 'nomor_angsuran')->where(fn ($query) => $query->where('id_periode_pinjaman', ($uniqueValues['id_periode_pinjaman'] ?? null)))],
                'tanggal_jatuh_tempo' => ['required', 'date'],
                'jumlah_pokok' => ['sometimes', 'numeric'],
                'jumlah_jasa' => ['sometimes', 'numeric'],
                'jumlah_biaya_administrasi' => ['sometimes', 'numeric'],
                'total_tagihan' => ['sometimes', 'numeric'],
                'jumlah_dibayar' => ['sometimes', 'numeric'],
                'sisa_tagihan' => ['sometimes', 'numeric'],
                'status' => ['sometimes', 'string'],
            ]);
            $item = AngsuranPinjaman::query()->create($validated);
            return $this->success('Data angsuran pinjaman berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data angsuran pinjaman.', $e);
        }
    }

    public function show(int $id_angsuran): JsonResponse
    {
        try {
            $item = AngsuranPinjaman::query()->find($id_angsuran);
            if (!$item) {
                return $this->failure('Data angsuran pinjaman tidak ditemukan.', null, 404);
            }
            return $this->success('Data angsuran pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail angsuran pinjaman.', $e);
        }
    }

    public function update(Request $request, int $id_angsuran): JsonResponse
    {
        try {
            $item = AngsuranPinjaman::query()->find($id_angsuran);
            if (!$item) {
                return $this->failure('Data angsuran pinjaman tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_periode_pinjaman' => ['sometimes', 'integer', 'exists:periode_pinjaman,id_periode_pinjaman'],
                'nomor_angsuran' => ['sometimes', 'integer', 'min:0', Rule::unique('angsuran_pinjaman', 'nomor_angsuran')->where(fn ($query) => $query->where('id_periode_pinjaman', ($uniqueValues['id_periode_pinjaman'] ?? null)))->ignore($id_angsuran, 'id_angsuran')],
                'tanggal_jatuh_tempo' => ['sometimes', 'date'],
                'jumlah_pokok' => ['sometimes', 'numeric'],
                'jumlah_jasa' => ['sometimes', 'numeric'],
                'jumlah_biaya_administrasi' => ['sometimes', 'numeric'],
                'total_tagihan' => ['sometimes', 'numeric'],
                'jumlah_dibayar' => ['sometimes', 'numeric'],
                'sisa_tagihan' => ['sometimes', 'numeric'],
                'status' => ['sometimes', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data angsuran pinjaman berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data angsuran pinjaman.', $e);
        }
    }

    public function destroy(int $id_angsuran): JsonResponse
    {
        try {
            $item = AngsuranPinjaman::query()->find($id_angsuran);
            if (!$item) {
                return $this->failure('Data angsuran pinjaman tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data angsuran pinjaman berhasil dihapus.', ['id_angsuran' => $id_angsuran]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data angsuran pinjaman.', $e);
        }
    }


}
