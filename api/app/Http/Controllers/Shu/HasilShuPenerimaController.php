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
            $query = HasilShuPenerima::query()
                ->with(['detail.komponen', 'anggota'])
                ->orderBy('id_hasil_shu', 'asc');

            if ($request->filled('id_periode_shu')) {
                $query->where('id_periode_shu', $request->query('id_periode_shu'));
            }
            if ($request->filled('id_hasil_alokasi')) {
                $val = $request->query('id_hasil_alokasi');
                $query->where('id_periode_shu', $val);
            }
            if ($request->filled('id_anggota')) {
                $query->where('id_anggota', $request->query('id_anggota'));
            }

            // Jika dipanggil khusus untuk periode tertentu atau minta semua, kembalikan koleksi utuh
            if ($request->filled('id_periode_shu') || $request->filled('id_hasil_alokasi') || $request->boolean('all')) {
                $items = $query->get();
                return $this->success('Data hasil shu penerima berhasil diambil.', $items);
            }

            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);
            $items = $query->paginate($perPage);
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

    /**
     * GET /api/reports/shu/members?year=YYYY
     */
    public function memberDistributionReport(Request $request): JsonResponse
    {
        try {
            $year = (int) ($request->query('year') ?: date('Y'));
            $periode = \App\Models\Shu\PeriodeShu::where('tahun_buku', $year)->first();
            if (!$periode) {
                return $this->success('Laporan SHU anggota berhasil diambil.', []);
            }

            $items = HasilShuPenerima::query()
                ->with(['detail.komponen', 'anggota'])
                ->where('id_periode_shu', $periode->id_periode_shu)
                ->where('jenis_penerima', 'anggota')
                ->orderBy('id_hasil_shu')
                ->get()
                ->map(fn (HasilShuPenerima $r) => [
                    'memberId' => (string) $r->id_anggota,
                    'memberNumber' => (string) ($r->anggota?->nomor_anggota ?? ''),
                    'memberName' => $r->nama_penerima_snapshot,
                    'totalSavings' => $r->total_savings_snapshot,
                    'loanService' => $r->loan_service_snapshot,
                    'purchases' => $r->purchases_snapshot,
                    'grossShu' => (float) $r->nominal_shu_bruto,
                    'taxDeduction' => (float) $r->potongan_pajak,
                    'otherDeduction' => (float) $r->potongan_lain,
                    'netShu' => (float) $r->nominal_shu_bersih,
                    'paidAmount' => (float) $r->total_dibayar,
                    'paymentStatus' => $r->payment_status,
                ])
                ->values();

            return $this->success('Laporan SHU anggota berhasil diambil.', $items);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil laporan SHU anggota.', $e);
        }
    }


}
