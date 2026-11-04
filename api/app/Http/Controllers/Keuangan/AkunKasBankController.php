<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Controller;
use App\Models\Keuangan\AkunKasBank;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class AkunKasBankController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = AkunKasBank::query()->orderBy('id_akun_kas_bank', 'desc')->paginate($perPage);
            return $this->success('Data akun kas bank berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data akun kas bank.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'kode' => ['required', 'string', Rule::unique('akun_kas_bank', 'kode')],
                'nama' => ['required', 'string'],
                'jenis' => ['required', 'string'],
                'nomor_rekening' => ['nullable', 'string'],
                'saldo_awal' => ['sometimes', 'numeric'],
                'tanggal_saldo_awal' => ['nullable', 'date'],
                'aktif' => ['sometimes', 'boolean'],
            ]);
            $item = AkunKasBank::query()->create($validated);
            return $this->success('Data akun kas bank berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data akun kas bank.', $e);
        }
    }

    public function show(int $id_akun_kas_bank): JsonResponse
    {
        try {
            $item = AkunKasBank::query()->find($id_akun_kas_bank);
            if (!$item) {
                return $this->failure('Data akun kas bank tidak ditemukan.', null, 404);
            }
            return $this->success('Data akun kas bank berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail akun kas bank.', $e);
        }
    }

    public function update(Request $request, int $id_akun_kas_bank): JsonResponse
    {
        try {
            $item = AkunKasBank::query()->find($id_akun_kas_bank);
            if (!$item) {
                return $this->failure('Data akun kas bank tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'kode' => ['sometimes', 'string', Rule::unique('akun_kas_bank', 'kode')->ignore($id_akun_kas_bank, 'id_akun_kas_bank')],
                'nama' => ['sometimes', 'string'],
                'jenis' => ['sometimes', 'string'],
                'nomor_rekening' => ['nullable', 'string'],
                'saldo_awal' => ['sometimes', 'numeric'],
                'tanggal_saldo_awal' => ['nullable', 'date'],
                'aktif' => ['sometimes', 'boolean'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data akun kas bank berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data akun kas bank.', $e);
        }
    }

    public function destroy(int $id_akun_kas_bank): JsonResponse
    {
        try {
            $item = AkunKasBank::query()->find($id_akun_kas_bank);
            if (!$item) {
                return $this->failure('Data akun kas bank tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data akun kas bank berhasil dihapus.', ['id_akun_kas_bank' => $id_akun_kas_bank]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data akun kas bank.', $e);
        }
    }


}
