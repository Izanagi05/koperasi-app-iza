<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\KomponenSkemaShu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class KomponenSkemaShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = KomponenSkemaShu::query()->orderBy('id_komponen', 'desc')->paginate($perPage);
            return $this->success('Data komponen skema shu berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data komponen skema shu.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_skema_shu' => ['required', 'integer', 'exists:skema_shu,id_skema_shu'],
                'id_komponen_induk' => ['nullable', 'integer', 'exists:komponen_skema_shu,id_komponen'],
                'kode_komponen' => ['required', 'string', Rule::unique('komponen_skema_shu', 'kode_komponen')->where(fn ($query) => $query->where('id_skema_shu', ($uniqueValues['id_skema_shu'] ?? null)))],
                'nama_komponen' => ['required', 'string'],
                'persentase' => ['required', 'numeric'],
                'dasar_perhitungan' => ['required', Rule::in(['tetap', 'simpanan', 'pinjaman', 'jasa_pinjaman', 'pembelian', 'transaksi', 'per_peran'])],
                'jenis_penerima' => ['required', Rule::in(['anggota', 'pengurus', 'pengawas', 'karyawan', 'dana', 'pengurus_pengawas'])],
                'id_peran' => ['nullable', 'integer', 'exists:peran,id_peran'],
                'urutan' => ['sometimes', 'integer', 'min:0'],
            ]);
            $item = KomponenSkemaShu::query()->create($validated);
            return $this->success('Data komponen skema shu berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data komponen skema shu.', $e);
        }
    }

    public function show(int $id_komponen): JsonResponse
    {
        try {
            $item = KomponenSkemaShu::query()->find($id_komponen);
            if (!$item) {
                return $this->failure('Data komponen skema shu tidak ditemukan.', null, 404);
            }
            return $this->success('Data komponen skema shu berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail komponen skema shu.', $e);
        }
    }

    public function update(Request $request, int $id_komponen): JsonResponse
    {
        try {
            $item = KomponenSkemaShu::query()->find($id_komponen);
            if (!$item) {
                return $this->failure('Data komponen skema shu tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_skema_shu' => ['sometimes', 'integer', 'exists:skema_shu,id_skema_shu'],
                'id_komponen_induk' => ['nullable', 'integer', 'exists:komponen_skema_shu,id_komponen'],
                'kode_komponen' => ['sometimes', 'string', Rule::unique('komponen_skema_shu', 'kode_komponen')->where(fn ($query) => $query->where('id_skema_shu', ($uniqueValues['id_skema_shu'] ?? null)))->ignore($id_komponen, 'id_komponen')],
                'nama_komponen' => ['sometimes', 'string'],
                'persentase' => ['sometimes', 'numeric'],
                'dasar_perhitungan' => ['sometimes', Rule::in(['tetap', 'simpanan', 'pinjaman', 'jasa_pinjaman', 'pembelian', 'transaksi', 'per_peran'])],
                'jenis_penerima' => ['sometimes', Rule::in(['anggota', 'pengurus', 'pengawas', 'karyawan', 'dana', 'pengurus_pengawas'])],
                'id_peran' => ['nullable', 'integer', 'exists:peran,id_peran'],
                'urutan' => ['sometimes', 'integer', 'min:0'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data komponen skema shu berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data komponen skema shu.', $e);
        }
    }

    public function destroy(int $id_komponen): JsonResponse
    {
        try {
            $item = KomponenSkemaShu::query()->find($id_komponen);
            if (!$item) {
                return $this->failure('Data komponen skema shu tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data komponen skema shu berhasil dihapus.', ['id_komponen' => $id_komponen]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data komponen skema shu.', $e);
        }
    }


}
