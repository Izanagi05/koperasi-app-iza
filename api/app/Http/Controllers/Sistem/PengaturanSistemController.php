<?php

namespace App\Http\Controllers\Sistem;

use App\Http\Controllers\Controller;
use App\Models\Sistem\PengaturanSistem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PengaturanSistemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PengaturanSistem::query()->orderBy('id_pengaturan', 'desc')->paginate($perPage);
            return $this->success('Data pengaturan sistem berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pengaturan sistem.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'kunci_pengaturan' => ['required', 'string', Rule::unique('pengaturan_sistem', 'kunci_pengaturan')],
                'nilai_pengaturan' => ['nullable', 'string'],
                'tipe_nilai' => ['sometimes', 'string'],
                'deskripsi' => ['nullable', 'string'],
                'diperbarui_oleh' => ['nullable', 'integer', 'exists:users,id'],
            ]);
            $item = PengaturanSistem::query()->create($validated);
            return $this->success('Data pengaturan sistem berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pengaturan sistem.', $e);
        }
    }

    public function show(int $id_pengaturan): JsonResponse
    {
        try {
            $item = PengaturanSistem::query()->find($id_pengaturan);
            if (!$item) {
                return $this->failure('Data pengaturan sistem tidak ditemukan.', null, 404);
            }
            return $this->success('Data pengaturan sistem berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pengaturan sistem.', $e);
        }
    }

    public function update(Request $request, int $id_pengaturan): JsonResponse
    {
        try {
            $item = PengaturanSistem::query()->find($id_pengaturan);
            if (!$item) {
                return $this->failure('Data pengaturan sistem tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'kunci_pengaturan' => ['sometimes', 'string', Rule::unique('pengaturan_sistem', 'kunci_pengaturan')->ignore($id_pengaturan, 'id_pengaturan')],
                'nilai_pengaturan' => ['nullable'],
                'tipe_nilai' => ['sometimes', 'string'],
                'deskripsi' => ['nullable', 'string'],
                'diperbarui_oleh' => ['nullable', 'integer', 'exists:users,id'],
            ]);

            $currentUser = $request->user('api');
            if ($currentUser && empty($validated['diperbarui_oleh'])) {
                $validated['diperbarui_oleh'] = $currentUser->id;
            }

            if (isset($validated['nilai_pengaturan']) && is_array($validated['nilai_pengaturan'])) {
                $validated['nilai_pengaturan'] = json_encode($validated['nilai_pengaturan'], JSON_UNESCAPED_UNICODE);
            } elseif (isset($validated['nilai_pengaturan']) && is_bool($validated['nilai_pengaturan'])) {
                $validated['nilai_pengaturan'] = $validated['nilai_pengaturan'] ? 'true' : 'false';
            }

            $item->fill($validated);
            $item->save();

            // Clear cache leveling jika aturan_level_simpanan berubah
            if ($item->kunci_pengaturan === 'aturan_level_simpanan') {
                \App\Models\Keanggotaan\Anggota::clearLevelRulesCache();
            }

            return $this->success('Data pengaturan sistem berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pengaturan sistem.', $e);
        }
    }

    /**
     * Batch update beberapa pengaturan sekaligus
     */
    public function batchUpdate(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'settings' => ['required', 'array'],
                'settings.*.kunci_pengaturan' => ['required', 'string'],
                'settings.*.nilai_pengaturan' => ['nullable'],
                'settings.*.tipe_nilai' => ['nullable', 'string'],
                'settings.*.deskripsi' => ['nullable', 'string'],
            ]);

            $currentUser = $request->user('api');
            $userId = $currentUser ? $currentUser->id : 1;

            $updatedItems = [];

            \Illuminate\Support\Facades\DB::transaction(function () use ($validated, $userId, &$updatedItems) {
                foreach ($validated['settings'] as $entry) {
                    $key = $entry['kunci_pengaturan'];
                    $rawVal = $entry['nilai_pengaturan'] ?? null;
                    if (is_array($rawVal)) {
                        $valStr = json_encode($rawVal, JSON_UNESCAPED_UNICODE);
                    } elseif (is_bool($rawVal)) {
                        $valStr = $rawVal ? 'true' : 'false';
                    } else {
                        $valStr = $rawVal !== null ? (string) $rawVal : null;
                    }

                    $setting = PengaturanSistem::firstOrNew(['kunci_pengaturan' => $key]);
                    $setting->nilai_pengaturan = $valStr;
                    if (!empty($entry['tipe_nilai'])) {
                        $setting->tipe_nilai = $entry['tipe_nilai'];
                    }
                    if (!empty($entry['deskripsi'])) {
                        $setting->deskripsi = $entry['deskripsi'];
                    }
                    $setting->diperbarui_oleh = $userId;
                    $setting->save();

                    $updatedItems[] = $setting;
                }
            });

            \App\Models\Keanggotaan\Anggota::clearLevelRulesCache();

            return $this->success('Seluruh pengaturan sistem berhasil disimpan.', $updatedItems);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui pengaturan sistem secara massal.', $e);
        }
    }

    /**
     * Ambil pengaturan berdasarkan kunci
     */
    public function getByKey(string $key): JsonResponse
    {
        try {
            $item = PengaturanSistem::query()->where('kunci_pengaturan', $key)->first();
            if (!$item) {
                return $this->failure("Pengaturan {$key} tidak ditemukan.", null, 404);
            }
            return $this->success("Data pengaturan {$key} berhasil diambil.", $item);
        } catch (Throwable $e) {
            return $this->exceptionResponse("Gagal mengambil pengaturan {$key}.", $e);
        }
    }

    public function destroy(int $id_pengaturan): JsonResponse
    {
        try {
            $item = PengaturanSistem::query()->find($id_pengaturan);
            if (!$item) {
                return $this->failure('Data pengaturan sistem tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data pengaturan sistem berhasil dihapus.', ['id_pengaturan' => $id_pengaturan]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pengaturan sistem.', $e);
        }
    }


}
