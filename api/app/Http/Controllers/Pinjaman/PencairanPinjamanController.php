<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\PencairanPinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PencairanPinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PencairanPinjaman::query()->orderBy('id_pencairan', 'desc')->paginate($perPage);
            return $this->success('Data pencairan pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pencairan pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_pinjaman' => ['required', 'integer', 'exists:pinjaman,id_pinjaman'],
                'nominal' => ['required', 'numeric'],
                'tanggal_pencairan' => ['required', 'date'],
                'metode_pembayaran' => ['required', 'string'],
                'nomor_referensi' => ['nullable', 'string'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pencairan_pinjaman', 'id_transaksi_keuangan')],
                'diproses_oleh' => ['required', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item = PencairanPinjaman::query()->create($validated);
            return $this->success('Data pencairan pinjaman berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pencairan pinjaman.', $e);
        }
    }

    public function show(int $id_pencairan): JsonResponse
    {
        try {
            $item = PencairanPinjaman::query()->find($id_pencairan);
            if (!$item) {
                return $this->failure('Data pencairan pinjaman tidak ditemukan.', null, 404);
            }
            return $this->success('Data pencairan pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pencairan pinjaman.', $e);
        }
    }

    public function update(Request $request, int $id_pencairan): JsonResponse
    {
        try {
            $item = PencairanPinjaman::query()->find($id_pencairan);
            if (!$item) {
                return $this->failure('Data pencairan pinjaman tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_pinjaman' => ['sometimes', 'integer', 'exists:pinjaman,id_pinjaman'],
                'nominal' => ['sometimes', 'numeric'],
                'tanggal_pencairan' => ['sometimes', 'date'],
                'metode_pembayaran' => ['sometimes', 'string'],
                'nomor_referensi' => ['nullable', 'string'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pencairan_pinjaman', 'id_transaksi_keuangan')->ignore($id_pencairan, 'id_pencairan')],
                'diproses_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data pencairan pinjaman berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pencairan pinjaman.', $e);
        }
    }

    public function destroy(int $id_pencairan): JsonResponse
    {
        try {
            $item = PencairanPinjaman::query()->find($id_pencairan);
            if (!$item) {
                return $this->failure('Data pencairan pinjaman tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data pencairan pinjaman berhasil dihapus.', ['id_pencairan' => $id_pencairan]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pencairan pinjaman.', $e);
        }
    }


}
