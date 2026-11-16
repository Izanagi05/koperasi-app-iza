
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
  type JenisSimpanan,
  type SaveJenisSimpananDto,
} from "../../services/api/simpananApi";
import { isCacheFresh } from "../cacheGuards";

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
  (SimpananListQuery & { force?: boolean }) | void,
  SimpananThunkConfig
>(
  "simpanan/fetchSavings",
  async (query, { rejectWithValue }) => {
    try {
      const cleanQuery = query ? { ...query } : undefined;
      if (cleanQuery && "force" in cleanQuery) {
        delete cleanQuery.force;
      }
      return await simpananApi.list(cleanQuery || undefined);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (query, { getState }) => {
      if (query && query.force) return true;
      const state = getState() as { simpanan?: SimpananState };
      if (state.simpanan?.loadingAll) return false;
      if (
        !query?.memberId &&
        state.simpanan &&
        state.simpanan.allItems.length > 0 &&
        isCacheFresh(state.simpanan.lastFetchedSavings)
      ) {
        return false;
      }
      return true;
    },
  },
);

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

// SUBMIT MEMBER SAVINGS DEPOSIT (QRIS / TUNAI)
// export const submitSavingsDeposit = createAsyncThunk<
//   { transaction: SimpananTransaksi; message: string },
//   {
//     memberId: string;
//     memberName: string;
//     type: SimpananTransaksi["type"];
//     amount: number;
//     paymentMethod: "QRIS" | "TUNAI" | string;
//     id_jenis_simpanan?: number | string;
//     id_simpanan?: number | string;
//     proofImage?: string;
//     notes?: string;
//     recordedBy?: string;
//   },
//   SimpananThunkConfig
// >("simpanan/submitSavingsDeposit", async (data, { rejectWithValue }) => {
//   try {
//     const today = new Date().toISOString().split("T")[0];
//     const refNum = `DEP-${Date.now().toString().slice(-6)}`;
//     const newTx: SimpananTransaksi = {
//       id: `SAV-${Date.now()}`,
//       referenceNumber: refNum,
//       memberId: data.memberId,
//       memberName: data.memberName,
//       type: data.type,
//       amount: data.amount,
//       status: "PENDING_VERIFIKASI",
//       paymentMethod: data.paymentMethod,
//       proofImageUrl: data.proofImage,
//       transactionDate: today,
//       recordedBy: data.recordedBy || data.memberName,
//       notes: data.notes || `Setoran ${data.type} mandiri via ${data.paymentMethod}`,
//     };
//     const res = await simpananApi.submitDeposit(data);
//     return {
//       transaction: newTx,
//       message: res.message || "Setoran simpanan dan bukti transfer berhasil dikirim. Menunggu verifikasi Bendahara.",
//     };
//   } catch (error) {
//     return rejectWithValue(getErrorMessage(error));
//   }
// });


export const submitSavingsDeposit = createAsyncThunk<
  { transaction: SimpananTransaksi; message: string },
  {
    memberId: string;
    memberName: string;
    type: SimpananTransaksi["type"] | string;
    amount: number;
    paymentMethod: "QRIS" | "TRANSFER" | "TUNAI" | string;
    id_jenis_simpanan?: number | string;
    id_simpanan?: number | string;
    proofImage?: File | string;
    notes?: string;
    isPending?: boolean;
    recordedBy?: string;
    jenis_transaksi?: "setor" | "tarik";
  },
  SimpananThunkConfig
>(
  "simpanan/submitSavingsDeposit",
  async (data, { rejectWithValue }) => {
    try {
      const response = await simpananApi.submitDeposit(data);

      if (!response.data) {
        throw new Error(
          "Transaksi tidak ditemukan pada respons server.",
        );
      }

      return {
        transaction: response.data as SimpananTransaksi,
        message: response.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// VERIFY SAVINGS DEPOSIT (ADMIN/BENDAHARA)
export const verifySavingsDeposit = createAsyncThunk<
  { id: string; isApproved: boolean; rejectionReason?: string; verifiedAt: string },
  {
    savingsId: string;
    isApproved: boolean;
    rejectionReason?: string;
  },
  SimpananThunkConfig
>("simpanan/verifySavingsDeposit", async ({ savingsId, isApproved, rejectionReason }, { rejectWithValue }) => {
  try {
    await simpananApi.verifyDeposit(savingsId, isApproved, rejectionReason);
    const today = new Date().toISOString().split("T")[0];
    return {
      id: savingsId,
      isApproved,
      rejectionReason,
      verifiedAt: today,
    };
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
  (SimpananAccountListQuery & { force?: boolean }) | void,
  SimpananThunkConfig
>(
  "simpanan/fetchSavingsAccounts",
  async (query, { rejectWithValue }) => {
    try {
      return await simpananApi.listAccounts(query || undefined);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (query, { getState }) => {
      if (query && "force" in query && query.force) return true;
      const state = getState() as { simpanan?: SimpananState };
      if (state.simpanan && state.simpanan.accounts.length > 0) {
        return false;
      }
      return true;
    },
  },
);

// FETCH SAVINGS RULES
export const fetchSimpananRules = createAsyncThunk<
  SimpananRule[],
  (SimpananRuleListQuery & { force?: boolean }) | void,
  SimpananThunkConfig
>(
  "simpanan/fetchSavingsRules",
  async (query, { rejectWithValue }) => {
    try {
      return await simpananApi.listRules(query || undefined);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (query, { getState }) => {
      if (query && "force" in query && query.force) return true;
      const state = getState() as { simpanan?: SimpananState };
      if (state.simpanan && state.simpanan.rules.length > 0) {
        return false;
      }
      return true;
    },
  },
);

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
// ============================================================
// CRUD JENIS SIMPANAN
// ============================================================

// FETCH JENIS SIMPANAN

export const fetchJenisSimpanan = createAsyncThunk<
  JenisSimpanan[],
  { force?: boolean } | void,
  SimpananThunkConfig
>(
  "simpanan/fetchJenisSimpanan",
  async (_, { rejectWithValue }) => {
    try {
      return await simpananApi.listJenisSimpanan();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (options, { getState }) => {
      if (options && options.force) return true;
      const state = getState() as { simpanan?: SimpananState };
      if (
        state.simpanan &&
        state.simpanan.jenisSimpananLoaded &&
        state.simpanan.jenisSimpananItems.length > 0
      ) {
        return false;
      }
      return true;
    },
  },
);

// CREATE JENIS SIMPANAN

export const createJenisSimpanan = createAsyncThunk<
  JenisSimpanan,
  SaveJenisSimpananDto,
  SimpananThunkConfig
>(
  "simpanan/createJenisSimpanan",
  async (data, { rejectWithValue }) => {
    try {
      return await simpananApi.createJenisSimpanan(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// UPDATE JENIS SIMPANAN

export const updateJenisSimpanan = createAsyncThunk<
  JenisSimpanan,
  {
    id_jenis_simpanan: number;
    data: SaveJenisSimpananDto;
  },
  SimpananThunkConfig
>(
  "simpanan/updateJenisSimpanan",
  async (
    { id_jenis_simpanan, data },
    { rejectWithValue },
  ) => {
    try {
      return await simpananApi.updateJenisSimpanan(
        id_jenis_simpanan,
        data,
      );
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// DELETE JENIS SIMPANAN

export const deleteJenisSimpanan = createAsyncThunk<
  number,
  number,
  SimpananThunkConfig
>(
  "simpanan/deleteJenisSimpanan",
  async (id, { rejectWithValue }) => {
    try {
      await simpananApi.deleteJenisSimpanan(id);
      return id;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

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
  jenisSimpananItems: JenisSimpanan[];
  jenisSimpananLoaded: boolean;
  loadingJenisSimpanan: boolean;
  loadingJenisSimpananMutation: boolean;
  jenisSimpananError: string | null;
  lastFetchedSavings: number | null;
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
  jenisSimpananItems: [],
  jenisSimpananLoaded: false,
  loadingJenisSimpanan: false,
  loadingJenisSimpananMutation: false,
  jenisSimpananError: null,
  lastFetchedSavings: null,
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
        state.lastFetchedSavings = Date.now();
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
        state.lastFetchedSavings = null;
      })
      .addCase(createSimpananTransaksi.rejected, (state, action) => {
        state.loadingCreate = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membuat transaksi simpanan.";
      })

      // SUBMIT SAVINGS DEPOSIT (MEMBER)
      .addCase(submitSavingsDeposit.fulfilled, (state, action) => {
        state.allItems.unshift(action.payload.transaction);
        state.lastFetchedSavings = null;
      })

      // VERIFY SAVINGS DEPOSIT (ADMIN)
      
.addCase(verifySavingsDeposit.fulfilled, (state, action) => {
  const {
    id,
    isApproved,
    rejectionReason,
    verifiedAt,
  } = action.payload;

  state.allItems = state.allItems.map((item) => {
    const transactionId =
      item.id_transaksi_simpanan ?? item.id;

    if (String(transactionId) !== String(id)) {
      return item;
    }

    return {
      ...item,
      status: (isApproved ? "diterima" : "ditolak") as any,
      verifiedAt,
      rejectionReason: !isApproved
        ? rejectionReason ||
          "Bukti transfer tidak valid atau dana tidak masuk."
        : undefined,
    };
  });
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
      })
            // ========================================================
      // FETCH JENIS SIMPANAN
      // ========================================================

      .addCase(fetchJenisSimpanan.pending, (state) => {
        state.loadingJenisSimpanan = true;
        state.jenisSimpananError = null;
      })

      .addCase(fetchJenisSimpanan.fulfilled, (state, action) => {
        state.loadingJenisSimpanan = false;
        state.jenisSimpananLoaded = true;
        state.jenisSimpananItems = action.payload;
      })

      .addCase(fetchJenisSimpanan.rejected, (state, action) => {
        state.loadingJenisSimpanan = false;
        state.jenisSimpananLoaded = false;
        state.jenisSimpananError =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data jenis simpanan.";
      })

      // ========================================================
      // CREATE JENIS SIMPANAN
      // ========================================================

      .addCase(createJenisSimpanan.pending, (state) => {
        state.loadingJenisSimpananMutation = true;
        state.jenisSimpananError = null;
      })

      .addCase(createJenisSimpanan.fulfilled, (state, action) => {
        state.loadingJenisSimpananMutation = false;

        state.jenisSimpananItems = [
          action.payload,
          ...state.jenisSimpananItems.filter(
            (item) =>
              item.id_jenis_simpanan !==
              action.payload.id_jenis_simpanan,
          ),
        ];
      })

      .addCase(createJenisSimpanan.rejected, (state, action) => {
        state.loadingJenisSimpananMutation = false;
        state.jenisSimpananError =
          action.payload ??
          action.error.message ??
          "Gagal menambahkan jenis simpanan.";
      })

      // ========================================================
      // UPDATE JENIS SIMPANAN
      // ========================================================

      .addCase(updateJenisSimpanan.pending, (state) => {
        state.loadingJenisSimpananMutation = true;
        state.jenisSimpananError = null;
      })

      .addCase(updateJenisSimpanan.fulfilled, (state, action) => {
        state.loadingJenisSimpananMutation = false;

        state.jenisSimpananItems = state.jenisSimpananItems.map(
          (item) =>
            item.id_jenis_simpanan ===
            action.payload.id_jenis_simpanan
              ? action.payload
              : item,
        );
      })

      .addCase(updateJenisSimpanan.rejected, (state, action) => {
        state.loadingJenisSimpananMutation = false;
        state.jenisSimpananError =
          action.payload ??
          action.error.message ??
          "Gagal memperbarui jenis simpanan.";
      })

      // ========================================================
      // DELETE JENIS SIMPANAN
      // ========================================================

      .addCase(deleteJenisSimpanan.pending, (state) => {
        state.loadingJenisSimpananMutation = true;
        state.jenisSimpananError = null;
      })

      .addCase(deleteJenisSimpanan.fulfilled, (state, action) => {
        state.loadingJenisSimpananMutation = false;

        state.jenisSimpananItems =
          state.jenisSimpananItems.filter(
            (item) =>
              item.id_jenis_simpanan !== action.payload,
          );
      })

      .addCase(deleteJenisSimpanan.rejected, (state, action) => {
        state.loadingJenisSimpananMutation = false;
        state.jenisSimpananError =
          action.payload ??
          action.error.message ??
          "Gagal menghapus jenis simpanan.";
      });
  }
});

export const {
  addSavingsTransactionLocal: addSimpananTransaksiLocal,
  clearSavingsError: clearSimpananError,
  clearMemberSavingsSummary: clearAnggotaSimpananSummary,
} = simpananSlice.actions;

export default simpananSlice.reducer;
