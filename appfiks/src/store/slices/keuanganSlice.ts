
import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { CashTransaksi } from "../../types";
import type {
  CashBankAccount,
  KeuanganTransaksi,
  OperatingExpense,
} from "../../types/cooperative-modules";
import type { KeuanganCategory } from "../../types/cooperative-extra";
import type { RootState } from "../index";

import {
  keuanganApi,
  type CashTransaksiListQuery,
  type KeuanganTransaksiListQuery,
  type OperatingExpenseListQuery,
  type CreateCashTransaksiDto,
  type CreateKeuanganTransaksiDto,
  type SaveCashBankAccountDto,
  type SaveKeuanganCategoryDto,
  type CreateOperatingExpenseDto,
  type PayOperatingExpenseDto,
  type KeuanganOverview,
} from "../../services/api/keuanganApi";

type KeuanganThunkConfig = {
  state: RootState;
  rejectValue: string;
};

interface VerifyTransaksiDto {
  id: string;
  verifiedBy: string;
}

interface VerifyExpenseDto {
  id: string;
  notes?: string;
}

interface PayExpenseDto {
  id: string;
  data: PayOperatingExpenseDto;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data keuangan.";
}

export const fetchKeuanganCategories = createAsyncThunk<
  KeuanganCategory[],
  { force?: boolean } | void,
  KeuanganThunkConfig
>(
  "keuangan/fetchCategories",
  async (_, { rejectWithValue }) => {
    try {
      return await keuanganApi.categories();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (options, { getState }) => {
      if (options && options.force) return true;
      const state = getState();
      if (state.keuangan && state.keuangan.categories.length > 0) {
        return false;
      }
      return true;
    },
  },
);

export const saveKeuanganCategory = createAsyncThunk<
  KeuanganCategory,
  SaveKeuanganCategoryDto,
  KeuanganThunkConfig
>("keuangan/saveCategory", async (data, { rejectWithValue }) => {
  try {
    return await keuanganApi.saveCategory(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// FETCH CASH TRANSACTIONS
export const fetchCashTransaksi = createAsyncThunk<
  CashTransaksi[],
  CashTransaksiListQuery | void,
  KeuanganThunkConfig
>(
  "keuangan/fetchCashTransactions",
  async (query, { rejectWithValue }) => {
    try {
      return await keuanganApi.listCashTransactions(query || undefined);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// CREATE CASH TRANSACTION
export const createCashTransaksi = createAsyncThunk<
  CashTransaksi,
  CreateCashTransaksiDto,
  KeuanganThunkConfig
>(
  "keuangan/createCashTransaction",
  async (data, { rejectWithValue }) => {
    try {
      return await keuanganApi.createCashTransaction(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// FETCH FINANCE TRANSACTIONS
export const fetchKeuanganTransaksi = createAsyncThunk<
  KeuanganTransaksi[],
  KeuanganTransaksiListQuery | void,
  KeuanganThunkConfig
>(
  "keuangan/fetchFinanceTransactions",
  async (query, { rejectWithValue }) => {
    try {
      return await keuanganApi.transactions(query || undefined);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// CREATE FINANCE TRANSACTION
export const createKeuanganTransaksi = createAsyncThunk<
  KeuanganTransaksi,
  CreateKeuanganTransaksiDto,
  KeuanganThunkConfig
>(
  "keuangan/createFinanceTransaction",
  async (data, { rejectWithValue }) => {
    try {
      return await keuanganApi.createTransaction(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// VERIFY FINANCE TRANSACTION
export const verifyKeuanganTransaksi = createAsyncThunk<
  KeuanganTransaksi,
  VerifyTransaksiDto,
  KeuanganThunkConfig
>(
  "keuangan/verifyFinanceTransaction",
  async ({ id, verifiedBy }, { rejectWithValue }) => {
    try {
      return await keuanganApi.verifyTransaction(id, verifiedBy);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// POST FINANCE TRANSACTION
export const postKeuanganTransaksi = createAsyncThunk<
  KeuanganTransaksi,
  string,
  KeuanganThunkConfig
>(
  "keuangan/postFinanceTransaction",
  async (id, { rejectWithValue }) => {
    try {
      return await keuanganApi.postTransaction(id);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const cancelKeuanganTransaksi = createAsyncThunk<
  KeuanganTransaksi,
  string,
  KeuanganThunkConfig
>("keuangan/cancelTransaction", async (id, { rejectWithValue }) => {
  try {
    return await keuanganApi.cancelTransaction(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// FETCH CASH/BANK ACCOUNTS
export const fetchCashBankAccounts = createAsyncThunk<
  CashBankAccount[],
  boolean | { force?: boolean; activeOnly?: boolean } | void,
  KeuanganThunkConfig
>(
  "keuangan/fetchCashBankAccounts",
  async (arg, { rejectWithValue }) => {
    try {
      const activeOnly = typeof arg === "boolean" ? arg : arg?.activeOnly ?? true;
      return await keuanganApi.cashBankAccounts(activeOnly);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      if (arg && typeof arg === "object" && arg.force) return true;
      const state = getState();
      if (state.keuangan && state.keuangan.cashBankAccounts.length > 0) {
        return false;
      }
      return true;
    },
  },
);

// SAVE CASH/BANK ACCOUNT
export const saveCashBankAccount = createAsyncThunk<
  CashBankAccount,
  SaveCashBankAccountDto,
  KeuanganThunkConfig
>(
  "keuangan/saveCashBankAccount",
  async (data, { rejectWithValue }) => {
    try {
      return await keuanganApi.saveCashBankAccount(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// FETCH OPERATING EXPENSES
export const fetchOperatingExpenses = createAsyncThunk<
  OperatingExpense[],
  OperatingExpenseListQuery | void,
  KeuanganThunkConfig
>(
  "keuangan/fetchOperatingExpenses",
  async (query, { rejectWithValue }) => {
    try {
      return await keuanganApi.expenses(query || undefined);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// CREATE OPERATING EXPENSE
export const createOperatingExpense = createAsyncThunk<
  OperatingExpense,
  CreateOperatingExpenseDto,
  KeuanganThunkConfig
>(
  "keuangan/createOperatingExpense",
  async (data, { rejectWithValue }) => {
    try {
      return await keuanganApi.createExpense(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// APPROVE OPERATING EXPENSE
export const approveOperatingExpense = createAsyncThunk<
  OperatingExpense,
  VerifyExpenseDto,
  KeuanganThunkConfig
>(
  "keuangan/approveOperatingExpense",
  async ({ id, notes }, { rejectWithValue }) => {
    try {
      return await keuanganApi.approveExpense(id, notes);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// PAY OPERATING EXPENSE
export const payOperatingExpense = createAsyncThunk<
  OperatingExpense,
  PayExpenseDto,
  KeuanganThunkConfig
>(
  "keuangan/payOperatingExpense",
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await keuanganApi.payExpense(id, data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const cancelOperatingExpense = createAsyncThunk<
  OperatingExpense,
  string,
  KeuanganThunkConfig
>("keuangan/cancelOperatingExpense", async (id, { rejectWithValue }) => {
  try {
    return await keuanganApi.cancelExpense(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// FETCH FINANCE OVERVIEW
export const fetchKeuanganOverview = createAsyncThunk<
  KeuanganOverview,
  number | void,
  KeuanganThunkConfig
>(
  "keuangan/fetchFinanceOverview",
  async (_year, { getState, rejectWithValue }) => {
    try {
      try {
        const liveOverview = await keuanganApi.getOverview();
        if (liveOverview) {
          return liveOverview;
        }
      } catch {}

      const state = getState();
      const saldoKas = state.keuangan.cashBankAccounts.reduce(
        (total, account) => {
          const movements = state.keuangan.transactions.reduce(
            (balance = 0, transaction) => {
              if (
                transaction.status !== "POSTED" ||
                (account.openingBalanceDate &&
                  transaction.date < account.openingBalanceDate)
              ) return balance;
              if (transaction.direction === "TRANSFER") {
                if (transaction.sourceCashBankAccountId === account.id) {
                  return balance - transaction.amount;
                }
                if (transaction.targetCashBankAccountId === account.id) {
                  return balance + transaction.amount;
                }
                return balance;
              }
              if (transaction.cashBankAccountId !== account.id) return balance;
              return (
                balance +
                (transaction.direction === "INCOME"
                  ? transaction.amount
                  : -transaction.amount)
              );
            },
            account.openingBalance ?? 0,
          );
          return total + (movements ?? 0);
        },
        0,
      );
      const totalSimpanan = state.simpanan.allItems.reduce(
        (total, transaction) => total + transaction.amount,
        0,
      );
      const activeLoans = state.pinjaman.allItems.filter(
        (loan) => loan.status === "ACTIVE" || loan.status === "EXTENDED",
      );
      const totalPiutang = activeLoans.reduce(
        (total, loan) => total + loan.remainingBalance,
        0,
      );
      const adminCategoryIds = new Set(
        state.keuangan.categories
          .filter(
            (category) =>
              category.direction === "INCOME" &&
              category.code.toUpperCase().includes("ADMIN"),
          )
          .map((category) => category.id),
      );
      const pendapatanAdmin = state.keuangan.transactions
        .filter(
          (transaction) =>
            transaction.status === "POSTED" &&
            transaction.direction === "INCOME" &&
            adminCategoryIds.has(transaction.categoryId),
        )
        .reduce((total, transaction) => total + transaction.amount, 0);

      return {
        totalAset: saldoKas + totalPiutang,
        totalSimpanan,
        totalPiutang,
        saldoKas,
        pendapatanAdmin,
        activeMembersCount: state.anggota.allItems.filter(
          (member) => member.status === "ACTIVE",
        ).length,
        activeLoansCount: activeLoans.length,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// STATE
interface KeuanganState {
  categories: KeuanganCategory[];
  cashTransactions: CashTransaksi[];
  transactions: KeuanganTransaksi[];
  cashBankAccounts: CashBankAccount[];
  expenses: OperatingExpense[];
  overview: KeuanganOverview | null;

  loadingCashTransactions: boolean;
  loadingCreateCashTransaction: boolean;

  loadingTransactions: boolean;
  loadingCreateTransaction: boolean;
  loadingVerifyTransaction: boolean;
  loadingPostTransaction: boolean;

  loadingCashBankAccounts: boolean;
  loadingSaveCashBankAccount: boolean;

  loadingExpenses: boolean;
  loadingCreateExpense: boolean;
  loadingApproveExpense: boolean;
  loadingPayExpense: boolean;

  loadingOverview: boolean;
  error: string | null;
}

const initialState: KeuanganState = {
  categories: [],
  cashTransactions: [],
  transactions: [],
  cashBankAccounts: [],
  expenses: [],
  overview: null,

  loadingCashTransactions: false,
  loadingCreateCashTransaction: false,

  loadingTransactions: false,
  loadingCreateTransaction: false,
  loadingVerifyTransaction: false,
  loadingPostTransaction: false,

  loadingCashBankAccounts: false,
  loadingSaveCashBankAccount: false,

  loadingExpenses: false,
  loadingCreateExpense: false,
  loadingApproveExpense: false,
  loadingPayExpense: false,

  loadingOverview: false,
  error: null,
};

const keuanganSlice = createSlice({
  name: "keuangan",
  initialState,

  reducers: {
    transactionSaved: (state, action: PayloadAction<KeuanganTransaksi>) => {
      const index = state.transactions.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.transactions.unshift(action.payload);
      else state.transactions[index] = action.payload;
    },

    accountSaved: (state, action: PayloadAction<CashBankAccount>) => {
      const index = state.cashBankAccounts.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.cashBankAccounts.unshift(action.payload);
      else state.cashBankAccounts[index] = action.payload;
    },

    categorySaved: (state, action: PayloadAction<KeuanganCategory>) => {
      const index = state.categories.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.categories.unshift(action.payload);
      else state.categories[index] = action.payload;
    },

    expenseSaved: (state, action: PayloadAction<OperatingExpense>) => {
      const index = state.expenses.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.expenses.unshift(action.payload);
      else state.expenses[index] = action.payload;
    },

    addCashTransactionLocal: (
      state,
      action: PayloadAction<CashTransaksi>,
    ) => {
      state.cashTransactions.unshift(action.payload);
    },

    updateCashTransactionLocal: (
      state,
      action: PayloadAction<
        Partial<CashTransaksi> & Pick<CashTransaksi, "id">
      >,
    ) => {
      const index = state.cashTransactions.findIndex(
        (item) => String(item.id) === String(action.payload.id),
      );

      if (index !== -1) {
        state.cashTransactions[index] = {
          ...state.cashTransactions[index],
          ...action.payload,
        };
      }
    },

    updateFinanceTransactionLocal: (
      state,
      action: PayloadAction<
        Partial<KeuanganTransaksi> & Pick<KeuanganTransaksi, "id">
      >,
    ) => {
      const index = state.transactions.findIndex(
        (item) => String(item.id) === String(action.payload.id),
      );

      if (index !== -1) {
        state.transactions[index] = {
          ...state.transactions[index],
          ...action.payload,
        };
      }
    },

    updateOperatingExpenseLocal: (
      state,
      action: PayloadAction<
        Partial<OperatingExpense> & Pick<OperatingExpense, "id">
      >,
    ) => {
      const index = state.expenses.findIndex(
        (item) => String(item.id) === String(action.payload.id),
      );

      if (index !== -1) {
        state.expenses[index] = {
          ...state.expenses[index],
          ...action.payload,
        };
      }
    },

    clearFinanceError: (state) => {
      state.error = null;
    },

    clearFinanceOverview: (state) => {
      state.overview = null;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchKeuanganCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      })
      .addCase(fetchKeuanganCategories.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil kategori keuangan.";
      })
      .addCase(saveKeuanganCategory.fulfilled, (state, action) => {
        const index = state.categories.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (index === -1) state.categories.unshift(action.payload);
        else state.categories[index] = action.payload;
      })
      .addCase(saveKeuanganCategory.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyimpan kategori keuangan.";
      })
      // CASH TRANSACTIONS
      .addCase(fetchCashTransaksi.pending, (state) => {
        state.loadingCashTransactions = true;
        state.error = null;
      })
      .addCase(fetchCashTransaksi.fulfilled, (state, action) => {
        state.loadingCashTransactions = false;
        state.cashTransactions = action.payload;
      })
      .addCase(fetchCashTransaksi.rejected, (state, action) => {
        state.loadingCashTransactions = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil transaksi kas.";
      })

      // CREATE CASH TRANSACTION
      .addCase(createCashTransaksi.pending, (state) => {
        state.loadingCreateCashTransaction = true;
        state.error = null;
      })
      .addCase(createCashTransaksi.fulfilled, (state, action) => {
        state.loadingCreateCashTransaction = false;
        state.cashTransactions.unshift(action.payload);
      })
      .addCase(createCashTransaksi.rejected, (state, action) => {
        state.loadingCreateCashTransaction = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menambahkan transaksi kas.";
      })

      // FINANCE TRANSACTIONS
      .addCase(fetchKeuanganTransaksi.pending, (state) => {
        state.loadingTransactions = true;
        state.error = null;
      })
      .addCase(fetchKeuanganTransaksi.fulfilled, (state, action) => {
        state.loadingTransactions = false;
        state.transactions = action.payload;
      })
      .addCase(fetchKeuanganTransaksi.rejected, (state, action) => {
        state.loadingTransactions = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil transaksi keuangan.";
      })

      // CREATE FINANCE TRANSACTION
      .addCase(createKeuanganTransaksi.pending, (state) => {
        state.loadingCreateTransaction = true;
        state.error = null;
      })
      .addCase(createKeuanganTransaksi.fulfilled, (state, action) => {
        state.loadingCreateTransaction = false;
        state.transactions.unshift(action.payload);
      })
      .addCase(createKeuanganTransaksi.rejected, (state, action) => {
        state.loadingCreateTransaction = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membuat transaksi keuangan.";
      })

      // VERIFY FINANCE TRANSACTION
      .addCase(verifyKeuanganTransaksi.pending, (state) => {
        state.loadingVerifyTransaction = true;
        state.error = null;
      })
      .addCase(verifyKeuanganTransaksi.fulfilled, (state, action) => {
        state.loadingVerifyTransaction = false;

        const index = state.transactions.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.transactions[index] = action.payload;
        }
      })
      .addCase(verifyKeuanganTransaksi.rejected, (state, action) => {
        state.loadingVerifyTransaction = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memverifikasi transaksi.";
      })

      // POST FINANCE TRANSACTION
      .addCase(postKeuanganTransaksi.pending, (state) => {
        state.loadingPostTransaction = true;
        state.error = null;
      })
      .addCase(postKeuanganTransaksi.fulfilled, (state, action) => {
        state.loadingPostTransaction = false;

        const index = state.transactions.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.transactions[index] = action.payload;
        }
      })
      .addCase(postKeuanganTransaksi.rejected, (state, action) => {
        state.loadingPostTransaction = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memposting transaksi keuangan.";
      })
      .addCase(cancelKeuanganTransaksi.fulfilled, (state, action) => {
        const index = state.transactions.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (index !== -1) state.transactions[index] = action.payload;
      })
      .addCase(cancelKeuanganTransaksi.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan transaksi keuangan.";
      })

      // CASH/BANK ACCOUNTS
      .addCase(fetchCashBankAccounts.pending, (state) => {
        state.loadingCashBankAccounts = true;
        state.error = null;
      })
      .addCase(fetchCashBankAccounts.fulfilled, (state, action) => {
        state.loadingCashBankAccounts = false;
        state.cashBankAccounts = action.payload;
      })
      .addCase(fetchCashBankAccounts.rejected, (state, action) => {
        state.loadingCashBankAccounts = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil rekening kas dan bank.";
      })

      // SAVE CASH/BANK ACCOUNT
      .addCase(saveCashBankAccount.pending, (state) => {
        state.loadingSaveCashBankAccount = true;
        state.error = null;
      })
      .addCase(saveCashBankAccount.fulfilled, (state, action) => {
        state.loadingSaveCashBankAccount = false;

        const index = state.cashBankAccounts.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.cashBankAccounts[index] = action.payload;
        } else {
          state.cashBankAccounts.unshift(action.payload);
        }
      })
      .addCase(saveCashBankAccount.rejected, (state, action) => {
        state.loadingSaveCashBankAccount = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyimpan rekening kas dan bank.";
      })

      // OPERATING EXPENSES
      .addCase(fetchOperatingExpenses.pending, (state) => {
        state.loadingExpenses = true;
        state.error = null;
      })
      .addCase(fetchOperatingExpenses.fulfilled, (state, action) => {
        state.loadingExpenses = false;
        state.expenses = action.payload;
      })
      .addCase(fetchOperatingExpenses.rejected, (state, action) => {
        state.loadingExpenses = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil beban operasional.";
      })

      // CREATE OPERATING EXPENSE
      .addCase(createOperatingExpense.pending, (state) => {
        state.loadingCreateExpense = true;
        state.error = null;
      })
      .addCase(createOperatingExpense.fulfilled, (state, action) => {
        state.loadingCreateExpense = false;
        state.expenses.unshift(action.payload);
      })
      .addCase(createOperatingExpense.rejected, (state, action) => {
        state.loadingCreateExpense = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menambahkan beban operasional.";
      })

      // APPROVE OPERATING EXPENSE
      .addCase(approveOperatingExpense.pending, (state) => {
        state.loadingApproveExpense = true;
        state.error = null;
      })
      .addCase(approveOperatingExpense.fulfilled, (state, action) => {
        state.loadingApproveExpense = false;

        const index = state.expenses.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.expenses[index] = action.payload;
        }
      })
      .addCase(approveOperatingExpense.rejected, (state, action) => {
        state.loadingApproveExpense = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyetujui beban operasional.";
      })

      // PAY OPERATING EXPENSE
      .addCase(payOperatingExpense.pending, (state) => {
        state.loadingPayExpense = true;
        state.error = null;
      })
      .addCase(payOperatingExpense.fulfilled, (state, action) => {
        state.loadingPayExpense = false;

        const index = state.expenses.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.expenses[index] = action.payload;
        }
      })
      .addCase(payOperatingExpense.rejected, (state, action) => {
        state.loadingPayExpense = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membayar beban operasional.";
      })
      .addCase(cancelOperatingExpense.fulfilled, (state, action) => {
        const index = state.expenses.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (index !== -1) state.expenses[index] = action.payload;
      })
      .addCase(cancelOperatingExpense.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan pengajuan biaya.";
      })

      // FINANCE OVERVIEW
      .addCase(fetchKeuanganOverview.pending, (state) => {
        state.loadingOverview = true;
        state.error = null;
      })
      .addCase(fetchKeuanganOverview.fulfilled, (state, action) => {
        state.loadingOverview = false;
        state.overview = action.payload;
      })
      .addCase(fetchKeuanganOverview.rejected, (state, action) => {
        state.loadingOverview = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil ringkasan keuangan.";
      });
  },
});
export const keuanganActions = keuanganSlice.actions;

export const {
  addCashTransactionLocal: addCashTransaksiLocal,
  updateCashTransactionLocal: updateCashTransaksiLocal,
  updateFinanceTransactionLocal: updateKeuanganTransaksiLocal,
  updateOperatingExpenseLocal,
  clearFinanceError: clearKeuanganError,
  clearFinanceOverview: clearKeuanganOverview,
} = keuanganSlice.actions;

export default keuanganSlice.reducer;