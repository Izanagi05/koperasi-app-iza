<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\DetailHasilShu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class DetailHasilShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = DetailHasilShu::query()->orderBy('id_detail_hasil', 'desc')->paginate($perPage);
            return $this->success('Data detail hasil shu berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data detail hasil shu.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_hasil_shu' => ['required', 'integer', 'exists:hasil_shu_penerima,id_hasil_shu'],
                'id_komponen' => ['required', 'integer', 'exists:komponen_skema_shu,id_komponen', Rule::unique('detail_hasil_shu', 'id_komponen')->where(fn ($query) => $query->where('id_hasil_shu', ($uniqueValues['id_hasil_shu'] ?? null)))],
                'nilai_basis_penerima' => ['required', 'numeric'],
                'total_basis_komponen' => ['required', 'numeric'],
                'nominal_shu' => ['required', 'numeric'],
            ]);
            $item = DetailHasilShu::query()->create($validated);
            return $this->success('Data detail hasil shu berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data detail hasil shu.', $e);
        }
    }

    public function show(int $id_detail_hasil): JsonResponse
    {
        try {
            $item = DetailHasilShu::query()->find($id_detail_hasil);
            if (!$item) {
                return $this->failure('Data detail hasil shu tidak ditemukan.', null, 404);
            }
            return $this->success('Data detail hasil shu berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail detail hasil shu.', $e);
        }
    }

    public function update(Request $request, int $id_detail_hasil): JsonResponse
    {
        try {
            $item = DetailHasilShu::query()->find($id_detail_hasil);
            if (!$item) {
                return $this->failure('Data detail hasil shu tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_hasil_shu' => ['sometimes', 'integer', 'exists:hasil_shu_penerima,id_hasil_shu'],
                'id_komponen' => ['sometimes', 'integer', 'exists:komponen_skema_shu,id_komponen', Rule::unique('detail_hasil_shu', 'id_komponen')->where(fn ($query) => $query->where('id_hasil_shu', ($uniqueValues['id_hasil_shu'] ?? null)))->ignore($id_detail_hasil, 'id_detail_hasil')],
                'nilai_basis_penerima' => ['sometimes', 'numeric'],
                'total_basis_komponen' => ['sometimes', 'numeric'],
                'nominal_shu' => ['sometimes', 'numeric'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data detail hasil shu berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data detail hasil shu.', $e);
        }
    }

    public function destroy(int $id_detail_hasil): JsonResponse
    {
        try {
            $item = DetailHasilShu::query()->find($id_detail_hasil);
            if (!$item) {
                return $this->failure('Data detail hasil shu tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data detail hasil shu berhasil dihapus.', ['id_detail_hasil' => $id_detail_hasil]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data detail hasil shu.', $e);
        }
    }


}
