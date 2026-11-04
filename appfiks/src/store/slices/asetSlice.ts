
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

interface UpdateAssetDto {
  id: string;
  data: Partial<FixedAsset>;
}

interface PostDepreciationDto {
  depreciationId: string;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data inventaris.";
}

// FETCH ASSETS
export const fetchAssets = createAsyncThunk<
  FixedAsset[],
  AssetListQuery | void,
  AsetThunkConfig
>("aset/fetchAssets", async (query, { rejectWithValue }) => {
  try {
    return await asetApi.listAssets(query || undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// FETCH ASSET DETAIL
export const fetchAssetDetail = createAsyncThunk<
  FixedAsset,
  string,
  AsetThunkConfig
>("aset/fetchAssetDetail", async (id, { rejectWithValue }) => {
  try {
    return await asetApi.getAsset(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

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
  DepreciationQuery | void,
  AsetThunkConfig
>("aset/fetchDepreciations", async (query, { rejectWithValue }) => {
  try {
    return await asetApi.depreciations(query || undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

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
  AsetItem[],
  number,
  AsetThunkConfig
>(
  "aset/fetchInventoryRegisterReport",
  async (year, { rejectWithValue }) => {
    try {
      return await asetApi.registerReport(year);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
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
    },

    clearInventoryReport: (state) => {
      state.registerReport = [];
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
        }

        state.currentAssetEdit = action.payload;
        state.editedAsset = null;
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
        state.registerReport = action.payload;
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
} = asetSlice.actions;

export default asetSlice.reducer;