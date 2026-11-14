<?php

namespace App\Http\Controllers\Keanggotaan;

use App\Http\Controllers\Controller;
use App\Models\Keanggotaan\Anggota;
use App\Models\Simpanan\JenisSimpanan;
use App\Models\Simpanan\Simpanan;
use App\Models\Simpanan\TransaksiSimpanan;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class AnggotaController extends Controller
{

public function index(Request $request): JsonResponse
{
    try {
        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

        $items = Anggota::query()
    ->with([
        'pengguna',
        'simpanan',
        'setoranAwalSp.simpanan.jenisSimpanan',
    ])
    ->withSum(['transaksiSimpanan as total_setor' => function ($query) {
        $query->where('jenis_transaksi', 'setor')
              ->where('status', 'diterima');
    }], 'nominal')
    ->withSum(['transaksiSimpanan as total_tarik' => function ($query) {
        $query->where('jenis_transaksi', 'tarik')
              ->where('status', 'diterima');
    }], 'nominal')
    ->orderBy('id_anggota', 'desc')
    ->paginate($perPage);
        $items->getCollection()->transform(function ($anggota) {
            $setor = $anggota->total_setor ?? 0;
            $tarik = $anggota->total_tarik ?? 0;
            $anggota->grand_total_simpanan = $setor - $tarik;
            unset($anggota->total_setor, $anggota->total_tarik);
            return $anggota;
        });

        return $this->success('Data anggota berhasil diambil.', $items);

    } catch (ValidationException $e) {
        return $this->failure('Validasi gagal.', $e->errors(), 422);
    } catch (Throwable $e) {
        return $this->exceptionResponse('Gagal mengambil data anggota.', $e);
    }
}

    /**
     * Terima pendaftaran online dan aktifkan anggota (Level 1).
     * Mencatat Simpanan Pokok awal Rp 100.000 dengan status diterima.
     */
    public function terimaDanAktifkan(Request $request, int $id_anggota): JsonResponse
    {
        try {
            $anggota = Anggota::query()->find($id_anggota);
            if (!$anggota) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }

            $validated = $request->validate([
                'nominal' => ['sometimes', 'numeric', 'min:100000'],
                'metode_pembayaran' => ['sometimes', 'string'],
                'bukti_pembayaran' => ['nullable', 'string'],
                'catatan' => ['nullable', 'string'],
            ]);

            $nominal = $validated['nominal'] ?? 100000;
            $metode = strtoupper($validated['metode_pembayaran'] ?? 'TUNAI');
            $currentUser = auth('api')->user();
            $adminId = $currentUser ? $currentUser->getKey() : ($anggota->id_pengguna ?? 1);

            $result = DB::transaction(function () use ($anggota, $nominal, $metode, $validated, $adminId) {
                $jenisPokok = JenisSimpanan::where('kode', 'POKOK')->first();
                if (!$jenisPokok) {
                    throw new \RuntimeException('Jenis simpanan POKOK tidak ditemukan.');
                }

                $simpanan = Simpanan::firstOrCreate(
                    [
                        'id_anggota' => $anggota->id_anggota,
                        'id_jenis_simpanan' => $jenisPokok->id_jenis_simpanan,
                    ],
                    [
                        'nomor_rekening_simpanan' => sprintf('SP-%04d', $anggota->id_anggota),
                        'target_simpanan' => 1000000,
                        'tanggal_dibuka' => now()->toDateString(),
                        'status' => 'aktif',
                    ]
                );

                $transaksi = TransaksiSimpanan::create([
                    'id_simpanan' => $simpanan->id_simpanan,
                    'id_anggota' => $anggota->id_anggota,
                    'nominal' => $nominal,
                    'tanggal_pembayaran' => now()->toDateString(),
                    'metode_pembayaran' => $metode,
                    'bukti_pembayaran' => $validated['bukti_pembayaran'] ?? null,
                    'status' => 'diterima',
                    'dicatat_oleh' => $adminId,
                    'catatan' => $validated['catatan'] ?? 'Setoran Simpanan Pokok Awal - Terima & Aktifkan Anggota',
                ]);

                try {
                    \App\Services\KeuanganService::recordSimpanan($transaksi, $adminId);
                } catch (\Throwable $e) {}

                $anggota->status_keanggotaan = 'aktif';
                $anggota->diaktifkan_pada = now();

                if (empty($anggota->nomor_anggota) || str_starts_with($anggota->nomor_anggota, 'REG-')) {
                    $anggota->nomor_anggota = 'ANG-' . now()->format('Ym') . '-' . str_pad((string) $anggota->id_anggota, 4, '0', STR_PAD_LEFT);
                }

                $anggota->save();

                return $anggota;
            });

            return $this->success('Anggota berhasil diverifikasi dan diaktifkan (Level 1).', $result->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengaktifkan anggota.', $e);
        }
    }

    /**
     * Tambah Anggota Manual (Flow Offline Walk-in ke Kantor).
     * Menerima KTP dan Rp 100.000 tunai langsung di kantor, bypass ke status aktif (Level 1).
     */
    public function tambahAnggotaManual(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'nama_lengkap' => ['required', 'string'],
                'nik' => ['required', 'string', 'max:32', Rule::unique('anggota', 'nik')],
                'foto_ktp' => ['nullable', 'string'],
                'tempat_lahir' => ['nullable', 'string'],
                'tanggal_lahir' => ['nullable', 'date'],
                'jenis_kelamin' => ['nullable', 'string', 'max:30'],
                'alamat' => ['nullable', 'string'],
                'nomor_telepon' => ['required', 'string', 'max:30'],
                'email' => ['nullable', 'string', 'email', 'max:255', Rule::unique('users', 'email')],
                'pekerjaan' => ['nullable', 'string'],
                'nama_perusahaan' => ['nullable', 'string'],
                'setoran_awal_tunai' => ['sometimes', 'boolean'],
            ]);

            $currentUser = auth('api')->user();
            $adminId = $currentUser ? $currentUser->getKey() : 1;

            $result = DB::transaction(function () use ($validated, $adminId) {
                $setoranAwal = $validated['setoran_awal_tunai'] ?? true;

                $email = $validated['email'] ?? ('anggota.' . $validated['nik'] . '@koperasi.local');

                $tgl = !empty($validated['tanggal_lahir']) ? date('dmY', strtotime($validated['tanggal_lahir'])) : '123456';
                $defaultPassword = 'Kop' . $tgl;

                $user = User::query()->create([
                    'name' => $validated['nama_lengkap'],
                    'email' => $email,
                    'password' => bcrypt($defaultPassword),
                    'status' => 'aktif',
                    'id_peran' => 2,
                ]);

                $nomorAnggota = 'ANG-' . now()->format('Ym') . '-' . str_pad((string) $user->id, 4, '0', STR_PAD_LEFT);
                $nomorRegister = 'REG-' . now()->format('Ym') . '-' . str_pad((string) $user->id, 4, '0', STR_PAD_LEFT);

                $status = $setoranAwal ? 'aktif' : 'pending';

                $anggota = Anggota::query()->create([
                    'id_pengguna' => $user->id,
                    'nomor_anggota' => $nomorAnggota,
                    'nomor_register' => $nomorRegister,
                    'nama_lengkap' => $validated['nama_lengkap'],
                    'nik' => $validated['nik'],
                    'foto_ktp' => $validated['foto_ktp'] ?? null,
                    'tempat_lahir' => $validated['tempat_lahir'] ?? null,
                    'tanggal_lahir' => $validated['tanggal_lahir'] ?? null,
                    'jenis_kelamin' => $validated['jenis_kelamin'] ?? 'Laki-laki',
                    'alamat' => $validated['alamat'] ?? null,
                    'nomor_telepon' => $validated['nomor_telepon'],
                    'email' => $email,
                    'pekerjaan' => $validated['pekerjaan'] ?? null,
                    'nama_perusahaan' => $validated['nama_perusahaan'] ?? null,
                    'status_keanggotaan' => $status,
                    'diaktifkan_pada' => $setoranAwal ? now() : null,
                ]);

                if ($setoranAwal) {
                    $jenisPokok = JenisSimpanan::where('kode', 'POKOK')->first();
                    if ($jenisPokok) {
                        $simpanan = Simpanan::create([
                            'id_anggota' => $anggota->id_anggota,
                            'id_jenis_simpanan' => $jenisPokok->id_jenis_simpanan,
                            'nomor_rekening_simpanan' => sprintf('SP-%04d', $anggota->id_anggota),
                            'target_simpanan' => 1000000,
                            'tanggal_dibuka' => now()->toDateString(),
                            'status' => 'aktif',
                        ]);

                        $transaksi = TransaksiSimpanan::create([
                            'id_simpanan' => $simpanan->id_simpanan,
                            'id_anggota' => $anggota->id_anggota,
                            'nominal' => 100000,
                            'tanggal_pembayaran' => now()->toDateString(),
                            'metode_pembayaran' => 'TUNAI',
                            'status' => 'diterima',
                            'dicatat_oleh' => $adminId,
                            'catatan' => 'Setoran Simpanan Pokok Awal (Walk-in)',
                        ]);

                        try {
                            \App\Services\KeuanganService::recordSimpanan($transaksi, $adminId);
                        } catch (\Throwable $e) {}
                    }
                }

                return [
                    'anggota' => $anggota->fresh(),
                    'user' => [
                        'email' => $email,
                        'default_password' => $defaultPassword,
                    ]
                ];
            });

            return $this->success('Anggota berhasil didaftarkan secara manual (Walk-in).', $result, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan anggota secara manual.', $e);
        }
    }
public function verifikasiOlehSekretaris(Request $request): JsonResponse
{
    try {
        $validated = $request->validate([
            'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota']
        ]);
        $anggota = Anggota::query()->find($validated['id_anggota']);
        if (!$anggota) {
            return $this->failure('Data anggota tidak ditemukan.', null, 404);
        }
        $user = User::query()->find($anggota->id_pengguna);
        if (!$user) {
            return $this->failure('Data pengguna anggota tidak ditemukan.', null, 404);
        }
        \DB::transaction(function () use ($anggota, $user) {
            $user->id_peran = 3;
            $user->save();
            $anggota->status_keanggotaan = 'menunggu_sp';
            $anggota->save();
        });
        return $this->success(
            'Verifikasi berhasil. Peran pengguna diubah menjadi anggota dan status keanggotaan menjadi menunggu SP.',
            $anggota->fresh(['pengguna'])
        );
    } catch (ValidationException $e) {
        return $this->failure('Validasi gagal.', $e->errors(), 422);
    } catch (Throwable $e) {
        return $this->exceptionResponse('Gagal memverifikasi anggota.', $e);
    }
}

public function store(Request $request): JsonResponse
{
    try {
        $validated = $request->validate([
            'nomor_anggota' => [
                'required',
                'string',
                Rule::unique('anggota', 'nomor_anggota'),
            ],
            'nama_lengkap' => ['required', 'string'],
            'nik' => [
                'required',
                'string',
                'max:32',
                Rule::unique('anggota', 'nik'),
            ],
            'foto_ktp' => ['nullable', 'string'],
            'tempat_lahir' => ['required', 'string'],
            'tanggal_lahir' => ['required', 'date'],
            'jenis_kelamin' => ['required', 'string', 'max:30'],
            'alamat' => ['required', 'string'],
            'nomor_telepon' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'string', 'email', 'max:255'],
            'pekerjaan' => ['nullable', 'string'],
            'nama_perusahaan' => ['nullable', 'string'],
            'jabatan' => ['nullable', 'string'],
            'alamat_pekerjaan' => ['nullable', 'string'],
            'status_keanggotaan' => ['sometimes', 'string'],
            'diaktifkan_pada' => ['nullable', 'date'],

            // Akun pengguna
            'nama' => ['required', 'string'],
            'email_pengguna' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $item = DB::transaction(function () use ($validated) {
            // Pisahkan data akun pengguna.
            $dataPengguna = [
                'name' => $validated['nama'],
                'email' => $validated['email_pengguna'],
                'password' => bcrypt($validated['password']),
                'status' => 'aktif',
                'id_peran' => 2,
            ];

            $user = User::query()->create($dataPengguna);

            // Pisahkan data anggota.
            unset(
                $validated['nama'],
                $validated['email_pengguna'],
                $validated['password']
            );

            $validated['id_pengguna'] = $user->id;
            $validated['status_keanggotaan'] = 'menunggu_verifikasi';
            $validated['diaktifkan_pada'] = null;

            return Anggota::query()->create($validated);
        });

        $item->load('pengguna');

        return $this->success(
            'Data anggota berhasil ditambahkan.',
            $item,
            201
        );
    } catch (ValidationException $e) {
        return $this->failure(
            'Validasi gagal.',
            $e->errors(),
            422
        );
    } catch (Throwable $e) {
        return $this->exceptionResponse(
            'Gagal menambahkan data anggota.',
            $e
        );
    }
}


public function tambahAnggotaLama(Request $request): JsonResponse
{
    try {
        $validated = $request->validate([
            'id_pengguna' => [
                'nullable',
                'integer',
                'exists:users,id',
                Rule::unique('anggota', 'id_pengguna'),
            ],
            'nomor_anggota' => [
                'required',
                'string',
                Rule::unique('anggota', 'nomor_anggota'),
            ],
            'nama_lengkap' => ['required', 'string'],
            'nik' => [
                'required',
                'string',
                'max:32',
                Rule::unique('anggota', 'nik'),
            ],
            'foto_ktp' => ['nullable', 'string'],
            'tempat_lahir' => ['required', 'string'],
            'tanggal_lahir' => ['required', 'date'],
            'jenis_kelamin' => ['required', 'string', 'max:30'],
            'alamat' => ['required', 'string'],
            'nomor_telepon' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'string', 'email', 'max:255'],
            'pekerjaan' => ['nullable', 'string'],
            'nama_perusahaan' => ['nullable', 'string'],
            'jabatan' => ['nullable', 'string'],
            'alamat_pekerjaan' => ['nullable', 'string'],
            'status_keanggotaan' => ['sometimes', 'string'],
            'diaktifkan_pada' => ['nullable', 'date'],

            // Akun pengguna (opsional)
            'akun' => ['sometimes', 'nullable', 'array'],
            'akun.nama' => ['required_with:akun', 'string'],
            'akun.email' => [
                'required_with:akun',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],
            'akun.password' => [
                'required_with:akun',
                'string',
                'min:8',
            ],

            // Data simpanan
            'simpanan' => [
                'required',
                'array',
                'min:1',
                'max:3',
            ],
            'simpanan.*' => ['required', 'array'],
            'simpanan.*.id_jenis_simpanan' => [
                'required',
                'integer',
                'distinct',
                Rule::exists(
                    'jenis_simpanan',
                    'id_jenis_simpanan'
                )->where('status_aktif', true),
            ],
            'simpanan.*.nominal' => [
                'required',
                'numeric',
                'min:0.01',
            ],
            'simpanan.*.tanggal_pembayaran' => [
                'required',
                'date',
            ],
            'simpanan.*.metode_pembayaran' => [
                'sometimes',
                'nullable',
                'string',
                'max:50',
            ],
            'simpanan.*.periode' => [
                'nullable',
                'date_format:Y-m',
            ],
            'simpanan.*.target_simpanan' => [
                'nullable',
                'numeric',
                'min:0',
            ],
            'simpanan.*.catatan' => [
                'nullable',
                'string',
            ],
        ]);

        $result = DB::transaction(function () use ($validated) {

            // Pisahkan data simpanan dan akun.
            $simpananInputs = $validated['simpanan'];
            $dataAkun = $validated['akun'] ?? null;

            unset(
                $validated['simpanan'],
                $validated['akun']
            );

            // Tidak boleh membuat akun baru sekaligus
            // menggunakan akun pengguna yang sudah ada.
            if ($dataAkun && !empty($validated['id_pengguna'])) {
                throw ValidationException::withMessages([
                    'akun' => [
                        'Pilih pembuatan akun baru atau gunakan akun yang sudah ada.',
                    ],
                ]);
            }

            // 1. Buat akun pengguna jika diminta.
            if ($dataAkun) {
                $user = User::query()->create([
                    'name' => $dataAkun['nama'],
                    'email' => $dataAkun['email'],
                    'password' => bcrypt($dataAkun['password']),
                    'status' => 'aktif',
                    'id_peran' => 3,
                ]);

                $validated['id_pengguna'] = $user->id;

                // Gunakan email akun jika email anggota kosong.
                $validated['email'] = $validated['email']
                    ?? $dataAkun['email'];
            }

            // 2. Tentukan status keanggotaan.
            $validated['status_keanggotaan'] =
                $validated['status_keanggotaan'] ?? 'aktif';

            if (
                $validated['status_keanggotaan'] === 'aktif' &&
                empty($validated['diaktifkan_pada'])
            ) {
                $validated['diaktifkan_pada'] = now();
            }

            // 3. Buat anggota.
            $item = Anggota::query()->create($validated);

            // 4. Ambil semua jenis simpanan.
            $jenisIds = collect($simpananInputs)
                ->pluck('id_jenis_simpanan')
                ->map(fn ($id) => (int) $id)
                ->all();

            $jenisSimpanan = JenisSimpanan::query()
                ->whereIn('id_jenis_simpanan', $jenisIds)
                ->where('status_aktif', true)
                ->get()
                ->keyBy('id_jenis_simpanan');

            if ($jenisSimpanan->count() !== count($simpananInputs)) {
                throw ValidationException::withMessages([
                    'simpanan' => [
                        'Terdapat jenis simpanan yang tidak ditemukan atau tidak aktif.',
                    ],
                ]);
            }

            // 5. Simpanan Pokok wajib disertakan.
            $hasPokok = $jenisSimpanan->contains(
                fn ($jenis) => strtoupper($jenis->kode) === 'POKOK'
            );

            if (!$hasPokok) {
                throw ValidationException::withMessages([
                    'simpanan' => [
                        'Simpanan Pokok wajib disertakan untuk anggota lama.',
                    ],
                ]);
            }

            $jumlahSimpanan = 0;
            $jumlahTransaksi = 0;

            // Gunakan ID admin yang sedang login.
             $user = auth('api')->user();

            if (!$user instanceof User) {
                return $this->failure(
                    'Anda belum login atau sesi tidak valid.',
                    null,
                    401
                );
            }

            $anggota = $user->anggota;
            $recorderId = $anggota->id_anggota;

            // 6. Buat rekening dan transaksi simpanan.
            foreach ($simpananInputs as $input) {
                $jenis = $jenisSimpanan->get(
                    (int) $input['id_jenis_simpanan']
                );

                if (!$jenis) {
                    throw ValidationException::withMessages([
                        'simpanan' => [
                            'Jenis simpanan tidak ditemukan atau tidak aktif.',
                        ],
                    ]);
                }

                // Buat rekening simpanan.
                $rekening = Simpanan::query()->create([
                    'id_anggota' => $item->id_anggota,
                    'id_jenis_simpanan' => $jenis->id_jenis_simpanan,
                    'nomor_rekening_simpanan' => sprintf(
                        'SMP-%04d-%02d',
                        $item->id_anggota,
                        $jenis->id_jenis_simpanan
                    ),
                    'target_simpanan' => $input['target_simpanan'] ?? null,
                    'tanggal_dibuka' => $input['tanggal_pembayaran'],
                    'status' => 'aktif',
                ]);

                $jumlahSimpanan++;

                // Buat transaksi saldo awal.
                TransaksiSimpanan::query()->create([
                    'id_simpanan' => $rekening->id_simpanan,
                    'id_anggota' => $item->id_anggota,
                    'nominal' => $input['nominal'],
                    'tanggal_pembayaran' => $input['tanggal_pembayaran'],
                    'metode_pembayaran' => $input['metode_pembayaran'] ?? 'migrasi',
                    'periode' => $input['periode'] ?? null,
                    'status' => 'diterima',
                    'id_transaksi_keuangan' => null,
                    'dicatat_oleh' => $recorderId,
                    'catatan' => $input['catatan']
                        ?? 'Pencatatan saldo awal anggota lama.',
                ]);

                $jumlahTransaksi++;
            }

            return [
                'anggota' => $item,
                'jumlah_simpanan' => $jumlahSimpanan,
                'jumlah_transaksi' => $jumlahTransaksi,
            ];
        });

        // 7. Ambil object anggota.
        $item = $result['anggota'];

        // 8. Load relasi.
        $item->load([
            'pengguna',
            'simpanan.jenisSimpanan',
            'simpanan.transaksi',
        ]);

        // 9. Response.
        return $this->success(
            'Data anggota lama berhasil ditambahkan.',
            [
                'anggota' => $item,
                'jumlah_simpanan' => $result['jumlah_simpanan'],
                'jumlah_transaksi' => $result['jumlah_transaksi'],
            ],
            201
        );

    } catch (ValidationException $e) {
        return $this->failure(
            'Validasi gagal.',
            $e->errors(),
            422
        );
    } catch (Throwable $e) {
        return $this->exceptionResponse(
            'Gagal menambahkan data anggota lama.',
            $e
        );
    }
}

    public function show(int $id_anggota): JsonResponse
    {
        try {
            $item = Anggota::query()->find($id_anggota);
            if (!$item) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }
            return $this->success('Data anggota berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail anggota.', $e);
        }
    }

    public function update(Request $request): JsonResponse
    {
        try {
            // $item = Anggota::query()->find($id_anggota);
            // if (!$item) {
            //     return $this->failure('Data anggota tidak ditemukan.', null, 404);
            // }
            $validated = $request->validate([
                 'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
                'id_pengguna' => ['nullable', 'integer', 'exists:users,id', Rule::unique('anggota', 'id_pengguna')->ignore($id_anggota, 'id_anggota')],
                'nomor_anggota' => ['sometimes', 'string', Rule::unique('anggota', 'nomor_anggota')->ignore($id_anggota, 'id_anggota')],
                'nama_lengkap' => ['sometimes', 'string'],
                'nik' => ['sometimes', 'string', 'max:32', Rule::unique('anggota', 'nik')->ignore($id_anggota, 'id_anggota')],
                'foto_ktp' => ['nullable', 'string'],
                'tempat_lahir' => ['required', 'string'],
                'tanggal_lahir' => ['required', 'date'],
                'jenis_kelamin' => ['required', 'string', 'max:30'],
                'alamat' => ['required', 'string'],
                'nomor_telepon' => ['required', 'string', 'max:30'],
                'email' => ['nullable', 'string', 'email'],
                'pekerjaan' => ['nullable', 'string'],
                'nama_perusahaan' => ['nullable', 'string'],
                'jabatan' => ['nullable', 'string'],
                'alamat_pekerjaan' => ['nullable', 'string'],
                'status_keanggotaan' => ['sometimes', 'string'],
                'diaktifkan_pada' => ['nullable', 'date'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data anggota berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data anggota.', $e);
        }
    }

    public function destroy(int $id_anggota): JsonResponse
    {
        try {
            $item = Anggota::query()->find($id_anggota);
            if (!$item) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data anggota berhasil dihapus.', ['id_anggota' => $id_anggota]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data anggota.', $e);
        }
    }


}
