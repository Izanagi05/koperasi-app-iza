
import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { SimpananTransaksi } from "../../types";
import type {
  SimpananAccount,
  SimpananRule,
} from "../../types/cooperative-modules";

import {
  simpananApi,
  type SimpananListQuery,
  type SimpananAccountListQuery,
  type SimpananRuleListQuery,
  type CreateSimpananTransaksiDto,
  type SaveSimpananRuleDto,
  type AnggotaSimpananSummary,
} from "../../services/api/simpananApi";

type SimpananThunkConfig = {
  rejectValue: string;
};

interface AnggotaSimpananSummaryState extends AnggotaSimpananSummary {
  memberId: string;
}

// ERROR HANDLER
function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data simpanan.";
}

// FETCH SAVINGS TRANSACTIONS
export const fetchSimpanan = createAsyncThunk<
  SimpananTransaksi[],
  SimpananListQuery | void,
  SimpananThunkConfig
>("simpanan/fetchSavings", async (query, { rejectWithValue }) => {
  try {
    return await simpananApi.list(query || undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// CREATE SAVINGS TRANSACTION
export const createSimpananTransaksi = createAsyncThunk<
  SimpananTransaksi,
  CreateSimpananTransaksiDto,
  SimpananThunkConfig
>("simpanan/createSavingsTransaction", async (data, { rejectWithValue }) => {
  try {
    return await simpananApi.create(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// FETCH MEMBER SAVINGS SUMMARY
export const fetchAnggotaSimpananSummary = createAsyncThunk<
  AnggotaSimpananSummaryState,
  string,
  SimpananThunkConfig
>(
  "simpanan/fetchMemberSavingsSummary",
  async (anggotaId, { rejectWithValue }) => {
    try {
      const summary = await simpananApi.getMemberSummary(anggotaId);

      return {
        memberId: anggotaId,
        ...summary,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// FETCH SAVINGS ACCOUNTS
export const fetchSimpananAccounts = createAsyncThunk<
  SimpananAccount[],
  SimpananAccountListQuery | void,
  SimpananThunkConfig
>("simpanan/fetchSavingsAccounts", async (query, { rejectWithValue }) => {
  try {
    return await simpananApi.listAccounts(query || undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// FETCH SAVINGS RULES
export const fetchSimpananRules = createAsyncThunk<
  SimpananRule[],
  SimpananRuleListQuery | void,
  SimpananThunkConfig
>("simpanan/fetchSavingsRules", async (query, { rejectWithValue }) => {
  try {
    return await simpananApi.listRules(query || undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// CREATE OR UPDATE SAVINGS RULE
export const saveSimpananRule = createAsyncThunk<
  SimpananRule,
  SaveSimpananRuleDto,
  SimpananThunkConfig
>("simpanan/saveSavingsRule", async (data, { rejectWithValue }) => {
  try {
    return await simpananApi.saveRule(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// STATE
interface SimpananState {
  allItems: SimpananTransaksi[];
  accounts: SimpananAccount[];
  rules: SimpananRule[];
  memberSummary: AnggotaSimpananSummaryState | null;

  loadingAll: boolean;
  loadingCreate: boolean;
  loadingSummary: boolean;
  loadingAccounts: boolean;
  loadingRules: boolean;
  loadingSaveRule: boolean;

  error: string | null;
}

const initialState: SimpananState = {
  allItems: [],
  accounts: [],
  rules: [],
  memberSummary: null,

  loadingAll: false,
  loadingCreate: false,
  loadingSummary: false,
  loadingAccounts: false,
  loadingRules: false,
  loadingSaveRule: false,

  error: null,
};

const simpananSlice = createSlice({
  name: "simpanan",
  initialState,

  reducers: {
    addSavingsTransactionLocal: (
      state,
      action: PayloadAction<SimpananTransaksi>,
    ) => {
      state.allItems.unshift(action.payload);
    },

    clearSavingsError: (state) => {
      state.error = null;
    },

    clearMemberSavingsSummary: (state) => {
      state.memberSummary = null;
    },
  },

  extraReducers: (builder) => {
    builder
      // FETCH SAVINGS TRANSACTIONS
      .addCase(fetchSimpanan.pending, (state) => {
        state.loadingAll = true;
        state.error = null;
      })
      .addCase(fetchSimpanan.fulfilled, (state, action) => {
        state.loadingAll = false;
        state.allItems = action.payload;
      })
      .addCase(fetchSimpanan.rejected, (state, action) => {
        state.loadingAll = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data transaksi simpanan.";
      })

      // CREATE SAVINGS TRANSACTION
      .addCase(createSimpananTransaksi.pending, (state) => {
        state.loadingCreate = true;
        state.error = null;
      })
      .addCase(createSimpananTransaksi.fulfilled, (state, action) => {
        state.loadingCreate = false;
        state.allItems.unshift(action.payload);
      })
      .addCase(createSimpananTransaksi.rejected, (state, action) => {
        state.loadingCreate = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membuat transaksi simpanan.";
      })

      // FETCH MEMBER SAVINGS SUMMARY
      .addCase(fetchAnggotaSimpananSummary.pending, (state) => {
        state.loadingSummary = true;
        state.error = null;
      })
      .addCase(fetchAnggotaSimpananSummary.fulfilled, (state, action) => {
        state.loadingSummary = false;
        state.memberSummary = action.payload;
      })
      .addCase(fetchAnggotaSimpananSummary.rejected, (state, action) => {
        state.loadingSummary = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil ringkasan simpanan anggota.";
      })

      // FETCH SAVINGS ACCOUNTS
      .addCase(fetchSimpananAccounts.pending, (state) => {
        state.loadingAccounts = true;
        state.error = null;
      })
      .addCase(fetchSimpananAccounts.fulfilled, (state, action) => {
        state.loadingAccounts = false;
        state.accounts = action.payload;
      })
      .addCase(fetchSimpananAccounts.rejected, (state, action) => {
        state.loadingAccounts = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data rekening simpanan.";
      })

      // FETCH SAVINGS RULES
      .addCase(fetchSimpananRules.pending, (state) => {
        state.loadingRules = true;
        state.error = null;
      })
      .addCase(fetchSimpananRules.fulfilled, (state, action) => {
        state.loadingRules = false;
        state.rules = action.payload;
      })
      .addCase(fetchSimpananRules.rejected, (state, action) => {
        state.loadingRules = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil aturan simpanan.";
      })

      // CREATE OR UPDATE SAVINGS RULE
      .addCase(saveSimpananRule.pending, (state) => {
        state.loadingSaveRule = true;
        state.error = null;
      })
      .addCase(saveSimpananRule.fulfilled, (state, action) => {
        state.loadingSaveRule = false;

        const index = state.rules.findIndex(
          (rule) => String(rule.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.rules[index] = action.payload;
        } else {
          state.rules.unshift(action.payload);
        }
      })
      .addCase(saveSimpananRule.rejected, (state, action) => {
        state.loadingSaveRule = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyimpan aturan simpanan.";
      });
  },
});

export const {
  addSavingsTransactionLocal: addSimpananTransaksiLocal,
  clearSavingsError: clearSimpananError,
  clearMemberSavingsSummary: clearAnggotaSimpananSummary,
} = simpananSlice.actions;

export default simpananSlice.reducer;
