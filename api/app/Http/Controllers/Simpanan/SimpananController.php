<?php

namespace App\Http\Controllers\Simpanan;

use App\Http\Controllers\Controller;
use App\Models\Simpanan\Simpanan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class SimpananController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = Simpanan::query()->orderBy('id_simpanan', 'desc')->with('anggota', 'jenisSimpanan', 'transaksi')->paginate($perPage);
            return $this->success('Data simpanan berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data simpanan.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
                'id_jenis_simpanan' => ['required', 'integer', 'exists:jenis_simpanan,id_jenis_simpanan'],
                'nomor_rekening_simpanan' => ['required', 'string', Rule::unique('simpanan', 'nomor_rekening_simpanan')],
                'target_simpanan' => ['nullable', 'numeric'],
                'tanggal_dibuka' => ['nullable', 'date'],
                'status' => ['sometimes', 'string'],
            ]);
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
            $item = Simpanan::query()->find($id_simpanan);
            if (!$item) {
                return $this->failure('Data simpanan tidak ditemukan.', null, 404);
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


}
