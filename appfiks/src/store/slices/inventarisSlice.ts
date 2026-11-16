import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { BarisLaporanAset } from "../../types/cooperative-reports";
import type {
  PenyusutanAset,
  AsetTetap,
} from "../../types/cooperative-modules";

import {
  inventarisApi,
  type KueriDaftarInventaris,
  type KueriPenyusutanInventaris,
  type DataPerhitunganPenyusutanInventaris,
} from "../../services/api/inventarisApi";

type KonfigurasiThunkInventaris = {
  rejectValue: string;
};

// paksa: true = abaikan cache dan ambil ulang dari server.
interface OpsiPengambilanData {
  paksa?: boolean;
}

type ArgumenPengambilanData<T> = T & OpsiPengambilanData;

interface DataPerubahanInventaris {
  id: string;
  data: Partial<AsetTetap>;
}

interface DataPostingPenyusutanInventaris {
  idPenyusutan: string;
}

// Argumen laporan boleh angka (tahun) seperti sebelumnya, atau objek jika perlu paksa.
type ArgumenLaporanRegisterInventaris = number | ({ tahun: number } & OpsiPengambilanData);

interface HasilLaporanRegisterInventaris {
  tahun: number;
  baris: BarisLaporanAset[];
}

function ambilPesanKesalahan(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data inventaris.";
}

// Ambil state aset di dalam condition (getState bertipe unknown).
function ambilStatusInventaris(getState: () => unknown): StateInventaris {
  return (getState() as { aset: StateInventaris }).aset;
}

function paksaAmbilUlang(arg: unknown): boolean {
  return Boolean((arg as OpsiPengambilanData | undefined)?.paksa);
}

// Pisahkan opsi paksa dari kueri agar tidak ikut terkirim ke API.
function pisahkanKueri<T extends object>(arg: ArgumenPengambilanData<T> | void): T | undefined {
  const { paksa, ...params } = (arg ?? {}) as ArgumenPengambilanData<T>;
  void paksa;
  return Object.keys(params).length > 0 ? (params as unknown as T) : undefined;
}

function kunciKueriInventaris(arg: ArgumenPengambilanData<KueriDaftarInventaris> | void): string {
  const kueri = pisahkanKueri(arg);
  return JSON.stringify({
    pencarian: kueri?.pencarian ?? "",
    status: kueri?.status ?? null,
  });
}

function kunciKueriPenyusutanInventaris(
  arg: ArgumenPengambilanData<KueriPenyusutanInventaris> | void,
): string {
  const kueri = pisahkanKueri(arg);
  return JSON.stringify({
    idAset: kueri?.idAset ?? null,
    idPeriodeAkuntansi: kueri?.idPeriodeAkuntansi ?? null,
    status: kueri?.status ?? null,
  });
}

function invalidasiCacheInventaris(state: StateInventaris) {
  state.asetSudahDimuat = false;
  state.kunciKueriInventaris = null;
  state.idRincianInventarisSudahDimuat = null;
  state.tahunLaporanRegisterAset = null;
}

function invalidasiCachePenyusutan(state: StateInventaris) {
  state.penyusutanSudahDimuat = false;
  state.kunciKueriPenyusutanInventaris = null;
}

function ambilTahunLaporanInventaris(arg: ArgumenLaporanRegisterInventaris): number {
  return typeof arg === "number" ? arg : arg.tahun;
}

// AMBIL DATA ASET
export const ambilDataInventaris = createAsyncThunk<
  AsetTetap[],
  ArgumenPengambilanData<KueriDaftarInventaris> | void,
  KonfigurasiThunkInventaris
>(
  "aset/ambilDataInventaris",
  async (kueri, { rejectWithValue }) => {
    try {
      return await inventarisApi.daftarInventaris(pisahkanKueri(kueri));
    } catch (error) {
      return rejectWithValue(ambilPesanKesalahan(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = ambilStatusInventaris(getState);
      if (state.memuatSemuaAset) return false;

      const kunci = kunciKueriInventaris(arg);
      return (
        paksaAmbilUlang(arg) ||
        !(state.asetSudahDimuat && state.kunciKueriInventaris === kunci)
      );
    },
  },
);

// AMBIL RINCIAN INVENTARIS
export const ambilRincianInventaris = createAsyncThunk<
  AsetTetap,
  string,
  KonfigurasiThunkInventaris
>(
  "aset/ambilRincianInventaris",
  async (id, { rejectWithValue }) => {
    try {
      return await inventarisApi.rincianInventaris(id);
    } catch (error) {
      return rejectWithValue(ambilPesanKesalahan(error));
    }
  },
  {
    // Cache per inventaris: hanya ambil ulang jika id berbeda dari rincian yang tersimpan.
    condition: (id, { getState }) => {
      const state = ambilStatusInventaris(getState);
      return !(
        state.memuatRincianInventaris || state.idRincianInventarisSudahDimuat === String(id)
      );
    },
  },
);

// TAMBAH ASET
export const tambahInventaris = createAsyncThunk<
  AsetTetap,
  Omit<AsetTetap, "id">,
  KonfigurasiThunkInventaris
>("aset/tambahInventaris", async (data, { rejectWithValue }) => {
  try {
    return await inventarisApi.tambahInventaris(data);
  } catch (error) {
    return rejectWithValue(ambilPesanKesalahan(error));
  }
});

// UBAH ASET
export const ubahInventaris = createAsyncThunk<
  AsetTetap,
  DataPerubahanInventaris,
  KonfigurasiThunkInventaris
>("aset/ubahInventaris", async ({ id, data }, { rejectWithValue }) => {
  try {
    return await inventarisApi.ubahInventaris(id, data);
  } catch (error) {
    return rejectWithValue(ambilPesanKesalahan(error));
  }
});

// AMBIL DATA PENYUSUTAN
export const ambilDataPenyusutanInventaris = createAsyncThunk<
  PenyusutanAset[],
  ArgumenPengambilanData<KueriPenyusutanInventaris> | void,
  KonfigurasiThunkInventaris
>(
  "aset/ambilDataPenyusutanInventaris",
  async (kueri, { rejectWithValue }) => {
    try {
      return await inventarisApi.daftarPenyusutan(pisahkanKueri(kueri));
    } catch (error) {
      return rejectWithValue(ambilPesanKesalahan(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = ambilStatusInventaris(getState);
      if (state.memuatPenyusutan) return false;

      const kunci = kunciKueriPenyusutanInventaris(arg);
      return (
        paksaAmbilUlang(arg) ||
        !(state.penyusutanSudahDimuat && state.kunciKueriPenyusutanInventaris === kunci)
      );
    },
  },
);

// HITUNG PENYUSUTAN
export const hitungPenyusutanInventaris = createAsyncThunk<
  PenyusutanAset[],
  DataPerhitunganPenyusutanInventaris,
  KonfigurasiThunkInventaris
>(
  "aset/hitungPenyusutanInventaris",
  async (data, { rejectWithValue }) => {
    try {
      return await inventarisApi.hitungPenyusutanInventaris(data);
    } catch (error) {
      return rejectWithValue(ambilPesanKesalahan(error));
    }
  },
);

// POSTING PENYUSUTAN
export const postingPenyusutanInventaris = createAsyncThunk<
  PenyusutanAset,
  DataPostingPenyusutanInventaris,
  KonfigurasiThunkInventaris
>(
  "aset/postingPenyusutanInventaris",
  async ({ idPenyusutan }, { rejectWithValue }) => {
    try {
      return await inventarisApi.postingPenyusutanInventaris(idPenyusutan);
    } catch (error) {
      return rejectWithValue(ambilPesanKesalahan(error));
    }
  },
);

export const batalkanPenyusutanInventaris = createAsyncThunk<
  PenyusutanAset,
  string,
  KonfigurasiThunkInventaris
>("aset/batalkanPenyusutanInventaris", async (id, { rejectWithValue }) => {
  try {
    return await inventarisApi.batalkanPenyusutanInventaris(id);
  } catch (error) {
    return rejectWithValue(ambilPesanKesalahan(error));
  }
});

// AMBIL LAPORAN REGISTER INVENTARIS
export const ambilLaporanRegisterInventaris = createAsyncThunk<
  HasilLaporanRegisterInventaris,
  ArgumenLaporanRegisterInventaris,
  KonfigurasiThunkInventaris
>(
  "aset/ambilLaporanRegisterInventaris",
  async (arg, { rejectWithValue }) => {
    try {
      const tahun = ambilTahunLaporanInventaris(arg);
      const baris = await inventarisApi.laporanRegisterInventaris(tahun);

      return {
        tahun,
        baris,
      };
    } catch (error) {
      return rejectWithValue(ambilPesanKesalahan(error));
    }
  },
  {
    // Cache per tahun: hanya ambil ulang jika tahun berbeda dari yang tersimpan.
    condition: (arg, { getState }) => {
      const state = ambilStatusInventaris(getState);
      if (state.memuatLaporanRegisterAset) return false;

      return (
        paksaAmbilUlang(arg) ||
        state.tahunLaporanRegisterAset !== ambilTahunLaporanInventaris(arg)
      );
    },
  },
);

// STATE
interface StateInventaris {
  kunciKueriInventaris: string | null;
  kunciKueriPenyusutanInventaris: string | null;
  semuaAset: AsetTetap[];
  rincianInventaris: AsetTetap | null;
  asetDiedit: AsetTetap | null;
  asetSedangDiedit: AsetTetap | null;

  daftarPenyusutan: PenyusutanAset[];
  laporanRegisterInventaris: BarisLaporanAset[];
  tahunLaporanRegisterAset: number | null;

  // Penanda data sudah pernah berhasil diambil (dasar cache per halaman).
  asetSudahDimuat: boolean;
  penyusutanSudahDimuat: boolean;
  idRincianInventarisSudahDimuat: string | null;

  memuatSemuaAset: boolean;
  memuatRincianInventaris: boolean;
  memuatTambahAset: boolean;
  memuatUbahAset: boolean;
  memuatPenyusutan: boolean;
  memuatPerhitunganPenyusutan: boolean;
  memuatPostingPenyusutan: boolean;
  memuatLaporanRegisterAset: boolean;

  error: string | null;
}

const initialState: StateInventaris = {
  kunciKueriInventaris: null,
  kunciKueriPenyusutanInventaris: null,
  semuaAset: [],
  rincianInventaris: null,
  asetDiedit: null,
  asetSedangDiedit: null,

  daftarPenyusutan: [],
  laporanRegisterInventaris: [],
  tahunLaporanRegisterAset: null,

  asetSudahDimuat: false,
  penyusutanSudahDimuat: false,
  idRincianInventarisSudahDimuat: null,

  memuatSemuaAset: false,
  memuatRincianInventaris: false,
  memuatTambahAset: false,
  memuatUbahAset: false,
  memuatPenyusutan: false,
  memuatPerhitunganPenyusutan: false,
  memuatPostingPenyusutan: false,
  memuatLaporanRegisterAset: false,

  error: null,
};

const inventarisSlice = createSlice({
  name: "aset",
  initialState,

  reducers: {
    asetDisimpan: (state, action: PayloadAction<AsetTetap>) => {
      invalidasiCacheInventaris(state);
      const indeks = state.semuaAset.findIndex((aset) => aset.id === action.payload.id);
      if (indeks === -1) state.semuaAset.unshift(action.payload);
      else state.semuaAset[indeks] = action.payload;
    },

    penyusutanDisimpan: (state, action: PayloadAction<PenyusutanAset>) => {
      invalidasiCachePenyusutan(state);
      const indeks = state.daftarPenyusutan.findIndex((item) => item.id === action.payload.id);
      if (indeks === -1) state.daftarPenyusutan.unshift(action.payload);
      else state.daftarPenyusutan[indeks] = action.payload;
    },

    aturAset: (state, action: PayloadAction<AsetTetap | null>) => {
      state.asetSedangDiedit = action.payload;
    },

    aturRincianInventaris: (state, action: PayloadAction<AsetTetap | null>) => {
      state.rincianInventaris = action.payload;
    },

    tambahInventarisLokal: (state, action: PayloadAction<AsetTetap>) => {
      invalidasiCacheInventaris(state);
      state.semuaAset.unshift(action.payload);
    },

    ubahInventarisLokal: (
      state,
      action: PayloadAction<Partial<AsetTetap> & Pick<AsetTetap, "id">>,
    ) => {
      invalidasiCacheInventaris(state);
      const indeks = state.semuaAset.findIndex(
        (aset) => String(aset.id) === String(action.payload.id),
      );

      if (indeks !== -1) {
        state.semuaAset[indeks] = {
          ...state.semuaAset[indeks],
          ...action.payload,
        };
      }

      if (
        state.rincianInventaris &&
        String(state.rincianInventaris.id) === String(action.payload.id)
      ) {
        state.rincianInventaris = {
          ...state.rincianInventaris,
          ...action.payload,
        };
      }

      if (
        state.asetSedangDiedit &&
        String(state.asetSedangDiedit.id) === String(action.payload.id)
      ) {
        state.asetSedangDiedit = {
          ...state.asetSedangDiedit,
          ...action.payload,
        };
      }
    },

    hapusKesalahanInventaris: (state) => {
      state.error = null;
    },

    hapusRincianInventaris: (state) => {
      state.rincianInventaris = null;
      state.asetDiedit = null;
      state.asetSedangDiedit = null;
      state.idRincianInventarisSudahDimuat = null;
    },

    hapusLaporanInventaris: (state) => {
      state.laporanRegisterInventaris = [];
      state.tahunLaporanRegisterAset = null;
    },

    // Panggil saat logout / ganti user agar halaman mengambil data baru.
    bersihkanCacheAset: (state) => {
      invalidasiCacheInventaris(state);
      invalidasiCachePenyusutan(state);
    },
  },

  extraReducers: (builder) => {
    builder
      // AMBIL DATA ASET
      .addCase(ambilDataInventaris.pending, (state, action) => {
        state.memuatSemuaAset = true;
        state.kunciKueriInventaris = kunciKueriInventaris(action.meta.arg);
        state.error = null;
      })
      .addCase(ambilDataInventaris.fulfilled, (state, action) => {
        state.memuatSemuaAset = false;
        state.asetSudahDimuat = true;
        state.kunciKueriInventaris = kunciKueriInventaris(action.meta.arg);
        state.semuaAset = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(ambilDataInventaris.rejected, (state, action) => {
        state.memuatSemuaAset = false;
        state.asetSudahDimuat = false;
        state.kunciKueriInventaris = null;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data aset.";
      })

      // AMBIL RINCIAN INVENTARIS
      .addCase(ambilRincianInventaris.pending, (state) => {
        state.memuatRincianInventaris = true;
        state.error = null;
      })
      .addCase(ambilRincianInventaris.fulfilled, (state, action) => {
        state.memuatRincianInventaris = false;
        state.rincianInventaris = action.payload;
        state.asetSedangDiedit = action.payload;
        state.idRincianInventarisSudahDimuat = String(action.payload.id);

        const indeks = state.semuaAset.findIndex(
          (aset) => String(aset.id) === String(action.payload.id),
        );

        if (indeks !== -1) {
          state.semuaAset[indeks] = action.payload;
        }
      })
      .addCase(ambilRincianInventaris.rejected, (state, action) => {
        state.memuatRincianInventaris = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil rincian inventaris.";
      })

      // TAMBAH ASET
      .addCase(tambahInventaris.pending, (state) => {
        state.memuatTambahAset = true;
        state.error = null;
      })
      .addCase(tambahInventaris.fulfilled, (state, action) => {
        state.memuatTambahAset = false;

        const sudahAda = state.semuaAset.some(
          (aset) => String(aset.id) === String(action.payload.id),
        );

        if (!sudahAda) {
          state.semuaAset.unshift(action.payload);
        }

        state.rincianInventaris = action.payload;
        state.asetSedangDiedit = action.payload;
        invalidasiCacheInventaris(state);
        invalidasiCachePenyusutan(state);
      })
      .addCase(tambahInventaris.rejected, (state, action) => {
        state.memuatTambahAset = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menambahkan aset.";
      })

      // UBAH ASET
      .addCase(ubahInventaris.pending, (state) => {
        state.memuatUbahAset = true;
        state.error = null;
      })
      .addCase(ubahInventaris.fulfilled, (state, action) => {
        state.memuatUbahAset = false;

        const indeks = state.semuaAset.findIndex(
          (aset) => String(aset.id) === String(action.payload.id),
        );

        if (indeks !== -1) {
          state.semuaAset[indeks] = action.payload;
        }

        if (
          state.rincianInventaris &&
          String(state.rincianInventaris.id) === String(action.payload.id)
        ) {
          state.rincianInventaris = action.payload;
          state.idRincianInventarisSudahDimuat = String(action.payload.id);
        }

        state.asetSedangDiedit = action.payload;
        state.asetDiedit = null;

        // Perubahan aset memengaruhi daftar, laporan, dan perhitungan penyusutan.
        invalidasiCacheInventaris(state);
        invalidasiCachePenyusutan(state);
      })
      .addCase(ubahInventaris.rejected, (state, action) => {
        state.memuatUbahAset = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memperbarui data aset.";
      })

      // AMBIL DATA PENYUSUTAN
      .addCase(ambilDataPenyusutanInventaris.pending, (state, action) => {
        state.memuatPenyusutan = true;
        state.kunciKueriPenyusutanInventaris = kunciKueriPenyusutanInventaris(action.meta.arg);
        state.error = null;
      })
      .addCase(ambilDataPenyusutanInventaris.fulfilled, (state, action) => {
        state.memuatPenyusutan = false;
        state.penyusutanSudahDimuat = true;
        state.kunciKueriPenyusutanInventaris = kunciKueriPenyusutanInventaris(action.meta.arg);
        state.daftarPenyusutan = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(ambilDataPenyusutanInventaris.rejected, (state, action) => {
        state.memuatPenyusutan = false;
        state.penyusutanSudahDimuat = false;
        state.kunciKueriPenyusutanInventaris = null;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data penyusutan.";
      })

      // HITUNG PENYUSUTAN
      .addCase(hitungPenyusutanInventaris.pending, (state) => {
        state.memuatPerhitunganPenyusutan = true;
        state.error = null;
      })
      .addCase(hitungPenyusutanInventaris.fulfilled, (state, action) => {
        state.memuatPerhitunganPenyusutan = false;
        invalidasiCachePenyusutan(state);

        for (const penyusutan of action.payload) {
          const indeks = state.daftarPenyusutan.findIndex(
            (item) => String(item.id) === String(penyusutan.id),
          );

          if (indeks !== -1) {
            state.daftarPenyusutan[indeks] = penyusutan;
          } else {
            state.daftarPenyusutan.unshift(penyusutan);
          }
        }
      })
      .addCase(hitungPenyusutanInventaris.rejected, (state, action) => {
        state.memuatPerhitunganPenyusutan = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menghitung penyusutan aset.";
      })

      // POSTING PENYUSUTAN
      .addCase(postingPenyusutanInventaris.pending, (state) => {
        state.memuatPostingPenyusutan = true;
        state.error = null;
      })
      .addCase(postingPenyusutanInventaris.fulfilled, (state, action) => {
        state.memuatPostingPenyusutan = false;

        const indeks = state.daftarPenyusutan.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (indeks !== -1) {
          state.daftarPenyusutan[indeks] = action.payload;
        } else {
          state.daftarPenyusutan.unshift(action.payload);
        }

        // Akumulasi penyusutan dan nilai buku aset berubah setelah diposting.
        invalidasiCacheInventaris(state);
        invalidasiCachePenyusutan(state);
      })
      .addCase(postingPenyusutanInventaris.rejected, (state, action) => {
        state.memuatPostingPenyusutan = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memposting penyusutan aset.";
      })
      .addCase(batalkanPenyusutanInventaris.fulfilled, (state, action) => {
        invalidasiCachePenyusutan(state);
        const indeks = state.daftarPenyusutan.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (indeks !== -1) state.daftarPenyusutan[indeks] = action.payload;
      })
      .addCase(batalkanPenyusutanInventaris.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan draf penyusutan aset.";
      })

      // AMBIL LAPORAN REGISTER INVENTARIS
      .addCase(ambilLaporanRegisterInventaris.pending, (state) => {
        state.memuatLaporanRegisterAset = true;
        state.error = null;
      })
      .addCase(ambilLaporanRegisterInventaris.fulfilled, (state, action) => {
        state.memuatLaporanRegisterAset = false;
        state.laporanRegisterInventaris = action.payload.baris;
        state.tahunLaporanRegisterAset = action.payload.tahun;
      })
      .addCase(ambilLaporanRegisterInventaris.rejected, (state, action) => {
        state.memuatLaporanRegisterAset = false;
        state.tahunLaporanRegisterAset = null;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil laporan inventaris.";
      })
      .addMatcher(
        (action) => action.type === "autentikasi/logoutUser/pending",
        () => initialState,
      );
  },
});
export const inventarisActions = inventarisSlice.actions;

export const {
  aturAset,
  aturRincianInventaris,
  tambahInventarisLokal,
  ubahInventarisLokal,
  hapusKesalahanInventaris,
  hapusRincianInventaris,
  hapusLaporanInventaris,
  bersihkanCacheAset,
} = inventarisSlice.actions;

export default inventarisSlice.reducer;