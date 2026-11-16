<?php

namespace App\Http\Controllers\Aset;

use App\Http\Controllers\Controller;
use App\Models\Aset\PenyusutanAset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PenyusutanAsetController extends Controller
{
    public function hitungTahunan(Request $request): JsonResponse
    {
        try {
            $tahunBuku = (int) $request->input('tahun_buku', $request->input('tahun', date('Y')));
            $results = \App\Services\KeuanganService::processPenyusutanTahunan($tahunBuku);
            return $this->success("Perhitungan penyusutan aset tahun buku {$tahunBuku} berhasil diproses.", $results);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memproses perhitungan penyusutan aset.', $e);
        }
    }

    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 100), 1), 200);
            $query = PenyusutanAset::query()->with('aset')->orderBy('tahun_buku', 'desc')->orderBy('id_aset', 'asc');
            if ($request->filled('accountingPeriodId')) {
                $pid = (string) $request->query('accountingPeriodId');
                $period = \Illuminate\Support\Facades\DB::table('periode_akuntansi')->where('id', is_numeric($pid) ? (int) $pid : -1)->first();
                if ($period) {
                    $yr = (int) substr((string) $period->tanggal_mulai, 0, 4);
                    $query->where('tahun_buku', $yr);
                } elseif (preg_match('/\d{4}/', $pid, $m)) {
                    $query->where('tahun_buku', (int) $m[0]);
                }
            }
            $items = $query->paginate($perPage);
            return $this->success('Data penyusutan aset berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data penyusutan aset.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            // Jika request berupa kalkulasi batch penyusutan untuk periode tertentu
            if ($request->has('accountingPeriodId') || $request->has('tahun') || !$request->filled('id_aset')) {
                $tahunBuku = (int) $request->input('tahun_buku', $request->input('tahun', 0));
                if (!$tahunBuku && $request->filled('accountingPeriodId')) {
                    $pid = (string) $request->input('accountingPeriodId');
                    $period = \Illuminate\Support\Facades\DB::table('periode_akuntansi')->where('id', is_numeric($pid) ? (int) $pid : -1)->first();
                    if ($period) {
                        $tahunBuku = (int) substr((string) $period->tanggal_mulai, 0, 4);
                    } elseif (preg_match('/\d{4}/', $pid, $m)) {
                        $tahunBuku = (int) $m[0];
                    }
                }
                if ($tahunBuku <= 0) {
                    $tahunBuku = (int) date('Y');
                }
                $results = \App\Services\KeuanganService::processPenyusutanTahunan($tahunBuku);
                return $this->success("Perhitungan penyusutan aset tahun buku {$tahunBuku} berhasil diproses.", $results, 201);
            }

            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_aset' => ['required', 'integer', 'exists:inventaris_aset,id_aset'],
                'tahun_buku' => ['required', 'integer', 'min:0', Rule::unique('penyusutan_aset', 'tahun_buku')->where(fn ($query) => $query->where('id_aset', ($uniqueValues['id_aset'] ?? null)))],
                'beban_penyusutan' => ['required', 'numeric'],
                'akumulasi_akhir' => ['required', 'numeric'],
                'nilai_buku_akhir' => ['required', 'numeric'],
            ]);
            $item = PenyusutanAset::query()->create($validated);
            return $this->success('Data penyusutan aset berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data penyusutan aset.', $e);
        }
    }

    public function show(int $id_penyusutan_aset): JsonResponse
    {
        try {
            $item = PenyusutanAset::query()->find($id_penyusutan_aset);
            if (!$item) {
                return $this->failure('Data penyusutan aset tidak ditemukan.', null, 404);
            }
            return $this->success('Data penyusutan aset berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail penyusutan aset.', $e);
        }
    }

    public function update(Request $request, int $id_penyusutan_aset): JsonResponse
    {
        try {
            $item = PenyusutanAset::query()->find($id_penyusutan_aset);
            if (!$item) {
                return $this->failure('Data penyusutan aset tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_aset' => ['sometimes', 'integer', 'exists:inventaris_aset,id_aset'],
                'tahun_buku' => ['sometimes', 'integer', 'min:0', Rule::unique('penyusutan_aset', 'tahun_buku')->where(fn ($query) => $query->where('id_aset', ($uniqueValues['id_aset'] ?? null)))->ignore($id_penyusutan_aset, 'id_penyusutan_aset')],
                'beban_penyusutan' => ['sometimes', 'numeric'],
                'akumulasi_akhir' => ['sometimes', 'numeric'],
                'nilai_buku_akhir' => ['sometimes', 'numeric'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data penyusutan aset berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data penyusutan aset.', $e);
        }
    }

    public function destroy(int $id_penyusutan_aset): JsonResponse
    {
        try {
            $item = PenyusutanAset::query()->find($id_penyusutan_aset);
            if (!$item) {
                return $this->failure('Data penyusutan aset tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data penyusutan aset berhasil dihapus.', ['id_penyusutan_aset' => $id_penyusutan_aset]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data penyusutan aset.', $e);
        }
    }


}
