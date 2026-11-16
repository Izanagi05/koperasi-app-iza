
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import type { Pinjaman } from "../../types";

import type {
  PinjamanApprovalRecord,
  PinjamanApprovalStep,
  PinjamanProduct,
  PinjamanRule,
} from "../../types/cooperative-modules";

import {
  pinjamanApi,
  type CreatePinjamanApplicationDto,
  type CreatePinjamanByPengurusDto,
  type UpdatePinjamanApplicationDto,
  type ApprovePinjamanDto,
  type SavePinjamanProductDto,
  type SavePinjamanRuleDto,
  type CreatePencairanPinjamanDto,
  type PencairanPinjaman,
  type JenisPinjaman,
  type SaveJenisPinjamanDto,
} from "../../services/api/pinjamanApi";
import { isCacheFresh } from "../cacheGuards";

interface PinjamanThunkConfig {
  rejectValue: string;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data pinjaman.";
}

function mergePinjamanItem(
  existingItem: Pinjaman | null | undefined,
  updatedItem: Pinjaman,
): Pinjaman {
  if (!existingItem) {
    return updatedItem;
  }
  return {
    ...existingItem,
    ...updatedItem,
    anggota: updatedItem.anggota ?? existingItem.anggota,
    jenis_pinjaman: updatedItem.jenis_pinjaman ?? existingItem.jenis_pinjaman,
    periode:
      updatedItem.periode && updatedItem.periode.length > 0
        ? updatedItem.periode
        : existingItem.periode,
    pencairan:
      updatedItem.pencairan && updatedItem.pencairan.length > 0
        ? updatedItem.pencairan
        : existingItem.pencairan,
    pembayaran:
      updatedItem.pembayaran && updatedItem.pembayaran.length > 0
        ? updatedItem.pembayaran
        : existingItem.pembayaran,
  };
}

// # FETCH DATA PINJAMAN

export const fetchPinjaman = createAsyncThunk<
  Pinjaman[],
  { force?: boolean } | void,
  PinjamanThunkConfig
>(
  "pinjaman/fetchLoans",
  async (_, { rejectWithValue }) => {
    try {
      return await pinjamanApi.listAll();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (options, { getState }) => {
      if (options && options.force) return true;
      const state = getState() as { pinjaman?: PinjamanState };
      if (state.pinjaman?.loadingAll) return false;
      if (
        state.pinjaman &&
        state.pinjaman.allItems.length > 0 &&
        isCacheFresh(state.pinjaman.lastFetchedLoans)
      ) {
        return false;
      }
      return true;
    },
  },
);

export const fetchPinjamanSaya = createAsyncThunk<
  Pinjaman[],
  { force?: boolean } | void,
  PinjamanThunkConfig
>(
  "pinjaman/fetchMyLoans",
  async (_, { rejectWithValue }) => {
    try {
      return await pinjamanApi.listForCurrentUser();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (options, { getState }) => {
      if (options && options.force) return true;
      const state = getState() as { pinjaman?: PinjamanState };
      if (
        state.pinjaman &&
        state.pinjaman.myItems.length > 0 &&
        isCacheFresh(state.pinjaman.lastFetchedMyLoans)
      ) {
        return false;
      }
      return true;
    },
  },
);

export const fetchPinjamanDetail = createAsyncThunk<
  Pinjaman,
  string,
  PinjamanThunkConfig
>(
  "pinjaman/fetchLoanDetail",
  async (pinjamanId, { rejectWithValue }) => {
    try {
      return await pinjamanApi.get(pinjamanId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// # PENGAJUAN PINJAMAN

export const applyForPinjaman = createAsyncThunk<
  Pinjaman,
  CreatePinjamanApplicationDto,
  PinjamanThunkConfig
>(
  "pinjaman/applyForLoan",
  async (data, { rejectWithValue }) => {
    try {
      return await pinjamanApi.apply(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const createPinjamanDariPengurus = createAsyncThunk<
  Pinjaman,
  CreatePinjamanByPengurusDto,
  PinjamanThunkConfig
>(
  "pinjaman/createLoanByStaff",
  async (data, { rejectWithValue, dispatch }) => {
    try {
      const response = await pinjamanApi.storeDariPengurus(data);

      // Refresh list agar data mengikuti struktur response GET, termasuk relasi periode.
      void dispatch(fetchPinjaman({ force: true }));

      return response;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const updatePinjamanApplication = createAsyncThunk<
  Pinjaman,
  {
    loanId: string;
    data: UpdatePinjamanApplicationDto;
  },
  PinjamanThunkConfig
>(
  "pinjaman/updateLoanApplication",
  async ({ loanId, data }, { rejectWithValue }) => {
    try {
      return await pinjamanApi.update(loanId, data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const deletePinjamanApplication = createAsyncThunk<
  string,
  string,
  PinjamanThunkConfig
>(
  "pinjaman/deleteLoanApplication",
  async (pinjamanId, { rejectWithValue }) => {
    try {
      await pinjamanApi.remove(pinjamanId);
      return pinjamanId;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// # PERSETUJUAN PINJAMAN

export const approvePinjamanApplication = createAsyncThunk<
  Pinjaman,
  {
    loanId: string;
    jumlah_pokok_disetujui?: number;
    tenor_bulan_disetujui?: number;
  },
  PinjamanThunkConfig
>(
  "pinjaman/approveLoanApplication",
  async (
    {
      loanId: pinjamanId,
      jumlah_pokok_disetujui,
      tenor_bulan_disetujui,
    },
    { rejectWithValue, dispatch },
  ) => {
    try {
      const data: ApprovePinjamanDto = {
        jumlah_pokok_disetujui,
        tenor_bulan_disetujui,
      };

      const response = await pinjamanApi.approve(pinjamanId, data);
      void dispatch(fetchPinjaman({ force: true }));
      return response;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const reviewPinjamanApplication = createAsyncThunk<
  Pinjaman,
  {
    loanId: string;
    notes?: string;
  },
  PinjamanThunkConfig
>(
  "pinjaman/reviewLoanApplication",
  async ({ loanId: pinjamanId }, { rejectWithValue, dispatch }) => {
    try {
      const response = await pinjamanApi.approve(pinjamanId, {});
      void dispatch(fetchPinjaman({ force: true }));
      return response;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const rejectPinjamanApplication = createAsyncThunk<
  Pinjaman,
  {
    loanId: string;
  },
  PinjamanThunkConfig
>(
  "pinjaman/rejectLoanApplication",
  async ({ loanId: pinjamanId }, { rejectWithValue, dispatch }) => {
    try {
      const response = await pinjamanApi.reject(pinjamanId);
      void dispatch(fetchPinjaman({ force: true }));
      return response;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const cancelPinjamanApplication = createAsyncThunk<
  Pinjaman,
  {
    loanId: string;
  },
  PinjamanThunkConfig
>(
  "pinjaman/cancelLoanApplication",
  async ({ loanId: pinjamanId }, { rejectWithValue, dispatch }) => {
    try {
      const response = await pinjamanApi.cancel(pinjamanId);
      void dispatch(fetchPinjaman({ force: true }));
      return response;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// # PENCAIRAN DAN PEMBAYARAN

/**
 * Memproses pencairan pinjaman.
 *
 * POST /pencairan-pinjaman
 *
 * Payload mengikuti CreatePencairanPinjamanDto:
 * - nominal
 * - tanggal_pencairan
 * - metode_pembayaran
 * - nomor_referensi (opsional)
 * - catatan (opsional)
 *
 * Response yang dikembalikan adalah data pencairan,
 * bukan objek Pinjaman.
 */
export const disbursePinjaman = createAsyncThunk<
  PencairanPinjaman,
  {
    loanId: string;
  } & CreatePencairanPinjamanDto,
  PinjamanThunkConfig
>(
  "pinjaman/disburseLoan",
  async (
    {
      loanId: pinjamanId,
      nominal,
      tanggal_pencairan,
      metode_pembayaran,
      nomor_referensi,
      catatan,
    },
    { rejectWithValue, dispatch },
  ) => {
    try {
      const response = await pinjamanApi.disburse(
        pinjamanId,
        {
          nominal,
          tanggal_pencairan,
          metode_pembayaran,
          nomor_referensi,
          catatan,
        },
      );

      /*
       * Pencairan mengubah status pinjaman, saldo,
       * periode, dan angsuran.
       *
       * Refresh cache daftar dan detail agar data pinjaman
       * mengikuti hasil proses pencairan dari backend.
       */
      void dispatch(fetchPinjaman({ force: true }));
      void dispatch(fetchPinjamanSaya({ force: true }));
      void dispatch(fetchPinjamanDetail(pinjamanId));

      return response;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const payPinjamanInstallment = createAsyncThunk<
  Pinjaman,
  {
    loanId: string;
    installmentId: string;
    amount?: number;
    date: string;
    method?: string;
  },
  PinjamanThunkConfig
>(
  "pinjaman/payLoanInstallment",
  async (
    {
      loanId: pinjamanId,
      ...data
    },
    { rejectWithValue },
  ) => {
    try {
      return await pinjamanApi.payInstallment(
        pinjamanId,
        data,
      );
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const extendPinjamanTerm = createAsyncThunk<
  Pinjaman,
  {
    loanId: string;
    notes?: string;
  },
  PinjamanThunkConfig
>(
  "pinjaman/extendLoanTerm",
  async (
    {
      loanId: pinjamanId,
      notes,
    },
    { rejectWithValue },
  ) => {
    try {
      return await pinjamanApi.extend(pinjamanId, notes);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// # JENIS PINJAMAN / PRODUK
// # CRUD JENIS PINJAMAN

export const fetchJenisPinjaman = createAsyncThunk<
  JenisPinjaman[],
  { force?: boolean } | void,
  PinjamanThunkConfig
>(
  "pinjaman/fetchJenisPinjaman",
  async (_, { rejectWithValue }) => {
    try {
      return await pinjamanApi.listJenisPinjaman();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (options, { getState }) => {
      if (options && options.force) return true;
      const state = getState() as { pinjaman?: PinjamanState };
      if (
        state.pinjaman &&
        state.pinjaman.jenisPinjamanLoaded &&
        state.pinjaman.jenisPinjamanItems.length > 0
      ) {
        return false;
      }
      return true;
    },
  },
);

export const createJenisPinjaman = createAsyncThunk<
  JenisPinjaman,
  SaveJenisPinjamanDto,
  PinjamanThunkConfig
>(
  "pinjaman/createJenisPinjaman",
  async (data, { rejectWithValue }) => {
    try {
      return await pinjamanApi.createJenisPinjaman(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const updateJenisPinjaman = createAsyncThunk<
  JenisPinjaman,
  {
    id_jenis_pinjaman: number;
    data: SaveJenisPinjamanDto;
  },
  PinjamanThunkConfig
>(
  "pinjaman/updateJenisPinjaman",
  async (
    { id_jenis_pinjaman, data },
    { rejectWithValue },
  ) => {
    try {
      return await pinjamanApi.updateJenisPinjaman(
        id_jenis_pinjaman,
        data,
      );
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const deleteJenisPinjaman = createAsyncThunk<
  number,
  number,
  PinjamanThunkConfig
>(
  "pinjaman/deleteJenisPinjaman",
  async (id, { rejectWithValue }) => {
    try {
      await pinjamanApi.deleteJenisPinjaman(id);
      return id;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);
export const fetchPinjamanProducts = createAsyncThunk<
  PinjamanProduct[],
  boolean | { force?: boolean; activeOnly?: boolean } | void,
  PinjamanThunkConfig
>(
  "pinjaman/fetchLoanProducts",
  async (arg, { rejectWithValue }) => {
    try {
      const activeOnly = typeof arg === "boolean" ? arg : arg?.activeOnly ?? true;
      return await pinjamanApi.listProducts(activeOnly);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      if (arg && typeof arg === "object" && arg.force) return true;
      const state = getState() as { pinjaman?: PinjamanState };
      if (state.pinjaman && state.pinjaman.products.length > 0) {
        return false;
      }
      return true;
    },
  },
);

export const savePinjamanProduct = createAsyncThunk<
  PinjamanProduct,
  SavePinjamanProductDto,
  PinjamanThunkConfig
>(
  "pinjaman/saveLoanProduct",
  async (data, { rejectWithValue }) => {
    try {
      return await pinjamanApi.saveProduct(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// # ATURAN PINJAMAN

export const fetchPinjamanRules = createAsyncThunk<
  PinjamanRule[],
  {
    loanProductId?: string;
    activeOnly?: boolean;
    force?: boolean;
  } | void,
  PinjamanThunkConfig
>(
  "pinjaman/fetchLoanRules",
  async (query, { rejectWithValue }) => {
    try {
      return await pinjamanApi.listRules(query || undefined);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (query, { getState }) => {
      if (query && query.force) return true;
      const state = getState() as { pinjaman?: PinjamanState };
      if (state.pinjaman && state.pinjaman.rules.length > 0) {
        return false;
      }
      return true;
    },
  },
);

export const savePinjamanRule = createAsyncThunk<
  PinjamanRule,
  SavePinjamanRuleDto,
  PinjamanThunkConfig
>(
  "pinjaman/saveLoanRule",
  async (data, { rejectWithValue }) => {
    try {
      return await pinjamanApi.saveRule(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// # RIWAYAT PERSETUJUAN

export const fetchPinjamanApprovalSteps = createAsyncThunk<
  PinjamanApprovalStep[],
  string,
  PinjamanThunkConfig
>(
  "pinjaman/fetchLoanApprovalSteps",
  async (pinjamanProductId, { rejectWithValue }) => {
    try {
      return await pinjamanApi.approvalSteps(pinjamanProductId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const fetchPinjamanApprovalRecords = createAsyncThunk<
  PinjamanApprovalRecord[],
  string,
  PinjamanThunkConfig
>(
  "pinjaman/fetchLoanApprovalRecords",
  async (pinjamanId, { rejectWithValue }) => {
    try {
      return await pinjamanApi.approvalRecords(pinjamanId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const fetchPinjamanDisbursements = createAsyncThunk<
  PencairanPinjaman[],
  string,
  PinjamanThunkConfig
>(
  "pinjaman/fetchLoanDisbursements",
  async (pinjamanId, { rejectWithValue }) => {
    try {
      return await pinjamanApi.disbursements(pinjamanId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// # PINJAMAN STATE

interface PinjamanState {
  allItems: Pinjaman[];
  myItems: Pinjaman[];
  detail: Pinjaman | null;

  products: PinjamanProduct[];
  rules: PinjamanRule[];

  approvalSteps: PinjamanApprovalStep[];
  approvalRecords: PinjamanApprovalRecord[];

  disbursements: PencairanPinjaman[];
jenisPinjamanItems: JenisPinjaman[];
jenisPinjamanLoaded: boolean;
loadingJenisPinjaman: boolean;
loadingJenisPinjamanMutation: boolean;
jenisPinjamanError: string | null;
  loadingAll: boolean;
  loadingMine: boolean;
  loadingDetail: boolean;
  loadingMutation: boolean;
  loadingCreate: boolean;

  lastFetchedLoans: number | null;
  lastFetchedMyLoans: number | null;
  error: string | null;
}

const initialState: PinjamanState = {
  allItems: [],
  myItems: [],
  detail: null,

  products: [],
  rules: [],

  approvalSteps: [],
  approvalRecords: [],

  disbursements: [],
jenisPinjamanItems: [],
jenisPinjamanLoaded: false,
loadingJenisPinjaman: false,
loadingJenisPinjamanMutation: false,
jenisPinjamanError: null,
  loadingAll: false,
  loadingMine: false,
  loadingDetail: false,
  loadingMutation: false,
  loadingCreate: false,

  lastFetchedLoans: null,
  lastFetchedMyLoans: null,
  error: null,
};

// # PINJAMAN SLICE

const pinjamanSlice = createSlice({
  name: "pinjaman",
  initialState,

  reducers: {
    clearLoanError(state) {
      state.error = null;
    },

    clearPinjamanDetail(state) {
      state.detail = null;
    },
  },

  extraReducers: (builder) => {
    builder

      // # FETCH ALL PINJAMAN

      .addCase(fetchPinjaman.pending, (state) => {
        state.loadingAll = true;
        state.error = null;
      })

      .addCase(fetchPinjaman.fulfilled, (state, action) => {
        state.loadingAll = false;
        state.allItems = action.payload;
        state.lastFetchedLoans = Date.now();
      })

      .addCase(fetchPinjaman.rejected, (state, action) => {
        state.loadingAll = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data pinjaman.";
      })

      // # FETCH PINJAMAN SAYA

      .addCase(fetchPinjamanSaya.pending, (state) => {
        state.loadingMine = true;
        state.error = null;
      })

      .addCase(fetchPinjamanSaya.fulfilled, (state, action) => {
        state.loadingMine = false;
        state.myItems = action.payload;
        state.lastFetchedMyLoans = Date.now();
      })

      .addCase(fetchPinjamanSaya.rejected, (state, action) => {
        state.loadingMine = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data pinjaman Anda.";
      })

      // # FETCH DETAIL PINJAMAN

      .addCase(fetchPinjamanDetail.pending, (state) => {
        state.loadingDetail = true;
        state.error = null;
      })

      .addCase(fetchPinjamanDetail.fulfilled, (state, action) => {
        state.loadingDetail = false;
        state.detail = action.payload;

        state.allItems = [
          action.payload,
          ...state.allItems.filter(
            (item) => item.id_pinjaman !== action.payload.id_pinjaman,
          ),
        ];

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );
      })

      .addCase(fetchPinjamanDetail.rejected, (state, action) => {
        state.loadingDetail = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil detail pinjaman.";
      })

      // # CREATE PINJAMAN DARI PENGURUS

      .addCase(createPinjamanDariPengurus.pending, (state) => {
        state.loadingCreate = true;
        state.error = null;
      })

      .addCase(createPinjamanDariPengurus.fulfilled, (state, action) => {
        state.loadingCreate = false;
        state.error = null;

        if (action.payload && action.payload.id_pinjaman) {
          const index = state.allItems.findIndex(
            (item) => item.id_pinjaman === action.payload.id_pinjaman,
          );
          if (index >= 0) {
            state.allItems[index] = mergePinjamanItem(
              state.allItems[index],
              action.payload,
            );
          } else {
            state.allItems = [action.payload, ...state.allItems];
          }
        }
      })

      .addCase(createPinjamanDariPengurus.rejected, (state, action) => {
        state.loadingCreate = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membuat pengajuan pinjaman.";
      })

      // # APPLY FOR PINJAMAN

      .addCase(applyForPinjaman.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(applyForPinjaman.fulfilled, (state, action) => {
        state.loadingMutation = false;

        const indexAll = state.allItems.findIndex(
          (item) => item.id_pinjaman === action.payload.id_pinjaman,
        );
        if (indexAll >= 0) {
          state.allItems[indexAll] = mergePinjamanItem(
            state.allItems[indexAll],
            action.payload,
          );
        } else {
          state.allItems = [action.payload, ...state.allItems];
        }

        const indexMy = state.myItems.findIndex(
          (item) => item.id_pinjaman === action.payload.id_pinjaman,
        );
        if (indexMy >= 0) {
          state.myItems[indexMy] = mergePinjamanItem(
            state.myItems[indexMy],
            action.payload,
          );
        } else {
          state.myItems = [action.payload, ...state.myItems];
        }
      })

      .addCase(applyForPinjaman.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengajukan pinjaman.";
      })

      // # UPDATE PINJAMAN

      .addCase(updatePinjamanApplication.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(updatePinjamanApplication.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = mergePinjamanItem(state.detail, action.payload);
        }
      })

      .addCase(updatePinjamanApplication.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memperbarui pengajuan pinjaman.";
      })

      // # DELETE PINJAMAN

      .addCase(deletePinjamanApplication.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(deletePinjamanApplication.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.filter(
          (item) => String(item.id_pinjaman) !== action.payload,
        );

        state.myItems = state.myItems.filter(
          (item) => String(item.id_pinjaman) !== action.payload,
        );

        if (
          state.detail &&
          String(state.detail.id_pinjaman) === action.payload
        ) {
          state.detail = null;
        }
      })

      .addCase(deletePinjamanApplication.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menghapus pengajuan pinjaman.";
      })

      // ## jenis pinjaman
      // # FETCH JENIS PINJAMAN

.addCase(fetchJenisPinjaman.pending, (state) => {
  state.loadingJenisPinjaman = true;
  state.jenisPinjamanError = null;
})

.addCase(fetchJenisPinjaman.fulfilled, (state, action) => {
  state.loadingJenisPinjaman = false;
  state.jenisPinjamanLoaded = true;
  state.jenisPinjamanItems = action.payload;

  // Sinkronisasi dengan products yang digunakan
  // pada halaman pengajuan pinjaman.
  state.products = action.payload as unknown as PinjamanProduct[];
})

.addCase(fetchJenisPinjaman.rejected, (state, action) => {
  state.loadingJenisPinjaman = false;
  state.jenisPinjamanLoaded = false;
  state.jenisPinjamanError =
    action.payload ??
    action.error.message ??
    "Gagal mengambil jenis pinjaman.";
})

// # CREATE JENIS PINJAMAN

.addCase(createJenisPinjaman.pending, (state) => {
  state.loadingJenisPinjamanMutation = true;
  state.jenisPinjamanError = null;
})

.addCase(createJenisPinjaman.fulfilled, (state, action) => {
  state.loadingJenisPinjamanMutation = false;

  state.jenisPinjamanItems = [
    action.payload,
    ...state.jenisPinjamanItems.filter(
      (item) =>
        item.id_jenis_pinjaman !==
        action.payload.id_jenis_pinjaman,
    ),
  ];

  state.products = state.jenisPinjamanItems as unknown as PinjamanProduct[];
})

.addCase(createJenisPinjaman.rejected, (state, action) => {
  state.loadingJenisPinjamanMutation = false;
  state.jenisPinjamanError =
    action.payload ??
    action.error.message ??
    "Gagal menambahkan jenis pinjaman.";
})

// # UPDATE JENIS PINJAMAN

.addCase(updateJenisPinjaman.pending, (state) => {
  state.loadingJenisPinjamanMutation = true;
  state.jenisPinjamanError = null;
})

.addCase(updateJenisPinjaman.fulfilled, (state, action) => {
  state.loadingJenisPinjamanMutation = false;

  state.jenisPinjamanItems = state.jenisPinjamanItems.map(
    (item) =>
      item.id_jenis_pinjaman ===
      action.payload.id_jenis_pinjaman
        ? action.payload
        : item,
  );

  state.products = state.jenisPinjamanItems as unknown as PinjamanProduct[];
})

.addCase(updateJenisPinjaman.rejected, (state, action) => {
  state.loadingJenisPinjamanMutation = false;
  state.jenisPinjamanError =
    action.payload ??
    action.error.message ??
    "Gagal memperbarui jenis pinjaman.";
})

// # DELETE JENIS PINJAMAN

.addCase(deleteJenisPinjaman.pending, (state) => {
  state.loadingJenisPinjamanMutation = true;
  state.jenisPinjamanError = null;
})

.addCase(deleteJenisPinjaman.fulfilled, (state, action) => {
  state.loadingJenisPinjamanMutation = false;

  state.jenisPinjamanItems = state.jenisPinjamanItems.filter(
    (item) =>
      item.id_jenis_pinjaman !== action.payload,
  );

  state.products = state.jenisPinjamanItems as unknown as PinjamanProduct[];
})

.addCase(deleteJenisPinjaman.rejected, (state, action) => {
  state.loadingJenisPinjamanMutation = false;
  state.jenisPinjamanError =
    action.payload ??
    action.error.message ??
    "Gagal menghapus jenis pinjaman.";
})
      // # APPROVE PINJAMAN

      .addCase(approvePinjamanApplication.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(approvePinjamanApplication.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = mergePinjamanItem(state.detail, action.payload);
        }
      })

      .addCase(approvePinjamanApplication.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyetujui pengajuan pinjaman.";
      })

      // # REVIEW PINJAMAN

      .addCase(reviewPinjamanApplication.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(reviewPinjamanApplication.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = mergePinjamanItem(state.detail, action.payload);
        }
      })

      .addCase(reviewPinjamanApplication.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memproses review pinjaman.";
      })

      // # REJECT PINJAMAN

      .addCase(rejectPinjamanApplication.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(rejectPinjamanApplication.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = mergePinjamanItem(state.detail, action.payload);
        }
      })

      .addCase(rejectPinjamanApplication.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menolak pengajuan pinjaman.";
      })

      // # CANCEL PINJAMAN

      .addCase(cancelPinjamanApplication.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(cancelPinjamanApplication.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = mergePinjamanItem(state.detail, action.payload);
        }
      })

      .addCase(cancelPinjamanApplication.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan pengajuan pinjaman.";
      })

      // # PENCAIRAN PINJAMAN

      .addCase(disbursePinjaman.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(disbursePinjaman.fulfilled, (state, action) => {
        state.loadingMutation = false;

        /*
         * Response pencairan disimpan ke state disbursements.
         * Data Pinjaman diperbarui melalui fetchPinjaman,
         * fetchPinjamanSaya, dan fetchPinjamanDetail.
         */
        state.disbursements = [
          action.payload,
          ...state.disbursements.filter(
            (item) =>
              String(item.id_pinjaman) !==
              String(action.payload.id_pinjaman),
          ),
        ];
      })

      .addCase(disbursePinjaman.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mencairkan pinjaman.";
      })

      // # PEMBAYARAN ANGSURAN

      .addCase(payPinjamanInstallment.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(payPinjamanInstallment.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = mergePinjamanItem(state.detail, action.payload);
        }
      })

      .addCase(payPinjamanInstallment.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal melakukan pembayaran angsuran.";
      })

      // # PERPANJANGAN TENOR

      .addCase(extendPinjamanTerm.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(extendPinjamanTerm.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? mergePinjamanItem(item, action.payload)
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = mergePinjamanItem(state.detail, action.payload);
        }
      })

      .addCase(extendPinjamanTerm.rejected, (state, action) => {
        state.loadingMutation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memperpanjang tenor pinjaman.";
      })

      // # FETCH PRODUCTS

      .addCase(fetchPinjamanProducts.fulfilled, (state, action) => {
        state.products = action.payload;
      })

      .addCase(savePinjamanProduct.fulfilled, (state, action) => {
        const targetId = (action.payload as any).id_pinjaman ?? action.payload.id;
        state.products = [
          action.payload,
          ...state.products.filter(
            (item) => ((item as any).id_pinjaman ?? item.id) !== targetId,
          ),
        ];
      })

      // # FETCH RULES

      .addCase(fetchPinjamanRules.fulfilled, (state, action) => {
        state.rules = action.payload;
      })

      .addCase(savePinjamanRule.fulfilled, (state, action) => {
        state.rules = [
          action.payload,
          ...state.rules.filter(
            (item) => item.id !== action.payload.id,
          ),
        ];
      })

      // # FETCH APPROVAL STEPS

      .addCase(fetchPinjamanApprovalSteps.fulfilled, (state, action) => {
        state.approvalSteps = action.payload;
      })

      // # FETCH APPROVAL RECORDS

      .addCase(fetchPinjamanApprovalRecords.fulfilled, (state, action) => {
        state.approvalRecords = action.payload;
      })

      // # FETCH DISBURSEMENTS

      .addCase(fetchPinjamanDisbursements.fulfilled, (state, action) => {
        state.disbursements = action.payload;
      });
  },
});

export const {
  clearLoanError: clearPinjamanError,
  clearPinjamanDetail,
} = pinjamanSlice.actions;

export default pinjamanSlice.reducer;
