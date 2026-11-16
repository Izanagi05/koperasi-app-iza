
import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type {
  AkuntansiAccount,
  AkuntansiPeriod,
  GeneralJournal,
} from "../../types/cooperative-modules";

import type {
  BalanceSheet,
  ProfitAndLossStatement,
} from "../../types/cooperative-reports";

import {
  akuntansiApi,
  type CreateAkuntansiPeriodDto,
  type SaveAkuntansiAccountDto,
  type CreateGeneralJournalDto,
  type UpdateGeneralJournalDto,
  type AkuntansiAccountListQuery,
  type GeneralJournalListQuery,
  type AccountLedgerQuery,
  type TrialBalanceReport,
  type AccountLedgerReport,
  type AkunKasBank,
  type CreateAkunKasBankDto,
  type UpdateAkunKasBankDto,
} from "../../services/api/akuntansiApi";

type AkuntansiThunkConfig = {
  rejectValue: string;
};

interface UpdateGeneralJournalRequest {
  id: string;
  data: UpdateGeneralJournalDto;
}

interface CancelGeneralJournalRequest {
  id: string;
  reason: string;
}

interface FetchAccountLedgerRequest {
  accountId: string;
  query?: AccountLedgerQuery;
}

interface AccountLedgerResult {
  accountId: string;
  ledger: AccountLedgerReport;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data akuntansi.";
}

// ACCOUNTING PERIODS
export const fetchAkuntansiPeriods = createAsyncThunk<
  AkuntansiPeriod[],
  void,
  AkuntansiThunkConfig
>("akuntansi/fetchPeriods", async (_, { rejectWithValue }) => {
  try {
    return await akuntansiApi.periods();
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createAkuntansiPeriod = createAsyncThunk<
  AkuntansiPeriod,
  CreateAkuntansiPeriodDto,
  AkuntansiThunkConfig
>("akuntansi/createPeriod", async (data, { rejectWithValue }) => {
  try {
    return await akuntansiApi.createPeriod(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateAkuntansiPeriod = createAsyncThunk<
  AkuntansiPeriod,
  { id: string; data: Partial<CreateAkuntansiPeriodDto> },
  AkuntansiThunkConfig
>("akuntansi/updatePeriod", async ({ id, data }, { rejectWithValue }) => {
  try {
    return await akuntansiApi.updatePeriod(id, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const closeAkuntansiPeriod = createAsyncThunk<
  AkuntansiPeriod,
  { id: string; lock: boolean },
  AkuntansiThunkConfig
>("akuntansi/closePeriod", async ({ id, lock }, { rejectWithValue }) => {
  try {
    return await akuntansiApi.closePeriod(id, lock);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const reopenAkuntansiPeriod = createAsyncThunk<
  AkuntansiPeriod,
  string,
  AkuntansiThunkConfig
>("akuntansi/reopenPeriod", async (id, { rejectWithValue }) => {
  try {
    return await akuntansiApi.reopenPeriod(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const saveAkuntansiOpeningBalances = createAsyncThunk<
  GeneralJournal,
  { periodId: string; balances: Array<{ accountId: string; debit: number; credit: number }> },
  AkuntansiThunkConfig
>("akuntansi/saveOpeningBalances", async ({ periodId, balances }, { rejectWithValue }) => {
  try {
    return await akuntansiApi.saveOpeningBalances(periodId, balances);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// CHART OF ACCOUNTS
export const fetchAkuntansiAccounts = createAsyncThunk<
  AkuntansiAccount[],
  AkuntansiAccountListQuery | void,
  AkuntansiThunkConfig
>("akuntansi/fetchAccounts", async (query, { rejectWithValue }) => {
  try {
    return await akuntansiApi.accounts(query || undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const saveAkuntansiAccount = createAsyncThunk<
  AkuntansiAccount,
  SaveAkuntansiAccountDto,
  AkuntansiThunkConfig
>("akuntansi/saveAccount", async (data, { rejectWithValue }) => {
  try {
    return await akuntansiApi.saveAccount(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// GENERAL JOURNALS
export const fetchGeneralJournals = createAsyncThunk<
  GeneralJournal[],
  GeneralJournalListQuery | void,
  AkuntansiThunkConfig
>("akuntansi/fetchJournals", async (query, { rejectWithValue }) => {
  try {
    return await akuntansiApi.journals(query || undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchGeneralJournalDetail = createAsyncThunk<
  GeneralJournal,
  string,
  AkuntansiThunkConfig
>("akuntansi/fetchJournalDetail", async (id, { rejectWithValue }) => {
  try {
    return await akuntansiApi.getJournal(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createGeneralJournal = createAsyncThunk<
  GeneralJournal,
  CreateGeneralJournalDto,
  AkuntansiThunkConfig
>("akuntansi/createJournal", async (data, { rejectWithValue }) => {
  try {
    return await akuntansiApi.createJournal(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateGeneralJournal = createAsyncThunk<
  GeneralJournal,
  UpdateGeneralJournalRequest,
  AkuntansiThunkConfig
>("akuntansi/updateJournal", async ({ id, data }, { rejectWithValue }) => {
  try {
    return await akuntansiApi.updateJournal(id, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const postGeneralJournal = createAsyncThunk<
  GeneralJournal,
  string,
  AkuntansiThunkConfig
>("akuntansi/postJournal", async (id, { rejectWithValue }) => {
  try {
    return await akuntansiApi.postJournal(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const cancelGeneralJournal = createAsyncThunk<
  GeneralJournal,
  CancelGeneralJournalRequest,
  AkuntansiThunkConfig
>("akuntansi/cancelJournal", async ({ id, reason }, { rejectWithValue }) => {
  try {
    return await akuntansiApi.cancelJournal(id, reason);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// TRIAL BALANCE
export const fetchTrialBalance = createAsyncThunk<
  TrialBalanceReport,
  string,
  AkuntansiThunkConfig
>("akuntansi/fetchTrialBalance", async (date, { rejectWithValue }) => {
  try {
    return await akuntansiApi.trialBalance(date);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// PROFIT AND LOSS / PHU
export const fetchProfitAndLoss = createAsyncThunk<
  ProfitAndLossStatement,
  number,
  AkuntansiThunkConfig
>("akuntansi/fetchProfitAndLoss", async (year, { rejectWithValue }) => {
  try {
    return await akuntansiApi.profitAndLoss(year);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// BALANCE SHEET
export const fetchBalanceSheet = createAsyncThunk<
  BalanceSheet,
  string,
  AkuntansiThunkConfig
>("akuntansi/fetchBalanceSheet", async (date, { rejectWithValue }) => {
  try {
    return await akuntansiApi.balanceSheet(date);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// ACCOUNT LEDGER
export const fetchAccountLedger = createAsyncThunk<
  AccountLedgerResult,
  FetchAccountLedgerRequest,
  AkuntansiThunkConfig
>(
  "akuntansi/fetchAccountLedger",
  async ({ accountId, query }, { rejectWithValue }) => {
    try {
      const ledger = await akuntansiApi.accountLedger(accountId, query);

      return {
        accountId,
        ledger,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);
interface UpdateAkunKasBankRequest {
  id: number;
  data: UpdateAkunKasBankDto;
}
// AKUN KAS BANK

export const fetchAkunKasBank = createAsyncThunk<
  AkunKasBank[],
  void,
  AkuntansiThunkConfig
>("akuntansi/fetchAkunKasBank", async (_, { rejectWithValue }) => {
  try {
    return await akuntansiApi.akunKasBank();
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchAkunKasBankDetail = createAsyncThunk<
  AkunKasBank,
  number,
  AkuntansiThunkConfig
>("akuntansi/fetchAkunKasBankDetail", async (id, { rejectWithValue }) => {
  try {
    return await akuntansiApi.getAkunKasBank(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createAkunKasBank = createAsyncThunk<
  AkunKasBank,
  CreateAkunKasBankDto,
  AkuntansiThunkConfig
>("akuntansi/createAkunKasBank", async (data, { rejectWithValue }) => {
  try {
    return await akuntansiApi.createAkunKasBank(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateAkunKasBank = createAsyncThunk<
  AkunKasBank,
  UpdateAkunKasBankRequest,
  AkuntansiThunkConfig
>("akuntansi/updateAkunKasBank", async ({ id, data }, { rejectWithValue }) => {
  try {
    return await akuntansiApi.updateAkunKasBank(id, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const deleteAkunKasBank = createAsyncThunk<
  number,
  number,
  AkuntansiThunkConfig
>("akuntansi/deleteAkunKasBank", async (id, { rejectWithValue }) => {
  try {
    await akuntansiApi.deleteAkunKasBank(id);
    return id;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
// STATE
interface AkuntansiState {
  periods: AkuntansiPeriod[];
  accounts: AkuntansiAccount[];
  journals: GeneralJournal[];
  detailJournal: GeneralJournal | null;

  trialBalance: TrialBalanceReport | null;
  profitAndLoss: ProfitAndLossStatement | null;
  balanceSheet: BalanceSheet | null;

  accountLedger: AccountLedgerReport | null;
  accountLedgerAccountId: string | null;

  loadingPeriods: boolean;
  loadingCreatePeriod: boolean;
  loadingClosePeriod: boolean;

  loadingAccounts: boolean;
  loadingSaveAccount: boolean;

  loadingJournals: boolean;
  loadingJournalDetail: boolean;
  loadingCreateJournal: boolean;
  loadingUpdateJournal: boolean;
  loadingPostJournal: boolean;
  loadingCancelJournal: boolean;

  loadingTrialBalance: boolean;
  loadingProfitAndLoss: boolean;
  loadingBalanceSheet: boolean;
  loadingAccountLedger: boolean;


    // AKUN KAS BANK
  akunKasBank: AkunKasBank[];
  detailAkunKasBank: AkunKasBank | null;

  loadingAkunKasBank: boolean;
  loadingAkunKasBankDetail: boolean;
  loadingCreateAkunKasBank: boolean;
  loadingUpdateAkunKasBank: boolean;
  loadingDeleteAkunKasBank: boolean;
  error: string | null;

}

const initialState: AkuntansiState = {
  periods: [],
  accounts: [],
  journals: [],
  detailJournal: null,

  trialBalance: null,
  profitAndLoss: null,
  balanceSheet: null,

  accountLedger: null,
  accountLedgerAccountId: null,

  loadingPeriods: false,
  loadingCreatePeriod: false,
  loadingClosePeriod: false,

  loadingAccounts: false,
  loadingSaveAccount: false,

  loadingJournals: false,
  loadingJournalDetail: false,
  loadingCreateJournal: false,
  loadingUpdateJournal: false,
  loadingPostJournal: false,
  loadingCancelJournal: false,

  loadingTrialBalance: false,
  loadingProfitAndLoss: false,
  loadingBalanceSheet: false,
  loadingAccountLedger: false,

    // AKUN KAS BANK
  akunKasBank: [],
  detailAkunKasBank: null,

  loadingAkunKasBank: false,
  loadingAkunKasBankDetail: false,
  loadingCreateAkunKasBank: false,
  loadingUpdateAkunKasBank: false,
  loadingDeleteAkunKasBank: false,
  error: null,
};

const akuntansiSlice = createSlice({
  name: "akuntansi",
  initialState,
reducers: {
  accountSaved: (state, action: PayloadAction<AkuntansiAccount>) => {
    const index = state.accounts.findIndex((account) => account.id === action.payload.id);
    if (index === -1) state.accounts.unshift(action.payload);
    else state.accounts[index] = action.payload;
  },

  periodSaved: (state, action: PayloadAction<AkuntansiPeriod>) => {
    const index = state.periods.findIndex((period) => period.id === action.payload.id);
    if (index === -1) state.periods.unshift(action.payload);
    else state.periods[index] = action.payload;
  },

  setJournalDetail: (
    state,
    action: PayloadAction<GeneralJournal | null>,
  ) => {
    state.detailJournal = action.payload;
  },

  journalSaved: (
    state,
    action: PayloadAction<GeneralJournal>,
  ) => {
    const journal = action.payload;

    const index = state.journals.findIndex(
      (item) => String(item.id) === String(journal.id),
    );

    if (index !== -1) {
      state.journals[index] = journal;
    } else {
      state.journals.unshift(journal);
    }

    state.detailJournal = journal;
  },

  clearAccountingError: (state) => {
    state.error = null;
  },

  clearAccountingReports: (state) => {
    state.trialBalance = null;
    state.profitAndLoss = null;
    state.balanceSheet = null;
  },

  clearAccountLedger: (state) => {
    state.accountLedger = null;
    state.accountLedgerAccountId = null;
  },
},

  extraReducers: (builder) => {
    
    builder
      // FETCH ACCOUNTING PERIODS
      .addCase(fetchAkuntansiPeriods.pending, (state) => {
        state.loadingPeriods = true;
        state.error = null;
      })
      .addCase(fetchAkuntansiPeriods.fulfilled, (state, action) => {
        state.loadingPeriods = false;
        state.periods = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchAkuntansiPeriods.rejected, (state, action) => {
        state.loadingPeriods = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil periode akuntansi.";
      })

      // CREATE ACCOUNTING PERIOD
      .addCase(createAkuntansiPeriod.pending, (state) => {
        state.loadingCreatePeriod = true;
        state.error = null;
      })
      .addCase(createAkuntansiPeriod.fulfilled, (state, action) => {
        state.loadingCreatePeriod = false;
        state.periods.unshift(action.payload);
      })
      .addCase(createAkuntansiPeriod.rejected, (state, action) => {
        state.loadingCreatePeriod = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membuat periode akuntansi.";
      })
      .addCase(updateAkuntansiPeriod.fulfilled, (state, action) => {
        const index = state.periods.findIndex((period) => period.id === action.payload.id);
        if (index !== -1) state.periods[index] = action.payload;
      })
      .addCase(updateAkuntansiPeriod.rejected, (state, action) => {
        state.error = action.payload ?? action.error.message ?? "Gagal memperbarui periode akuntansi.";
      })

      // CLOSE ACCOUNTING PERIOD
      .addCase(closeAkuntansiPeriod.pending, (state) => {
        state.loadingClosePeriod = true;
        state.error = null;
      })
      .addCase(closeAkuntansiPeriod.fulfilled, (state, action) => {
        state.loadingClosePeriod = false;

        const index = state.periods.findIndex(
          (period) => String(period.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.periods[index] = action.payload;
        } else {
          state.periods.unshift(action.payload);
        }
      })
      .addCase(closeAkuntansiPeriod.rejected, (state, action) => {
        state.loadingClosePeriod = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menutup periode akuntansi.";
      })
      .addCase(reopenAkuntansiPeriod.fulfilled, (state, action) => {
        const index = state.periods.findIndex((period) => period.id === action.payload.id);
        if (index !== -1) state.periods[index] = action.payload;
      })
      .addCase(reopenAkuntansiPeriod.rejected, (state, action) => {
        state.error = action.payload ?? action.error.message ?? "Gagal membuka kembali periode.";
      })
      .addCase(saveAkuntansiOpeningBalances.fulfilled, (state, action) => {
        const index = state.journals.findIndex((journal) => journal.id === action.payload.id);
        if (index === -1) state.journals.unshift(action.payload);
        else state.journals[index] = action.payload;
      })
      .addCase(saveAkuntansiOpeningBalances.rejected, (state, action) => {
        state.error = action.payload ?? action.error.message ?? "Gagal menyimpan saldo awal.";
      })

      // FETCH ACCOUNTING ACCOUNTS
      .addCase(fetchAkuntansiAccounts.pending, (state) => {
        state.loadingAccounts = true;
        state.error = null;
      })
      .addCase(fetchAkuntansiAccounts.fulfilled, (state, action) => {
        state.loadingAccounts = false;
        state.accounts = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchAkuntansiAccounts.rejected, (state, action) => {
        state.loadingAccounts = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil daftar akun akuntansi.";
      })

      // SAVE ACCOUNT
      .addCase(saveAkuntansiAccount.pending, (state) => {
        state.loadingSaveAccount = true;
        state.error = null;
      })
      .addCase(saveAkuntansiAccount.fulfilled, (state, action) => {
        state.loadingSaveAccount = false;

        const index = state.accounts.findIndex(
          (account) => String(account.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.accounts[index] = action.payload;
        } else {
          state.accounts.unshift(action.payload);
        }
      })
      .addCase(saveAkuntansiAccount.rejected, (state, action) => {
        state.loadingSaveAccount = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyimpan akun akuntansi.";
      })

      // FETCH GENERAL JOURNALS
      .addCase(fetchGeneralJournals.pending, (state) => {
        state.loadingJournals = true;
        state.error = null;
      })
      .addCase(fetchGeneralJournals.fulfilled, (state, action) => {
        state.loadingJournals = false;
        state.journals = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchGeneralJournals.rejected, (state, action) => {
        state.loadingJournals = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil jurnal umum.";
      })

      // FETCH JOURNAL DETAIL
      .addCase(fetchGeneralJournalDetail.pending, (state) => {
        state.loadingJournalDetail = true;
        state.error = null;
      })
      .addCase(fetchGeneralJournalDetail.fulfilled, (state, action) => {
        state.loadingJournalDetail = false;
        state.detailJournal = action.payload;

        const index = state.journals.findIndex(
          (journal) => String(journal.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.journals[index] = action.payload;
        }
      })
      .addCase(fetchGeneralJournalDetail.rejected, (state, action) => {
        state.loadingJournalDetail = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil detail jurnal.";
      })

      // CREATE JOURNAL
      .addCase(createGeneralJournal.pending, (state) => {
        state.loadingCreateJournal = true;
        state.error = null;
      })
      .addCase(createGeneralJournal.fulfilled, (state, action) => {
        state.loadingCreateJournal = false;
        state.journals.unshift(action.payload);
        state.detailJournal = action.payload;
      })
      .addCase(createGeneralJournal.rejected, (state, action) => {
        state.loadingCreateJournal = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membuat jurnal umum.";
      })

      // UPDATE JOURNAL
      .addCase(updateGeneralJournal.pending, (state) => {
        state.loadingUpdateJournal = true;
        state.error = null;
      })
      .addCase(updateGeneralJournal.fulfilled, (state, action) => {
        state.loadingUpdateJournal = false;
        state.detailJournal = action.payload;

        const index = state.journals.findIndex(
          (journal) => String(journal.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.journals[index] = action.payload;
        } else {
          state.journals.unshift(action.payload);
        }
      })
      .addCase(updateGeneralJournal.rejected, (state, action) => {
        state.loadingUpdateJournal = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memperbarui jurnal umum.";
      })

      // POST JOURNAL
      .addCase(postGeneralJournal.pending, (state) => {
        state.loadingPostJournal = true;
        state.error = null;
      })
      .addCase(postGeneralJournal.fulfilled, (state, action) => {
        state.loadingPostJournal = false;
        state.detailJournal = action.payload;

        const index = state.journals.findIndex(
          (journal) => String(journal.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.journals[index] = action.payload;
        } else {
          state.journals.unshift(action.payload);
        }
      })
      .addCase(postGeneralJournal.rejected, (state, action) => {
        state.loadingPostJournal = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memposting jurnal umum.";
      })

      // CANCEL JOURNAL
      .addCase(cancelGeneralJournal.pending, (state) => {
        state.loadingCancelJournal = true;
        state.error = null;
      })
      .addCase(cancelGeneralJournal.fulfilled, (state, action) => {
        state.loadingCancelJournal = false;
        state.detailJournal = action.payload;

        const index = state.journals.findIndex(
          (journal) => String(journal.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.journals[index] = action.payload;
        } else {
          state.journals.unshift(action.payload);
        }
      })
      .addCase(cancelGeneralJournal.rejected, (state, action) => {
        state.loadingCancelJournal = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan jurnal umum.";
      })

      // TRIAL BALANCE
      .addCase(fetchTrialBalance.pending, (state) => {
        state.loadingTrialBalance = true;
        state.error = null;
      })
      .addCase(fetchTrialBalance.fulfilled, (state, action) => {
        state.loadingTrialBalance = false;
        state.trialBalance = action.payload;
      })
      .addCase(fetchTrialBalance.rejected, (state, action) => {
        state.loadingTrialBalance = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil laporan neraca saldo.";
      })

      // PROFIT AND LOSS / PHU
      .addCase(fetchProfitAndLoss.pending, (state) => {
        state.loadingProfitAndLoss = true;
        state.error = null;
      })
      .addCase(fetchProfitAndLoss.fulfilled, (state, action) => {
        state.loadingProfitAndLoss = false;
        state.profitAndLoss = action.payload;
      })
      .addCase(fetchProfitAndLoss.rejected, (state, action) => {
        state.loadingProfitAndLoss = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil laporan PHU.";
      })

      // BALANCE SHEET
      .addCase(fetchBalanceSheet.pending, (state) => {
        state.loadingBalanceSheet = true;
        state.error = null;
      })
      .addCase(fetchBalanceSheet.fulfilled, (state, action) => {
        state.loadingBalanceSheet = false;
        state.balanceSheet = action.payload;
      })
      .addCase(fetchBalanceSheet.rejected, (state, action) => {
        state.loadingBalanceSheet = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil laporan neraca.";
      })

      // ACCOUNT LEDGER
      .addCase(fetchAccountLedger.pending, (state) => {
        state.loadingAccountLedger = true;
        state.error = null;
      })
      .addCase(fetchAccountLedger.fulfilled, (state, action) => {
        state.loadingAccountLedger = false;
        state.accountLedger = action.payload.ledger;
        state.accountLedgerAccountId = action.payload.accountId;
      })
      .addCase(fetchAccountLedger.rejected, (state, action) => {
        state.loadingAccountLedger = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil buku besar akun.";
      })
            // AKUN KAS BANK

      // FETCH
      .addCase(fetchAkunKasBank.pending, (state) => {
        state.loadingAkunKasBank = true;
        state.error = null;
      })
      .addCase(fetchAkunKasBank.fulfilled, (state, action) => {
        state.loadingAkunKasBank = false;
        state.akunKasBank = action.payload;
      })
      .addCase(fetchAkunKasBank.rejected, (state, action) => {
        state.loadingAkunKasBank = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil akun kas bank.";
      })

      // FETCH DETAIL
      .addCase(fetchAkunKasBankDetail.pending, (state) => {
        state.loadingAkunKasBankDetail = true;
        state.error = null;
      })
      .addCase(fetchAkunKasBankDetail.fulfilled, (state, action) => {
        state.loadingAkunKasBankDetail = false;
        state.detailAkunKasBank = action.payload;
      })
      .addCase(fetchAkunKasBankDetail.rejected, (state, action) => {
        state.loadingAkunKasBankDetail = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil detail akun kas bank.";
      })

      // CREATE
      .addCase(createAkunKasBank.pending, (state) => {
        state.loadingCreateAkunKasBank = true;
        state.error = null;
      })
      .addCase(createAkunKasBank.fulfilled, (state, action) => {
        state.loadingCreateAkunKasBank = false;
        state.akunKasBank.unshift(action.payload);
        state.detailAkunKasBank = action.payload;
      })
      .addCase(createAkunKasBank.rejected, (state, action) => {
        state.loadingCreateAkunKasBank = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal membuat akun kas bank.";
      })

      // UPDATE
      .addCase(updateAkunKasBank.pending, (state) => {
        state.loadingUpdateAkunKasBank = true;
        state.error = null;
      })
      .addCase(updateAkunKasBank.fulfilled, (state, action) => {
        state.loadingUpdateAkunKasBank = false;

        const index = state.akunKasBank.findIndex(
          (item) =>
            item.id_akun_kas_bank === action.payload.id_akun_kas_bank,
        );

        if (index !== -1) {
          state.akunKasBank[index] = action.payload;
        }

        state.detailAkunKasBank = action.payload;
      })
      .addCase(updateAkunKasBank.rejected, (state, action) => {
        state.loadingUpdateAkunKasBank = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal memperbarui akun kas bank.";
      })

      // DELETE
      .addCase(deleteAkunKasBank.pending, (state) => {
        state.loadingDeleteAkunKasBank = true;
        state.error = null;
      })
      .addCase(deleteAkunKasBank.fulfilled, (state, action) => {
        state.loadingDeleteAkunKasBank = false;

        state.akunKasBank = state.akunKasBank.filter(
          (item) => item.id_akun_kas_bank !== action.payload,
        );

        if (
          state.detailAkunKasBank?.id_akun_kas_bank === action.payload
        ) {
          state.detailAkunKasBank = null;
        }
      })
      .addCase(deleteAkunKasBank.rejected, (state, action) => {
        state.loadingDeleteAkunKasBank = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal menghapus akun kas bank.";
      })
  },
});

export const akuntansiActions = akuntansiSlice.actions;

export const {
  setJournalDetail,
  clearAccountingError: clearAkuntansiError,
  clearAccountingReports: clearAkuntansiReports,
  clearAccountLedger,
} = akuntansiSlice.actions;

export default akuntansiSlice.reducer;