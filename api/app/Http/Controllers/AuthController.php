<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Keanggotaan\Anggota;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthController extends Controller
{
    /**
     * LOGIN
     *
     * Identifier dapat berupa email, NIK, atau nomor anggota.
     * Menghasilkan JWT menggunakan guard api.
     */
    public function login(Request $request): JsonResponse
    {
        try {
            $identifier = $request->input('login')
                ?: $request->input('identifier')
                ?: $request->input('username')
                ?: $request->input('email');

            $request->merge([
                'login' => $identifier,
            ]);

            $validated = $request->validate([
                'login' => ['required', 'string', 'max:255'],
                'password' => ['required', 'string', 'max:255'],
            ]);

            $login = trim($validated['login']);

            // 1. Cari berdasarkan email.
            $user = User::query()
                ->where('email', $login)
                ->first();

            // 2. Cari berdasarkan NIK atau nomor anggota.
            if (!$user) {
                $anggota = Anggota::query()
                    ->where(function ($query) use ($login) {
                        $query->where('nik', $login)
                            ->orWhere('nomor_anggota', $login);
                    })
                    ->first();

                if ($anggota && $anggota->id_pengguna) {
                    $user = User::query()
                        ->find($anggota->id_pengguna);
                }
            }

            // Gunakan pesan umum untuk menghindari kebocoran
            // informasi tentang akun yang terdaftar.
            if (
                !$user ||
                !Hash::check(
                    $validated['password'],
                    $user->getAuthPassword()
                )
            ) {
                return $this->failure(
                    'Email, NIK, nomor anggota, atau password salah.',
                    null,
                    401
                );
            }

            if ($this->isAccountDisabled($user)) {
                return $this->failure(
                    'Akun Anda dinonaktifkan. Silakan hubungi pengurus koperasi.',
                    null,
                    403
                );
            }

            $anggota = $user->anggota;

            if (
                $anggota &&
                in_array(
                    strtolower(
                        trim((string) $anggota->status_keanggotaan)
                    ),
                    ['nonaktif', 'non-aktif', 'keluar'],
                    true
                )
            ) {
                return $this->failure(
                    'Status keanggotaan Anda tidak mengizinkan login.',
                    null,
                    403
                );
            }

            // Perbarui waktu login jika kolom memang tersedia.
            if (
                Schema::hasColumn(
                    $user->getTable(),
                    'terakhir_login_pada'
                )
            ) {
                $user->terakhir_login_pada = now();
                $user->save();
            }

            /*
             * Buat JWT.
             *
             * Tidak menggunakan createToken(), tokens()->delete(),
             * atau plainTextToken karena itu milik Sanctum.
             */
            $token = auth('api')->login($user);

            if (!$token) {
                return $this->failure(
                    'Token autentikasi gagal dibuat.',
                    null,
                    500
                );
            }

            $this->writeAuditLog(
                $request,
                $user,
                'login',
                'Pengguna berhasil login.',
                [],
                ['email' => $user->email]
            );

            return $this->success(
                'Login berhasil.',
                [
                    'token' => $token,
                    'token_type' => 'Bearer',
                    'expires_in' => auth('api')->factory()->getTTL() * 60,
                    'user' => $this->userPayload($user, $anggota),
                ]
            );
        } catch (ValidationException $e) {
            return $this->failure(
                'Validasi gagal.',
                $e->errors(),
                422
            );
        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal melakukan login.',
                $e
            );
        }
    }

    /**
     * PROFIL USER YANG SEDANG LOGIN
     *
     * Memerlukan middleware auth:api.
     */
   public function me(Request $request): JsonResponse
{
    try {
        $user = auth('api')->user();

        if (!$user instanceof User) {
            return $this->failure(
                'Anda belum login atau sesi tidak valid.',
                null,
                401
            );
        }

        $anggota = $user->anggota;

        if ($anggota) {
            $anggota->load([
                'setoranAwalSp.simpanan.jenisSimpanan',
            ]);
        }

        return $this->success(
            'Profil pengguna berhasil diambil.',
            [
                'user' => $this->userPayload($user, $anggota),
            ]
        );
    } catch (Throwable $e) {
        return $this->exceptionResponse(
            'Gagal mengambil profil pengguna.',
            $e
        );
    }
}

    /**
     * LOGOUT
     *
     * Menginvalidasi JWT yang sedang digunakan.
     */
    public function logout(Request $request): JsonResponse
    {
        try {
            $user = auth('api')->user();

            if (!$user instanceof User) {
                return $this->failure(
                    'Anda belum login atau sesi tidak valid.',
                    null,
                    401
                );
            }

            // Menginvalidasi JWT saat ini melalui guard JWT.
            auth('api')->logout();

            $this->writeAuditLog(
                $request,
                $user,
                'logout',
                'Pengguna berhasil logout.',
                [],
                []
            );

            return $this->success(
                'Logout berhasil.',
                null
            );
        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal melakukan logout.',
                $e
            );
        }
    }

    /**
     * REFRESH TOKEN
     *
     * Menerbitkan JWT baru dan menginvalidasi token lama.
     */
    public function refresh(Request $request): JsonResponse
    {
        try {
            $user = auth('api')->user();

            if (!$user instanceof User) {
                return $this->failure(
                    'Token tidak valid atau sesi telah berakhir.',
                    null,
                    401
                );
            }

            $anggota = $user->anggota;

            $token = auth('api')->refresh();

            return $this->success(
                'Token berhasil diperbarui.',
                [
                    'token' => $token,
                    'token_type' => 'Bearer',
                    'expires_in' => auth('api')->factory()->getTTL() * 60,
                    'user' => $this->userPayload($user, $anggota),
                ]
            );
        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal memperbarui token.',
                $e
            );
        }
    }

    /**
     * GANTI PASSWORD
     */
    public function changePassword(Request $request): JsonResponse
    {
        try {
            $user = auth('api')->user();

            if (!$user instanceof User) {
                return $this->failure(
                    'Anda belum login atau sesi tidak valid.',
                    null,
                    401
                );
            }

            $validated = $request->validate([
                'current_password' => [
                    'required',
                    'string',
                ],
                'new_password' => [
                    'required',
                    'string',
                    'min:8',
                    'different:current_password',
                ],
            ]);

            if (
                !Hash::check(
                    $validated['current_password'],
                    $user->getAuthPassword()
                )
            ) {
                return $this->failure(
                    'Password saat ini tidak sesuai.',
                    [
                        'current_password' => [
                            'Password saat ini tidak sesuai.',
                        ],
                    ],
                    422
                );
            }

            $user->password = Hash::make(
                $validated['new_password']
            );

            $user->save();

            $this->writeAuditLog(
                $request,
                $user,
                'update',
                'Pengguna mengganti password akun.',
                [],
                ['password_changed' => true]
            );

            return $this->success(
                'Password berhasil diperbarui.',
                null
            );
        } catch (ValidationException $e) {
            return $this->failure(
                'Validasi gagal.',
                $e->errors(),
                422
            );
        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal mengganti password.',
                $e
            );
        }
    }

    /**
     * PERBARUI PROFIL
     *
     * Menerima name, email, phone, address, avatar_url.
     * phone/address juga mendukung nama field lama:
     * nomor_telepon/alamat.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        try {
            $user = auth('api')->user();

            if (!$user instanceof User) {
                return $this->failure(
                    'Anda belum login atau sesi tidak valid.',
                    null,
                    401
                );
            }

            // Kompatibilitas dengan nama field alternatif.
            $request->merge([
                'phone' => $request->input(
                    'phone',
                    $request->input('nomor_telepon')
                ),
                'address' => $request->input(
                    'address',
                    $request->input('alamat')
                ),
            ]);

            $rules = [
                'name' => [
                    'required',
                    'string',
                    'max:255',
                ],
                'email' => [
                    'sometimes',
                    'required',
                    'email',
                    'max:255',
                    Rule::unique('users', 'email')
                        ->ignore($user->getKey(), $user->getKeyName()),
                ],
                'phone' => [
                    'sometimes',
                    'nullable',
                    'string',
                    'max:30',
                ],
                'address' => [
                    'sometimes',
                    'nullable',
                    'string',
                    'max:1000',
                ],
                'avatar_url' => [
                    'sometimes',
                    'nullable',
                    'string',
                    'max:2048',
                ],
            ];

            $validated = $request->validate($rules);

            $anggota =$user->anggota;

            $before = [
                'name' => $user->name,
                'email' => $user->email,
                'anggota' => $anggota ? [
                    'nama_lengkap' => $anggota->nama_lengkap,
                    'email' => $anggota->email,
                    'nomor_telepon' => $anggota->nomor_telepon,
                    'alamat' => $anggota->alamat,
                ] : null,
            ];

            DB::transaction(function () use (
                $user,
                $anggota,
                $validated
            ) {
                $user->name = $validated['name'];

                if (array_key_exists('email', $validated)) {
                    $user->email = $validated['email'];
                }

                // Simpan avatar hanya jika kolom tersedia.
                if (
                    array_key_exists('avatar_url', $validated) &&
                    Schema::hasColumn(
                        $user->getTable(),
                        'avatar_url'
                    )
                ) {
                    $user->setAttribute(
                        'avatar_url',
                        $validated['avatar_url']
                    );
                }

                $user->save();

                if (!$anggota) {
                    return;
                }

                $table = $anggota->getTable();

                if (Schema::hasColumn($table, 'nama_lengkap')) {
                    $anggota->nama_lengkap = $validated['name'];
                }

                if (
                    array_key_exists('email', $validated) &&
                    Schema::hasColumn($table, 'email')
                ) {
                    $anggota->email = $validated['email'];
                }

                if (
                    array_key_exists('phone', $validated) &&
                    Schema::hasColumn($table, 'nomor_telepon')
                ) {
                    $anggota->nomor_telepon = $validated['phone'];
                }

                if (
                    array_key_exists('address', $validated) &&
                    Schema::hasColumn($table, 'alamat')
                ) {
                    $anggota->alamat = $validated['address'];
                }

                $anggota->save();
            });

            $user->refresh();

            $anggota =$user->anggota;

            $after = [
                'name' => $user->name,
                'email' => $user->email,
                'anggota' => $anggota ? [
                    'nama_lengkap' => $anggota->nama_lengkap,
                    'email' => $anggota->email,
                    'nomor_telepon' => $anggota->nomor_telepon,
                    'alamat' => $anggota->alamat,
                ] : null,
            ];

            $this->writeAuditLog(
                $request,
                $user,
                'update',
                'Pengguna memperbarui profil akun.',
                $before,
                $after
            );

            return $this->success(
                'Profil berhasil diperbarui.',
                [
                    'user' => $this->userPayload($user, $anggota),
                ]
            );
        } catch (ValidationException $e) {
            return $this->failure(
                'Validasi gagal.',
                $e->errors(),
                422
            );
        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal memperbarui profil.',
                $e
            );
        }
    }

    /**
     * DATA USER UNTUK FRONTEND
     */
   private function userPayload(
    User $user,
    ?Anggota $anggota
): array {
    return [
        'id' => $user->getKey(),
        'name' => $user->name,
        'email' => $user->email,
        'role' => $this->resolveRoleName($user),

        'anggota' => $anggota ? [
            'id_anggota' => $anggota->id_anggota,
            'nomor_anggota' => $anggota->nomor_anggota,
            'nomor_register' => $anggota->nomor_register,
            'nama_lengkap' => $anggota->nama_lengkap,
            'status_keanggotaan' => $anggota->status_keanggotaan,
            'nomor_telepon' => $anggota->nomor_telepon,
            'email' => $anggota->email,
            'alamat' => $anggota->alamat,
            'total_simpanan_pokok' => $anggota->total_simpanan_pokok,
            'level_akses' => $anggota->level_akses,

            'setoran_awal_sp' => $anggota->setoranAwalSp ? [
                'id_transaksi_simpanan' => $anggota->setoranAwalSp->id_transaksi_simpanan,
                'id_simpanan' => $anggota->setoranAwalSp->id_simpanan,
                'nominal' => $anggota->setoranAwalSp->nominal,
                'tanggal_pembayaran' => $anggota->setoranAwalSp->tanggal_pembayaran,
                'metode_pembayaran' => $anggota->setoranAwalSp->metode_pembayaran,
                'bukti_pembayaran' => $anggota->setoranAwalSp->bukti_pembayaran,
                'jenis_transaksi' => $anggota->setoranAwalSp->jenis_transaksi,
                'status' => $anggota->setoranAwalSp->status,
                'catatan' => $anggota->setoranAwalSp->catatan,
            ] : null,
        ] : null,
    ];
}


    /**
     * MENENTUKAN ROLE USER
     *
     * Mendukung kolom role langsung pada users atau relasi
     * melalui id_peran pada tabel peran.
     */
    private function resolveRoleName(User $user): ?string
    {
        $directRole = $user->getAttribute('role');

        if (
            is_string($directRole) &&
            trim($directRole) !== ''
        ) {
            return trim($directRole);
        }

        $roleId = $user->getAttribute('id_peran');

        if (
            !$roleId ||
            !Schema::hasTable('peran') ||
            !Schema::hasColumn('peran', 'id_peran')
        ) {
            return null;
        }

        $roleColumn = null;

        if (Schema::hasColumn('peran', 'nama_peran')) {
            $roleColumn = 'nama_peran';
        } elseif (Schema::hasColumn('peran', 'nama')) {
            $roleColumn = 'nama';
        }

        if (!$roleColumn) {
            return null;
        }

        $role = DB::table('peran')
            ->where('id_peran', $roleId)
            ->value($roleColumn);

        return is_string($role) && trim($role) !== ''
            ? trim($role)
            : null;
    }

    /**
     * PERIKSA STATUS AKUN JIKA KOLOMNYA TERSEDIA.
     */
    private function isAccountDisabled(User $user): bool
    {
        $attributes = $user->getAttributes();
        foreach (['status', 'status_aktif', 'is_active'] as $column) {
            if (!array_key_exists($column, $attributes)) {
                continue;
            }
            $value = $attributes[$column];
            if (is_numeric($value) && (int) $value === 0) {
                return true;
            }
            if (
                is_string($value) &&
                in_array(
                    strtolower(trim($value)),
                    ['false', 'nonaktif', 'non-aktif', 'inactive', 'disabled', '0'],
                    true
                )
            ) {
                return true;
            }
            if (is_bool($value) && !$value) {
                return true;
            }
        }
        return false;
    }

    /**
     * AUDIT LOG
     *
     * Mencatat aktivitas jika tabel dan ID peran tersedia.
     */
    private function writeAuditLog(
        Request $request,
        User $user,
        string $action,
        string $description,
        array $before = [],
        array $after = []
    ): void {
        try {
            if (!Schema::hasTable('log_audit')) {
                return;
            }

            $roleId = $user->getAttribute('id_peran');

            if (
                !$roleId ||
                !Schema::hasTable('peran') ||
                !DB::table('peran')
                    ->where('id_peran', $roleId)
                    ->exists()
            ) {
                return;
            }

            $payload = [
                'id_pengguna' => $user->getKey(),
                'id_peran' => $roleId,
                'aksi' => $action,
                'modul' => 'auth',
                'nama_tabel' => 'users',
                'id_data' => (string) $user->getKey(),
                'deskripsi' => $description,
                'data_sebelumnya' => json_encode(
                    $before,
                    JSON_UNESCAPED_UNICODE |
                        JSON_UNESCAPED_SLASHES
                ),
                'data_sesudahnya' => json_encode(
                    $after,
                    JSON_UNESCAPED_UNICODE |
                        JSON_UNESCAPED_SLASHES
                ),
                'alamat_ip' => $request->ip(),
                'agen_pengguna' => substr(
                    (string) $request->userAgent(),
                    0,
                    1000
                ),
            ];

            if (
                Schema::hasColumn('log_audit', 'created_at')
            ) {
                $payload['created_at'] = now();
            }

            if (
                Schema::hasColumn('log_audit', 'updated_at')
            ) {
                $payload['updated_at'] = now();
            }

            // Pertahankan hanya kolom yang benar-benar tersedia.
            $payload = array_filter(
                $payload,
                fn($value, $column) =>
                Schema::hasColumn('log_audit', $column),
                ARRAY_FILTER_USE_BOTH
            );

            DB::table('log_audit')->insert($payload);
        } catch (Throwable $e) {
            // Kegagalan audit tidak boleh menggagalkan login.
            report($e);
        }
    }

    // /**
    //  * FORMAT RESPONSE SUKSES.
    //  *
    //  * Data digabung pada level teratas agar kompatibel
    //  * dengan authService frontend saat ini.
    //  */
    // private function success(
    //     string $message,
    //     ?array $data = null
    // ): JsonResponse {
    //     return response()->json(
    //         array_merge(
    //             [
    //                 'success' => true,
    //                 'message' => $message,
    //             ],
    //             $data ?? []
    //         )
    //     );
    // }

    // /**
    //  * FORMAT RESPONSE GAGAL.
    //  */
    // private function failure(
    //     string $message,
    //     ?array $errors = null,
    //     int $status = 400
    // ): JsonResponse {
    //     $payload = [
    //         'success' => false,
    //         'message' => $message,
    //     ];

    //     if ($errors !== null) {
    //         $payload['errors'] = $errors;
    //     }

    //     return response()->json($payload, $status);
    // }

    // /**
    //  * RESPONSE ERROR SERVER.
    //  *
    //  * Detail exception hanya dicatat pada log server,
    //  * tidak dikirim ke client.
    //  */
    // private function exceptionResponse(
    //     string $message,
    //     Throwable $exception
    // ): JsonResponse {
    //     report($exception);

    //     return $this->failure(
    //         $message,
    //         null,
    //         500
    //     );
    // }


public function registerAnggota(Request $request): JsonResponse
{
    $ktpPath = null;

    try {
        $validated = $request->validate([
            'nama_lengkap' => [
                'required',
                'string',
                'max:255',
            ],
            'email' => [
                'required',
                'email',
                'max:255',
                'unique:users,email',
            ],
            'password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
            ],
            'nik' => [
                'required',
                'string',
                'max:16',
                'unique:anggota,nik',
            ],
            'nomor_telepon' => [
                'required',
                'string',
                'max:30',
            ],
            'alamat' => [
                'required',
                'string',
                'max:1000',
            ],
            'foto_ktp' => [
                'required',
                function ($attribute, $value, $fail) use ($request) {
                    if ($request->hasFile('foto_ktp')) {
                        $file = $request->file('foto_ktp');
                        $ext = strtolower($file->getClientOriginalExtension());
                        if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                            $fail('Format foto KTP harus berupa JPG, JPEG, PNG, atau WebP.');
                        }
                        if ($file->getSize() > 5 * 1024 * 1024) {
                            $fail('Ukuran berkas foto KTP maksimal adalah 5MB.');
                        }
                    } elseif (is_string($value) && str_starts_with($value, 'data:image')) {
                        if (str_contains($value, 'image/svg')) {
                            $fail('Format SVG tidak diperbolehkan untuk foto KTP.');
                        }
                    }
                },
            ],
        ]);

        $ktpPath = null;
        if ($request->hasFile('foto_ktp')) {
            $ktpPath = $request->file('foto_ktp')->store('ktp', 'local');
        } elseif ($request->filled('foto_ktp') && is_string($request->input('foto_ktp'))) {
            $rawKtp = $request->input('foto_ktp');
            if (str_starts_with($rawKtp, 'data:image')) {
                $ktpPath = \App\Services\ImageCompressionService::compressAndSave($rawKtp, 'ktp', 1200, 1200, 80, 'local');
            } else {
                $ktpPath = substr($rawKtp, 0, 255);
            }
        }

        if (!$ktpPath) {
            return $this->failure('Berkas foto KTP wajib diunggah.', null, 422);
        }

        $data = DB::transaction(function () use ($validated, $ktpPath) {
            $user = new User();
            $user->id_peran = \App\Models\Sistem\Peran::idByName('calon_anggota', 2);
            $user->name = $validated['nama_lengkap'];
            $user->email = $validated['email'];
            $user->password = Hash::make($validated['password']);
            $user->save();

            $nomorRegistrasi = \App\Services\NomorUnikService::generateNomorRegister($user->getKey());

            $anggota = new Anggota();
            $anggota->id_pengguna = $user->getKey();
            $anggota->nomor_register = $nomorRegistrasi;
            $anggota->nomor_anggota = $nomorRegistrasi;
            $anggota->nama_lengkap = $validated['nama_lengkap'];
            $anggota->nik = $validated['nik'];
            $anggota->email = $validated['email'];
            $anggota->nomor_telepon = $validated['nomor_telepon'];
            $anggota->alamat = $validated['alamat'];
            $anggota->foto_ktp = $ktpPath;
            $anggota->status_keanggotaan = 'menunggu_verifikasi';
            $anggota->save();

            $jenisSimpanan = DB::table('jenis_simpanan')
                ->where('kode', 'POKOK')
                ->where('status_aktif', true)
                ->first();

            if (!$jenisSimpanan) {
                throw new \RuntimeException(
                    'Jenis Simpanan Pokok tidak ditemukan atau tidak aktif.'
                );
            }

            $nomorRekening = \App\Services\NomorUnikService::generateNomorRekeningSimpanan($anggota->id_anggota, 'POKOK');

            DB::table('simpanan')->insert([
                'id_anggota' => $anggota->id_anggota,
                'id_jenis_simpanan' => $jenisSimpanan->id_jenis_simpanan,
                'nomor_rekening_simpanan' => $nomorRekening,
                'target_simpanan' => (float) ($jenisSimpanan->nominal_standar ?: 1000000),
                'tanggal_dibuka' => now()->toDateString(),
                'status' => 'aktif',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return [
                'id_pengguna' => $user->getKey(),
                'id_anggota' => $anggota->id_anggota,
                'nomor_registrasi' => $nomorRegistrasi,
                'nomor_register' => $nomorRegistrasi,
                'nomor_anggota' => $nomorRegistrasi,
                'nomor_rekening_simpanan' => $nomorRekening,
                'nama_lengkap' => $anggota->nama_lengkap,
                'email' => $anggota->email,
                'foto_ktp' => $ktpPath,
                'status_keanggotaan' => $anggota->status_keanggotaan,
                'level_akses' => 0,
                'total_simpanan_pokok' => 0,
            ];
        });

        return $this->success(
            'Pendaftaran anggota berhasil. Silakan lanjutkan pembayaran Simpanan Pokok.',
            [
                'anggota' => $data,
            ],
            201
        );

    } catch (ValidationException $e) {
        return $this->failure(
            'Validasi pendaftaran gagal.',
            $e->errors(),
            422
        );

    } catch (Throwable $e) {
        if ($ktpPath) {
            Storage::disk('local')->delete($ktpPath);
        }

        return $this->exceptionResponse(
            'Gagal melakukan pendaftaran anggota.',
            $e
        );
    }
}

}
