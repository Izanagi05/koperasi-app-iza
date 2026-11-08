import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import type { Pinjaman } from "../../types";

import type {
  PinjamanApprovalRecord,
  PinjamanApprovalStep,
  PinjamanDisbursement,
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
} from "../../services/api/pinjamanApi";

interface PinjamanThunkConfig {
  rejectValue: string;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data pinjaman.";
}

// # FETCH DATA PINJAMAN

export const fetchPinjaman = createAsyncThunk<
  Pinjaman[],
  void,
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
);

export const fetchPinjamanSaya = createAsyncThunk<
  Pinjaman[],
  void,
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
      dispatch(fetchPinjaman());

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
    { rejectWithValue },
  ) => {
    try {
      const data: ApprovePinjamanDto = {
        jumlah_pokok_disetujui,
        tenor_bulan_disetujui,
      };

      return await pinjamanApi.approve(pinjamanId, data);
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
  async ({ loanId: pinjamanId }, { rejectWithValue }) => {
    try {
      return await pinjamanApi.approve(pinjamanId, {});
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
  async ({ loanId: pinjamanId }, { rejectWithValue }) => {
    try {
      return await pinjamanApi.reject(pinjamanId);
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
  async ({ loanId: pinjamanId }, { rejectWithValue }) => {
    try {
      return await pinjamanApi.cancel(pinjamanId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// # PENCAIRAN DAN PEMBAYARAN

export const disbursePinjaman = createAsyncThunk<
  Pinjaman,
  {
    loanId: string;
    date: string;
    accountId?: string;
  },
  PinjamanThunkConfig
>(
  "pinjaman/disburseLoan",
  async (
    {
      loanId: pinjamanId,
      date,
      accountId,
    },
    { rejectWithValue },
  ) => {
    try {
      return await pinjamanApi.disburse(
        pinjamanId,
        {
          date,
          accountId,
        },
      );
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

export const fetchPinjamanProducts = createAsyncThunk<
  PinjamanProduct[],
  boolean | void,
  PinjamanThunkConfig
>(
  "pinjaman/fetchLoanProducts",
  async (activeOnly, { rejectWithValue }) => {
    try {
      return await pinjamanApi.listProducts(activeOnly ?? true);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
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
  PinjamanDisbursement[],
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

  disbursements: PinjamanDisbursement[];

  loadingAll: boolean;
  loadingMine: boolean;
  loadingDetail: boolean;
  loadingMutation: boolean;
  loadingCreate: boolean;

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

  loadingAll: false,
  loadingMine: false,
  loadingDetail: false,
  loadingMutation: false,
  loadingCreate: false,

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

      .addCase(createPinjamanDariPengurus.fulfilled, (state) => {
        state.loadingCreate = false;
        state.error = null;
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

        state.allItems = [
          action.payload,
          ...state.allItems.filter(
            (item) => item.id_pinjaman !== action.payload.id_pinjaman,
          ),
        ];

        state.myItems = [
          action.payload,
          ...state.myItems.filter(
            (item) => item.id_pinjaman !== action.payload.id_pinjaman,
          ),
        ];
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
            ? action.payload
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = action.payload;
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

      // # APPROVE PINJAMAN

      .addCase(approvePinjamanApplication.pending, (state) => {
        state.loadingMutation = true;
        state.error = null;
      })

      .addCase(approvePinjamanApplication.fulfilled, (state, action) => {
        state.loadingMutation = false;

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = action.payload;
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
            ? action.payload
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = action.payload;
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
            ? action.payload
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = action.payload;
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
            ? action.payload
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = action.payload;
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

        state.allItems = state.allItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = action.payload;
        }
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
            ? action.payload
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = action.payload;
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
            ? action.payload
            : item,
        );

        state.myItems = state.myItems.map((item) =>
          item.id_pinjaman === action.payload.id_pinjaman
            ? action.payload
            : item,
        );

        if (
          state.detail?.id_pinjaman === action.payload.id_pinjaman
        ) {
          state.detail = action.payload;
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
        state.products = [
          action.payload,
          ...state.products.filter(
            (item) => item.id_pinjaman !== action.payload.id_pinjaman,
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