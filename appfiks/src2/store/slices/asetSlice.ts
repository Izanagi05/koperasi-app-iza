import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { AsetItem } from "../../types/cooperative-reports";
import type {
  AssetDepreciation,
  FixedAsset,
} from "../../types/cooperative-modules";

import {
  asetApi,
  type AssetListQuery,
  type DepreciationQuery,
  type CalculateDepreciationDto,
} from "../../services/api/asetApi";

type AsetThunkConfig = {
  rejectValue: string;
};

// force: true = abaikan cache dan ambil ulang dari server.
interface FetchOptions {
  force?: boolean;
}

type FetchArg<T> = T & FetchOptions;

interface UpdateAssetDto {
  id: string;
  data: Partial<FixedAsset>;
}

interface PostDepreciationDto {
  depreciationId: string;
}

// Argumen laporan boleh angka (tahun) seperti sebelumnya, atau objek jika perlu force.
type RegisterReportArg = number | ({ year: number } & FetchOptions);

interface RegisterReportResult {
  year: number;
  rows: AsetItem[];
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data inventaris.";
}

// Ambil state aset di dalam condition (getState bertipe unknown).
function getAsetState(getState: () => unknown): AsetState {
  return (getState() as { aset: AsetState }).aset;
}

function isForced(arg: unknown): boolean {
  return Boolean((arg as FetchOptions | undefined)?.force);
}

// Pisahkan opsi force dari query agar tidak ikut terkirim ke API.
function splitQuery<T extends object>(arg: FetchArg<T> | void): T | undefined {
  const { force, ...params } = (arg ?? {}) as FetchArg<T>;
  void force;
  return Object.keys(params).length > 0 ? (params as unknown as T) : undefined;
}

function getReportYear(arg: RegisterReportArg): number {
  return typeof arg === "number" ? arg : arg.year;
}

// FETCH ASSETS
export const fetchAssets = createAsyncThunk<
  FixedAsset[],
  FetchArg<AssetListQuery> | void,
  AsetThunkConfig
>(
  "aset/fetchAssets",
  async (query, { rejectWithValue }) => {
    try {
      return await asetApi.listAssets(splitQuery(query));
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getAsetState(getState);
      return isForced(arg) || !(state.assetsLoaded || state.loadingAll);
    },
  },
);

// FETCH ASSET DETAIL
export const fetchAssetDetail = createAsyncThunk<
  FixedAsset,
  string,
  AsetThunkConfig
>(
  "aset/fetchAssetDetail",
  async (id, { rejectWithValue }) => {
    try {
      return await asetApi.getAsset(id);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    // Cache per aset: hanya ambil ulang jika id berbeda dari detail yang tersimpan.
    condition: (id, { getState }) => {
      const state = getAsetState(getState);
      return !(
        state.loadingDetail || state.detailLoadedId === String(id)
      );
    },
  },
);

// CREATE ASSET
export const createAsset = createAsyncThunk<
  FixedAsset,
  Omit<FixedAsset, "id">,
  AsetThunkConfig
>("aset/createAsset", async (data, { rejectWithValue }) => {
  try {
    return await asetApi.createAsset(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// UPDATE ASSET
export const updateAsset = createAsyncThunk<
  FixedAsset,
  UpdateAssetDto,
  AsetThunkConfig
>("aset/updateAsset", async ({ id, data }, { rejectWithValue }) => {
  try {
    return await asetApi.updateAsset(id, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// FETCH DEPRECIATIONS
export const fetchDepreciations = createAsyncThunk<
  AssetDepreciation[],
  FetchArg<DepreciationQuery> | void,
  AsetThunkConfig
>(
  "aset/fetchDepreciations",
  async (query, { rejectWithValue }) => {
    try {
      return await asetApi.depreciations(splitQuery(query));
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getAsetState(getState);
      return (
        isForced(arg) ||
        !(state.depreciationsLoaded || state.loadingDepreciations)
      );
    },
  },
);

// CALCULATE DEPRECIATION
export const calculateDepreciation = createAsyncThunk<
  AssetDepreciation[],
  CalculateDepreciationDto,
  AsetThunkConfig
>(
  "aset/calculateDepreciation",
  async (data, { rejectWithValue }) => {
    try {
      return await asetApi.calculateDepreciation(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// POST DEPRECIATION
export const postDepreciation = createAsyncThunk<
  AssetDepreciation,
  PostDepreciationDto,
  AsetThunkConfig
>(
  "aset/postDepreciation",
  async ({ depreciationId }, { rejectWithValue }) => {
    try {
      return await asetApi.postDepreciation(depreciationId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const cancelDepreciation = createAsyncThunk<
  AssetDepreciation,
  string,
  AsetThunkConfig
>("aset/cancelDepreciation", async (id, { rejectWithValue }) => {
  try {
    return await asetApi.cancelDepreciation(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// FETCH INVENTORY REGISTER REPORT
export const fetchAsetRegisterReport = createAsyncThunk<
  RegisterReportResult,
  RegisterReportArg,
  AsetThunkConfig
>(
  "aset/fetchInventoryRegisterReport",
  async (arg, { rejectWithValue }) => {
    try {
      const year = getReportYear(arg);
      const rows = await asetApi.registerReport(year);

      return {
        year,
        rows,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    // Cache per tahun: hanya ambil ulang jika tahun berbeda dari yang tersimpan.
    condition: (arg, { getState }) => {
      const state = getAsetState(getState);
      return (
        isForced(arg) ||
        !(
          state.loadingRegisterReport ||
          state.registerReportYear === getReportYear(arg)
        )
      );
    },
  },
);

// STATE
interface AsetState {
  allItems: FixedAsset[];
  detailAsset: FixedAsset | null;
  editedAsset: FixedAsset | null;
  currentAssetEdit: FixedAsset | null;

  depreciations: AssetDepreciation[];
  registerReport: AsetItem[];
  registerReportYear: number | null;

  // Penanda data sudah pernah berhasil diambil (dasar cache per halaman).
  assetsLoaded: boolean;
  depreciationsLoaded: boolean;
  detailLoadedId: string | null;

  loadingAll: boolean;
  loadingDetail: boolean;
  loadingCreate: boolean;
  loadingUpdate: boolean;
  loadingDepreciations: boolean;
  loadingCalculateDepreciation: boolean;
  loadingPostDepreciation: boolean;
  loadingRegisterReport: boolean;

  error: string | null;
}

const initialState: AsetState = {
  allItems: [],
  detailAsset: null,
  editedAsset: null,
  currentAssetEdit: null,

  depreciations: [],
  registerReport: [],
  registerReportYear: null,

  assetsLoaded: false,
  depreciationsLoaded: false,
  detailLoadedId: null,

  loadingAll: false,
  loadingDetail: false,
  loadingCreate: false,
  loadingUpdate: false,
  loadingDepreciations: false,
  loadingCalculateDepreciation: false,
  loadingPostDepreciation: false,
  loadingRegisterReport: false,

  error: null,
};

// Nilai buku / akumulasi penyusutan berubah di server -> data turunan harus diambil ulang.
function invalidateAssetValues(state: AsetState) {
  state.assetsLoaded = false;
  state.detailLoadedId = null;
  state.registerReportYear = null;
}

const asetSlice = createSlice({
  name: "aset",
  initialState,

  reducers: {
    assetSaved: (state, action: PayloadAction<FixedAsset>) => {
      const index = state.allItems.findIndex((asset) => asset.id === action.payload.id);
      if (index === -1) state.allItems.unshift(action.payload);
      else state.allItems[index] = action.payload;
    },

    depreciationSaved: (state, action: PayloadAction<AssetDepreciation>) => {
      const index = state.depreciations.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.depreciations.unshift(action.payload);
      else state.depreciations[index] = action.payload;
    },

    setAsset: (state, action: PayloadAction<FixedAsset | null>) => {
      state.currentAssetEdit = action.payload;
    },

    setAssetDetail: (state, action: PayloadAction<FixedAsset | null>) => {
      state.detailAsset = action.payload;
    },

    addAssetLocal: (state, action: PayloadAction<FixedAsset>) => {
      state.allItems.unshift(action.payload);
    },

    updateAssetLocal: (
      state,
      action: PayloadAction<Partial<FixedAsset> & Pick<FixedAsset, "id">>,
    ) => {
      const index = state.allItems.findIndex(
        (asset) => String(asset.id) === String(action.payload.id),
      );

      if (index !== -1) {
        state.allItems[index] = {
          ...state.allItems[index],
          ...action.payload,
        };
      }

      if (
        state.detailAsset &&
        String(state.detailAsset.id) === String(action.payload.id)
      ) {
        state.detailAsset = {
          ...state.detailAsset,
          ...action.payload,
        };
      }

      if (
        state.currentAssetEdit &&
        String(state.currentAssetEdit.id) === String(action.payload.id)
      ) {
        state.currentAssetEdit = {
          ...state.currentAssetEdit,
          ...action.payload,
        };
      }
    },

    clearInventoryError: (state) => {
      state.error = null;
    },

    clearAssetDetail: (state) => {
      state.detailAsset = null;
      state.editedAsset = null;
      state.currentAssetEdit = null;
      state.detailLoadedId = null;
    },

    clearInventoryReport: (state) => {
      state.registerReport = [];
      state.registerReportYear = null;
    },

    // Panggil saat logout / ganti user agar halaman mengambil data baru.
    invalidateAsetCache: (state) => {
      state.assetsLoaded = false;
      state.depreciationsLoaded = false;
      state.detailLoadedId = null;
      state.registerReportYear = null;
    },
  },

  extraReducers: (builder) => {
    builder
      // FETCH ASSETS
      .addCase(fetchAssets.pending, (state) => {
        state.loadingAll = true;
        state.error = null;
      })
      .addCase(fetchAssets.fulfilled, (state, action) => {
        state.loadingAll = false;
        state.assetsLoaded = true;
        state.allItems = action.payload;
      })
      .addCase(fetchAssets.rejected, (state, action) => {
        state.loadingAll = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data aset.";
      })

      // FETCH ASSET DETAIL
      .addCase(fetchAssetDetail.pending, (state) => {
        state.loadingDetail = true;
        state.error = null;
      })
      .addCase(fetchAssetDetail.fulfilled, (state, action) => {
        state.loadingDetail = false;
        state.detailAsset = action.payload;
        state.currentAssetEdit = action.payload;
        state.detailLoadedId = String(action.payload.id);

        const index = state.allItems.findIndex(
          (asset) => String(asset.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.allItems[index] = action.payload;
        }
      })
      .addCase(fetchAssetDetail.rejected, (state, action) => {
        state.loadingDetail = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil detail aset.";
      })

      // CREATE ASSET
      .addCase(createAsset.pending, (state) => {
        state.loadingCreate = true;
        state.error = null;
      })
      .addCase(createAsset.fulfilled, (state, action) => {
        state.loadingCreate = false;

        const exists = state.allItems.some(
          (asset) => String(asset.id) === String(action.payload.id),
        );

        if (!exists) {
          state.allItems.unshift(action.payload);
        }

        state.detailAsset = action.payload;
        state.currentAssetEdit = action.payload;
        state.detailLoadedId = String(action.payload.id);

        // Aset baru ikut masuk laporan daftar inventaris.
        state.registerReportYear = null;
      })
      .addCase(createAsset.rejected, (state, action) => {
        state.loadingCreate = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menambahkan aset.";
      })

      // UPDATE ASSET
      .addCase(updateAsset.pending, (state) => {
        state.loadingUpdate = true;
        state.error = null;
      })
      .addCase(updateAsset.fulfilled, (state, action) => {
        state.loadingUpdate = false;

        const index = state.allItems.findIndex(
          (asset) => String(asset.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.allItems[index] = action.payload;
        }

        if (
          state.detailAsset &&
          String(state.detailAsset.id) === String(action.payload.id)
        ) {
          state.detailAsset = action.payload;
          state.detailLoadedId = String(action.payload.id);
        }

        state.currentAssetEdit = action.payload;
        state.editedAsset = null;

        // Data aset (mis. nilai perolehan) memengaruhi laporan dan penyusutan.
        state.registerReportYear = null;
        state.depreciationsLoaded = false;
      })
      .addCase(updateAsset.rejected, (state, action) => {
        state.loadingUpdate = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memperbarui data aset.";
      })

      // FETCH DEPRECIATIONS
      .addCase(fetchDepreciations.pending, (state) => {
        state.loadingDepreciations = true;
        state.error = null;
      })
      .addCase(fetchDepreciations.fulfilled, (state, action) => {
        state.loadingDepreciations = false;
        state.depreciationsLoaded = true;
        state.depreciations = action.payload;
      })
      .addCase(fetchDepreciations.rejected, (state, action) => {
        state.loadingDepreciations = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data penyusutan.";
      })

      // CALCULATE DEPRECIATION
      .addCase(calculateDepreciation.pending, (state) => {
        state.loadingCalculateDepreciation = true;
        state.error = null;
      })
      .addCase(calculateDepreciation.fulfilled, (state, action) => {
        state.loadingCalculateDepreciation = false;

        for (const depreciation of action.payload) {
          const index = state.depreciations.findIndex(
            (item) => String(item.id) === String(depreciation.id),
          );

          if (index !== -1) {
            state.depreciations[index] = depreciation;
          } else {
            state.depreciations.unshift(depreciation);
          }
        }
      })
      .addCase(calculateDepreciation.rejected, (state, action) => {
        state.loadingCalculateDepreciation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menghitung penyusutan aset.";
      })

      // POST DEPRECIATION
      .addCase(postDepreciation.pending, (state) => {
        state.loadingPostDepreciation = true;
        state.error = null;
      })
      .addCase(postDepreciation.fulfilled, (state, action) => {
        state.loadingPostDepreciation = false;

        const index = state.depreciations.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.depreciations[index] = action.payload;
        } else {
          state.depreciations.unshift(action.payload);
        }

        // Akumulasi penyusutan & nilai buku aset berubah setelah diposting.
        invalidateAssetValues(state);
      })
      .addCase(postDepreciation.rejected, (state, action) => {
        state.loadingPostDepreciation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memposting penyusutan aset.";
      })
      .addCase(cancelDepreciation.fulfilled, (state, action) => {
        const index = state.depreciations.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (index !== -1) state.depreciations[index] = action.payload;
      })
      .addCase(cancelDepreciation.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan draf penyusutan aset.";
      })

      // FETCH INVENTORY REGISTER REPORT
      .addCase(fetchAsetRegisterReport.pending, (state) => {
        state.loadingRegisterReport = true;
        state.error = null;
      })
      .addCase(fetchAsetRegisterReport.fulfilled, (state, action) => {
        state.loadingRegisterReport = false;
        state.registerReport = action.payload.rows;
        state.registerReportYear = action.payload.year;
      })
      .addCase(fetchAsetRegisterReport.rejected, (state, action) => {
        state.loadingRegisterReport = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil laporan inventaris.";
      });
  },
});
export const asetActions = asetSlice.actions;

export const {
  setAsset,
  setAssetDetail,
  addAssetLocal,
  updateAssetLocal,
  clearInventoryError: clearAsetError,
  clearAssetDetail,
  clearInventoryReport: clearAsetReport,
  invalidateAsetCache,
} = asetSlice.actions;

export default asetSlice.reducer;