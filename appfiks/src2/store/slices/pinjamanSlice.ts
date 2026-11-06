import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";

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

export const fetchPinjaman = createAsyncThunk<
  Pinjaman[],
  void,
  PinjamanThunkConfig
>("pinjaman/fetchLoans", async (_, { rejectWithValue }) => {
  try {
    return await pinjamanApi.listAll();
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchPinjamanSaya = createAsyncThunk<
  Pinjaman[],
  void,
  PinjamanThunkConfig
>("pinjaman/fetchMyLoans", async (_, { rejectWithValue }) => {
  try {
    return await pinjamanApi.listForCurrentUser();
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchPinjamanDetail = createAsyncThunk<
  Pinjaman,
  string,
  PinjamanThunkConfig
>("pinjaman/fetchLoanDetail", async (pinjamanId, { rejectWithValue }) => {
  try {
    return await pinjamanApi.get(pinjamanId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const applyForPinjaman = createAsyncThunk<
  Pinjaman,
  CreatePinjamanApplicationDto,
  PinjamanThunkConfig
>("pinjaman/applyForLoan", async (data, { rejectWithValue }) => {
  try {
    return await pinjamanApi.apply(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const reviewPinjamanApplication = createAsyncThunk<
  Pinjaman,
  { loanId: string; notes?: string },
  PinjamanThunkConfig
>("pinjaman/reviewLoanApplication", async ({ loanId: pinjamanId, notes }, { rejectWithValue }) => {
  try {
    return await pinjamanApi.review(pinjamanId, notes);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const approvePinjamanApplication = createAsyncThunk<
  Pinjaman,
  { loanId: string; notes?: string },
  PinjamanThunkConfig
>("pinjaman/approveLoanApplication", async ({ loanId: pinjamanId, notes }, { rejectWithValue }) => {
  try {
    return await pinjamanApi.approve(pinjamanId, notes);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const disbursePinjaman = createAsyncThunk<
  Pinjaman,
  { loanId: string; date: string; accountId?: string },
  PinjamanThunkConfig
>("pinjaman/disburseLoan", async ({ loanId: pinjamanId, date, accountId }, { rejectWithValue }) => {
  try {
    return await pinjamanApi.disburse(pinjamanId, { date, accountId });
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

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
>("pinjaman/payLoanInstallment", async ({ loanId: pinjamanId, ...data }, { rejectWithValue }) => {
  try {
    return await pinjamanApi.payInstallment(pinjamanId, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const extendPinjamanTerm = createAsyncThunk<
  Pinjaman,
  { loanId: string; notes?: string },
  PinjamanThunkConfig
>("pinjaman/extendLoanTerm", async ({ loanId: pinjamanId, notes }, { rejectWithValue }) => {
  try {
    return await pinjamanApi.extend(pinjamanId, notes);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchPinjamanProducts = createAsyncThunk<
  PinjamanProduct[],
  boolean | void,
  PinjamanThunkConfig
>("pinjaman/fetchLoanProducts", async (activeOnly, { rejectWithValue }) => {
  try {
    return await pinjamanApi.listProducts(activeOnly ?? true);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const savePinjamanProduct = createAsyncThunk<
  PinjamanProduct,
  SavePinjamanProductDto,
  PinjamanThunkConfig
>("pinjaman/saveLoanProduct", async (data, { rejectWithValue }) => {
  try {
    return await pinjamanApi.saveProduct(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchPinjamanRules = createAsyncThunk<
  PinjamanRule[],
  { loanProductId?: string; activeOnly?: boolean } | void,
  PinjamanThunkConfig
>("pinjaman/fetchLoanRules", async (query, { rejectWithValue }) => {
  try {
    return await pinjamanApi.listRules(query || undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const savePinjamanRule = createAsyncThunk<
  PinjamanRule,
  SavePinjamanRuleDto,
  PinjamanThunkConfig
>("pinjaman/saveLoanRule", async (data, { rejectWithValue }) => {
  try {
    return await pinjamanApi.saveRule(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchPinjamanApprovalSteps = createAsyncThunk<
  PinjamanApprovalStep[],
  string,
  PinjamanThunkConfig
>("pinjaman/fetchLoanApprovalSteps", async (pinjamanProductId, { rejectWithValue }) => {
  try {
    return await pinjamanApi.approvalSteps(pinjamanProductId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchPinjamanApprovalRecords = createAsyncThunk<
  PinjamanApprovalRecord[],
  string,
  PinjamanThunkConfig
>("pinjaman/fetchLoanApprovalRecords", async (pinjamanId, { rejectWithValue }) => {
  try {
    return await pinjamanApi.approvalRecords(pinjamanId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchPinjamanDisbursements = createAsyncThunk<
  PinjamanDisbursement[],
  string,
  PinjamanThunkConfig
>("pinjaman/fetchLoanDisbursements", async (pinjamanId, { rejectWithValue }) => {
  try {
    return await pinjamanApi.disbursements(pinjamanId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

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
  error: null,
};

function upsertList(items: Pinjaman[], pinjaman: Pinjaman) {
  const index = items.findIndex((item) => item.id === pinjaman.id);
  if (index < 0) items.unshift(pinjaman);
  else items[index] = pinjaman;
}

function upsertPinjaman(
  state: PinjamanState,
  pinjaman: Pinjaman,
  isCurrentUserApplication = false,
) {
  upsertList(state.allItems, pinjaman);
  if (
    isCurrentUserApplication ||
    state.myItems.some((item) => item.id === pinjaman.id)
  ) {
    upsertList(state.myItems, pinjaman);
  }
  if (state.detail?.id === pinjaman.id) state.detail = pinjaman;
}

const pinjamanSlice = createSlice({
  name: "pinjaman",
  initialState,
  reducers: {
    clearLoanError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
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
        state.error = action.payload ?? action.error.message ?? "Gagal mengambil data pinjaman.";
      })
      .addCase(fetchPinjamanSaya.fulfilled, (state, action) => {
        state.loadingMine = false;
        state.myItems = action.payload;
      })
      .addCase(fetchPinjamanSaya.pending, (state) => {
        state.loadingMine = true;
        state.myItems = [];
      })
      .addCase(fetchPinjamanSaya.rejected, (state, action) => {
        state.loadingMine = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil data pinjaman Anda.";
      })
      .addCase(fetchPinjamanDetail.pending, (state) => {
        state.loadingDetail = true;
        state.error = null;
      })
      .addCase(fetchPinjamanDetail.fulfilled, (state, action) => {
        state.loadingDetail = false;
        state.detail = action.payload;
        upsertPinjaman(state, action.payload);
      })
      .addCase(fetchPinjamanDetail.rejected, (state, action) => {
        state.loadingDetail = false;
        state.error = action.payload ?? action.error.message ?? "Gagal mengambil detail pinjaman.";
      })
      .addCase(fetchPinjamanProducts.fulfilled, (state, action) => {
        state.products = action.payload;
      })
      .addCase(savePinjamanProduct.fulfilled, (state, action) => {
        const index = state.products.findIndex((item) => item.id === action.payload.id);
        if (index < 0) state.products.unshift(action.payload);
        else state.products[index] = action.payload;
      })
      .addCase(fetchPinjamanRules.fulfilled, (state, action) => {
        state.rules = action.payload;
      })
      .addCase(savePinjamanRule.fulfilled, (state, action) => {
        const index = state.rules.findIndex((item) => item.id === action.payload.id);
        if (index < 0) state.rules.unshift(action.payload);
        else state.rules[index] = action.payload;
      })
      .addCase(fetchPinjamanApprovalSteps.fulfilled, (state, action) => {
        state.approvalSteps = action.payload;
      })
      .addCase(fetchPinjamanApprovalRecords.fulfilled, (state, action) => {
        state.approvalRecords = action.payload;
      })
      .addCase(fetchPinjamanDisbursements.fulfilled, (state, action) => {
        state.disbursements = action.payload;
      })
      .addMatcher(
        isAnyOf(
          applyForPinjaman.pending,
          reviewPinjamanApplication.pending,
          approvePinjamanApplication.pending,
          disbursePinjaman.pending,
          payPinjamanInstallment.pending,
          extendPinjamanTerm.pending,
        ),
        (state) => {
          state.loadingMutation = true;
          state.error = null;
        },
      )
      .addMatcher(
        isAnyOf(
          applyForPinjaman.fulfilled,
          reviewPinjamanApplication.fulfilled,
          approvePinjamanApplication.fulfilled,
          disbursePinjaman.fulfilled,
          payPinjamanInstallment.fulfilled,
          extendPinjamanTerm.fulfilled,
        ),
        (state, action) => {
          state.loadingMutation = false;
          upsertPinjaman(
            state,
            action.payload,
            action.type === applyForPinjaman.fulfilled.type,
          );
        },
      )
      .addMatcher(
        isAnyOf(
          applyForPinjaman.rejected,
          reviewPinjamanApplication.rejected,
          approvePinjamanApplication.rejected,
          disbursePinjaman.rejected,
          payPinjamanInstallment.rejected,
          extendPinjamanTerm.rejected,
        ),
        (state, action) => {
          state.loadingMutation = false;
          state.error =
            action.payload ??
            action.error.message ??
            "Gagal memproses pinjaman.";
        },
      );
  },
});

export const { clearLoanError: clearPinjamanError } = pinjamanSlice.actions;
export default pinjamanSlice.reducer;
