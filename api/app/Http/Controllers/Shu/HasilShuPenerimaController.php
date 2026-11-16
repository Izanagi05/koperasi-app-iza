<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\HasilShuPenerima;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class HasilShuPenerimaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = HasilShuPenerima::query()->orderBy('id_hasil_shu', 'desc')->paginate($perPage);
            return $this->success('Data hasil shu penerima berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data hasil shu penerima.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_periode_shu' => ['required', 'integer', 'exists:periode_shu,id_periode_shu'],
                'id_anggota' => ['nullable', 'integer', 'exists:anggota,id_anggota', Rule::unique('hasil_shu_penerima', 'id_anggota')->where(fn ($query) => $query->where('id_periode_shu', ($uniqueValues['id_periode_shu'] ?? null)))],
                'id_pengguna' => ['nullable', 'integer', 'exists:users,id', Rule::unique('hasil_shu_penerima', 'id_pengguna')->where(fn ($query) => $query->where('id_periode_shu', ($uniqueValues['id_periode_shu'] ?? null)))],
                'jenis_penerima' => ['required', Rule::in(['anggota', 'pengurus', 'pengawas', 'karyawan', 'dana', 'pengurus_pengawas'])],
                'nama_penerima_snapshot' => ['required', 'string'],
                'nominal_shu_bruto' => ['sometimes', 'numeric'],
                'potongan_pajak' => ['sometimes', 'numeric'],
                'potongan_lain' => ['sometimes', 'numeric'],
                'nominal_shu_bersih' => ['sometimes', 'numeric'],
                'total_dibayar' => ['sometimes', 'numeric'],
                'status_pembayaran' => ['sometimes', Rule::in(['belum', 'sebagian', 'lunas'])],
            ]);
            $item = HasilShuPenerima::query()->create($validated);
            return $this->success('Data hasil shu penerima berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data hasil shu penerima.', $e);
        }
    }

    public function show(int $id_hasil_shu): JsonResponse
    {
        try {
            $item = HasilShuPenerima::query()->find($id_hasil_shu);
            if (!$item) {
                return $this->failure('Data hasil shu penerima tidak ditemukan.', null, 404);
            }
            return $this->success('Data hasil shu penerima berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail hasil shu penerima.', $e);
        }
    }

    public function update(Request $request, int $id_hasil_shu): JsonResponse
    {
        try {
            $item = HasilShuPenerima::query()->find($id_hasil_shu);
            if (!$item) {
                return $this->failure('Data hasil shu penerima tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_periode_shu' => ['sometimes', 'integer', 'exists:periode_shu,id_periode_shu'],
                'id_anggota' => ['nullable', 'integer', 'exists:anggota,id_anggota', Rule::unique('hasil_shu_penerima', 'id_anggota')->where(fn ($query) => $query->where('id_periode_shu', ($uniqueValues['id_periode_shu'] ?? null)))->ignore($id_hasil_shu, 'id_hasil_shu')],
                'id_pengguna' => ['nullable', 'integer', 'exists:users,id', Rule::unique('hasil_shu_penerima', 'id_pengguna')->where(fn ($query) => $query->where('id_periode_shu', ($uniqueValues['id_periode_shu'] ?? null)))->ignore($id_hasil_shu, 'id_hasil_shu')],
                'jenis_penerima' => ['sometimes', Rule::in(['anggota', 'pengurus', 'pengawas', 'karyawan', 'dana', 'pengurus_pengawas'])],
                'nama_penerima_snapshot' => ['sometimes', 'string'],
                'nominal_shu_bruto' => ['sometimes', 'numeric'],
                'potongan_pajak' => ['sometimes', 'numeric'],
                'potongan_lain' => ['sometimes', 'numeric'],
                'nominal_shu_bersih' => ['sometimes', 'numeric'],
                'total_dibayar' => ['sometimes', 'numeric'],
                'status_pembayaran' => ['sometimes', Rule::in(['belum', 'sebagian', 'lunas'])],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data hasil shu penerima berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data hasil shu penerima.', $e);
        }
    }

    public function destroy(int $id_hasil_shu): JsonResponse
    {
        try {
            $item = HasilShuPenerima::query()->find($id_hasil_shu);
            if (!$item) {
                return $this->failure('Data hasil shu penerima tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data hasil shu penerima berhasil dihapus.', ['id_hasil_shu' => $id_hasil_shu]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data hasil shu penerima.', $e);
        }
    }


}
