
import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type {
  KontenCmsPublik,
  KontenCmsAdmin,
  ResponsCms,
  HasilUploadGambarCms,
  DataBulkUpdateCms,
  DataUploadGambarCms,
  DataPerubahanCms,
  DataIdentitasCms,
  DataSinkronisasiFaqCms,
  CmsBrandingPayload,
  CmsHeroPayload,
  CmsAboutPayload,
  CmsMissionPayload,
  CmsServicePayload,
  CmsGalleryPayload,
  CmsContactPayload,
  CmsFaqPayload,
  CmsOfficerPayload,
} from "../../services/api/cmsApi";

import { cmsApi } from "../../services/api/cmsApi";

import type { AnyAction } from "redux";

type KonfigurasiThunkCms = {
  rejectValue: string;
};

interface OpsiPengambilanData {
  paksa?: boolean;
}

interface StateCms {
  kontenPublik: KontenCmsPublik | null;
  kontenAdmin: KontenCmsAdmin | null;
  kontenPublikSudahDimuat: boolean;
  kontenAdminSudahDimuat: boolean;

  memuatKontenPublik: boolean;
  memuatMutasi: boolean;

  operasiMemuat: Record<string, boolean>;

  error: string | null;
  pesanSukses: string | null;
}
const initialState: StateCms = {
  kontenPublik: null,
  kontenPublikSudahDimuat: false,

  kontenAdmin: null,
  kontenAdminSudahDimuat: false,

  memuatKontenPublik: false,
  memuatKontenAdmin: false,
  memuatMutasi: false,

  operasiMemuat: {},

  error: null,
  pesanSukses: null,
};
function ambilPesanKesalahan(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data CMS.";
}

function ambilStatusCms(getState: () => unknown): StateCms {
  return (getState() as { cms: StateCms }).cms;
}

function paksaAmbilUlang(arg: unknown): boolean {
  return Boolean((arg as OpsiPengambilanData | undefined)?.paksa);
}

function namaOperasiCms(actionType: string): string {
  return actionType.split("/")[1] ?? actionType;
}
function cocokAksiMutasiCms(action: AnyAction): boolean {
  return (
    action.type.startsWith("cms/") &&
    !action.type.startsWith("cms/ambilKontenCmsPublik/") &&
    !action.type.startsWith("cms/ambilKontenCmsAdmin/") &&
    action.type.split("/").length === 3
  );
}

function cocokMutasiPending(action: AnyAction): action is AnyAction {
  return cocokAksiMutasiCms(action) && action.type.endsWith("/pending");
}

function cocokMutasiFulfilled(action: AnyAction): action is AnyAction {
  return cocokAksiMutasiCms(action) && action.type.endsWith("/fulfilled");
}

function cocokMutasiRejected(action: AnyAction): action is AnyAction {
  return cocokAksiMutasiCms(action) && action.type.endsWith("/rejected");
}

function perbaruiStatusMutasi(state: StateCms): void {
  state.memuatMutasi = Object.values(state.operasiMemuat).some(Boolean);
}

function invalidasiCacheCms(state: StateCms): void {
  state.kontenPublikSudahDimuat = false;
  state.kontenAdminSudahDimuat = false;
}

function buatThunkCms<TArg, THasil>(
  nama: string,
  proses: (arg: TArg) => Promise<THasil>,
) {
  return createAsyncThunk<THasil, TArg, KonfigurasiThunkCms>(
    nama,
    async (arg, { rejectWithValue }) => {
      try {
        return await proses(arg);
      } catch (error) {
        return rejectWithValue(ambilPesanKesalahan(error));
      }
    },
  );
}

// AMBIL KONTEN CMS PUBLIC
export const ambilKontenCmsPublik = createAsyncThunk<
  KontenCmsPublik,
  OpsiPengambilanData | void,
  KonfigurasiThunkCms
>(
  "cms/ambilKontenCmsPublik",
  async (_, { rejectWithValue }) => {
    try {
      return await cmsApi.ambilKontenPublik();
    } catch (error) {
      return rejectWithValue(ambilPesanKesalahan(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = ambilStatusCms(getState);

      if (state.memuatKontenPublik) return false;

      return (
        paksaAmbilUlang(arg) ||
        !state.kontenPublikSudahDimuat
      );
    },
  },
);
// AMBIL KONTEN CMS ADMIN
export const ambilKontenCmsAdmin = createAsyncThunk<
  KontenCmsAdmin,
  OpsiPengambilanData | void,
  KonfigurasiThunkCms
>(
  "cms/ambilKontenCmsAdmin",
  async (_, { rejectWithValue }) => {
    try {
      return await cmsApi.ambilKontenAdmin();
    } catch (error) {
      return rejectWithValue(ambilPesanKesalahan(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = ambilStatusCms(getState);

      if (state.memuatKontenAdmin) return false;

      return (
        paksaAmbilUlang(arg) ||
        !state.kontenAdminSudahDimuat
      );
    },
  },
);

// BULK UPDATE CMS
export const bulkUpdateCms = buatThunkCms<
  DataBulkUpdateCms,
  ResponsCms
>(
  "cms/bulkUpdateCms",
  (data) => cmsApi.bulkUpdate(data),
);

// UPLOAD GAMBAR CMS
export const unggahGambarCms = buatThunkCms<
  DataUploadGambarCms,
  HasilUploadGambarCms
>(
  "cms/unggahGambarCms",
  (data) => cmsApi.uploadImage(data),
);

// UPDATE BRANDING
export const ubahBrandingCms = buatThunkCms<
  Pick<CmsBrandingPayload, "logo_url"> &
    Partial<Omit<CmsBrandingPayload, "logo_url">>,
  ResponsCms
>(
  "cms/ubahBrandingCms",
  (data) => cmsApi.updateBranding(data),
);

// UPDATE HERO
export const ubahHeroCms = buatThunkCms<
  CmsHeroPayload,
  ResponsCms
>(
  "cms/ubahHeroCms",
  (data) => cmsApi.updateHero(data),
);

// UPDATE ABOUT
export const ubahAboutCms = buatThunkCms<
  CmsAboutPayload,
  ResponsCms
>(
  "cms/ubahAboutCms",
  (data) => cmsApi.updateAbout(data),
);

// UPDATE CONTACT
export const ubahContactCms = buatThunkCms<
  CmsContactPayload,
  ResponsCms
>(
  "cms/ubahContactCms",
  (data) => cmsApi.updateContact(data),
);

// TAMBAH LAYANAN
export const tambahLayananCms = buatThunkCms<
  CmsServicePayload,
  ResponsCms<CmsServicePayload>
>(
  "cms/tambahLayananCms",
  (data) => cmsApi.tambahLayanan(data),
);

// UBAH LAYANAN
export const ubahLayananCms = buatThunkCms<
  DataPerubahanCms<CmsServicePayload>,
  ResponsCms<CmsServicePayload>
>(
  "cms/ubahLayananCms",
  ({ id, data }) => cmsApi.ubahLayanan(id, data),
);

// HAPUS LAYANAN
export const hapusLayananCms = buatThunkCms<
  DataIdentitasCms,
  ResponsCms
>(
  "cms/hapusLayananCms",
  ({ id }) => cmsApi.hapusLayanan(id),
);

// TAMBAH MISI
export const tambahMisiCms = buatThunkCms<
  Omit<CmsMissionPayload, "id">,
  ResponsCms<CmsMissionPayload>
>(
  "cms/tambahMisiCms",
  (data) => cmsApi.tambahMisi(data),
);

// UBAH MISI
export const ubahMisiCms = buatThunkCms<
  DataPerubahanCms<Omit<CmsMissionPayload, "id">>,
  ResponsCms<CmsMissionPayload>
>(
  "cms/ubahMisiCms",
  ({ id, data }) => cmsApi.ubahMisi(id, data),
);

// HAPUS MISI
export const hapusMisiCms = buatThunkCms<
  DataIdentitasCms,
  ResponsCms
>(
  "cms/hapusMisiCms",
  ({ id }) => cmsApi.hapusMisi(id),
);

// TAMBAH GALERI
export const tambahGaleriCms = buatThunkCms<
  CmsGalleryPayload,
  ResponsCms<CmsGalleryPayload>
>(
  "cms/tambahGaleriCms",
  (data) => cmsApi.tambahGaleri(data),
);

// UBAH GALERI
export const ubahGaleriCms = buatThunkCms<
  DataPerubahanCms<CmsGalleryPayload>,
  ResponsCms<CmsGalleryPayload>
>(
  "cms/ubahGaleriCms",
  ({ id, data }) => cmsApi.ubahGaleri(id, data),
);

// HAPUS GALERI
export const hapusGaleriCms = buatThunkCms<
  DataIdentitasCms,
  ResponsCms
>(
  "cms/hapusGaleriCms",
  ({ id }) => cmsApi.hapusGaleri(id),
);

// TAMBAH FAQ
export const tambahFaqCms = buatThunkCms<
  Omit<CmsFaqPayload, "id">,
  ResponsCms<CmsFaqPayload>
>(
  "cms/tambahFaqCms",
  (data) => cmsApi.tambahFaq(data),
);

// UBAH FAQ
export const ubahFaqCms = buatThunkCms<
  DataPerubahanCms<Omit<CmsFaqPayload, "id">>,
  ResponsCms<CmsFaqPayload>
>(
  "cms/ubahFaqCms",
  ({ id, data }) => cmsApi.ubahFaq(id, data),
);

// HAPUS FAQ
export const hapusFaqCms = buatThunkCms<
  DataIdentitasCms,
  ResponsCms
>(
  "cms/hapusFaqCms",
  ({ id }) => cmsApi.hapusFaq(id),
);

// SINKRONISASI FAQ
export const sinkronkanFaqCms = buatThunkCms<
  DataSinkronisasiFaqCms,
  ResponsCms<CmsFaqPayload[]>
>(
  "cms/sinkronkanFaqCms",
  (data) => cmsApi.sinkronkanFaq(data),
);

// TAMBAH PENGURUS
export const tambahPengurusCms = buatThunkCms<
  Omit<CmsOfficerPayload, "id">,
  ResponsCms<CmsOfficerPayload>
>(
  "cms/tambahPengurusCms",
  (data) => cmsApi.tambahPengurus(data),
);

// UBAH PENGURUS
export const ubahPengurusCms = buatThunkCms<
  DataPerubahanCms<Partial<CmsOfficerPayload>>,
  ResponsCms<CmsOfficerPayload>
>(
  "cms/ubahPengurusCms",
  ({ id, data }) => cmsApi.ubahPengurus(id, data),
);

// HAPUS PENGURUS
export const hapusPengurusCms = buatThunkCms<
  DataIdentitasCms,
  ResponsCms
>(
  "cms/hapusPengurusCms",
  ({ id }) => cmsApi.hapusPengurus(id),
);

// STATE
interface StateCms {
  kontenPublik: KontenCmsPublik | null;
  kontenPublikSudahDimuat: boolean;

  kontenAdmin: KontenCmsAdmin | null;
  kontenAdminSudahDimuat: boolean;

  memuatKontenPublik: boolean;
  memuatKontenAdmin: boolean;
  memuatMutasi: boolean;

  operasiMemuat: Record<string, boolean>;

  error: string | null;
  pesanSukses: string | null;
}

const cmsSlice = createSlice({
  name: "cms",
  initialState,

  reducers: {
    hapusKesalahanCms: (state) => {
      state.error = null;
    },

    hapusPesanSuksesCms: (state) => {
      state.pesanSukses = null;
    },

    // Memaksa pengambilan ulang pada dispatch berikutnya.
    bersihkanCacheCms: (state) => {
      invalidasiCacheCms(state);
    },

    // Digunakan ketika logout atau perlu membersihkan seluruh konten CMS.
    bersihkanDataCms: () => initialState,

    aturKontenCmsPublik: (
      state,
      action: PayloadAction<KontenCmsPublik | null>,
    ) => {
      state.kontenPublik = action.payload;
      state.kontenPublikSudahDimuat = action.payload !== null;
    },
  },

  extraReducers: (builder) => {
    builder
      // AMBIL KONTEN CMS PUBLIC
      .addCase(ambilKontenCmsPublik.pending, (state) => {
        state.memuatKontenPublik = true;
        state.error = null;
      })
      .addCase(ambilKontenCmsPublik.fulfilled, (state, action) => {
        state.memuatKontenPublik = false;
        state.kontenPublikSudahDimuat = true;
        state.kontenPublik = action.payload;
      })
      .addCase(ambilKontenCmsPublik.rejected, (state, action) => {
        state.memuatKontenPublik = false;
        state.kontenPublikSudahDimuat = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil konten CMS publik.";
      })
      // AMBIL KONTEN CMS ADMIN
.addCase(ambilKontenCmsAdmin.pending, (state) => {
  state.memuatKontenAdmin = true;
  state.error = null;
})
.addCase(ambilKontenCmsAdmin.fulfilled, (state, action) => {
  state.memuatKontenAdmin = false;
  state.kontenAdminSudahDimuat = true;
  state.kontenAdmin = action.payload;
})
.addCase(ambilKontenCmsAdmin.rejected, (state, action) => {
  state.memuatKontenAdmin = false;
  state.kontenAdminSudahDimuat = false;
  state.error =
    action.payload ??
    action.error.message ??
    "Gagal mengambil konten CMS admin.";
})

      // SEMUA OPERASI ADMIN DAN UPLOAD - PENDING
      .addMatcher(cocokMutasiPending, (state, action) => {
        const namaOperasi = namaOperasiCms(action.type);

        state.operasiMemuat[namaOperasi] = true;
        state.pesanSukses = null;
        state.error = null;

        perbaruiStatusMutasi(state);
      })

      // SEMUA OPERASI ADMIN DAN UPLOAD - FULFILLED
      .addMatcher(cocokMutasiFulfilled, (state, action) => {
        const namaOperasi = namaOperasiCms(action.type);

        state.operasiMemuat[namaOperasi] = false;

        // Upload gambar belum mengubah payload CMS.
        if (namaOperasi !== "unggahGambarCms") {
          invalidasiCacheCms(state);
        }

        const hasil = action.payload as ResponsCms;

        state.pesanSukses = hasil?.message ?? "Operasi CMS berhasil dilakukan.";
        state.error = null;

        perbaruiStatusMutasi(state);
      })

      // SEMUA OPERASI ADMIN DAN UPLOAD - REJECTED
      .addMatcher(cocokMutasiRejected, (state, action) => {
        const namaOperasi = namaOperasiCms(action.type);

        state.operasiMemuat[namaOperasi] = false;
        state.error =
          action.payload ??
          action.error?.message ??
          "Gagal memproses data CMS.";

        perbaruiStatusMutasi(state);
      })

      .addMatcher(
        (action) => action.type === "autentikasi/logoutUser/pending",
        () => initialState,
      );
  },
});

export const cmsActions = cmsSlice.actions;

export const {
  hapusKesalahanCms,
  hapusPesanSuksesCms,
  bersihkanCacheCms,
  bersihkanDataCms,
  aturKontenCmsPublik,
} = cmsSlice.actions;

export default cmsSlice.reducer;
