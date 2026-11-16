import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { Anggota } from "../../types";
import type {
  AnggotaDocument,
  AnggotaStatusHistory,
  KeanggotaanVerificationRecord,
} from "../../types/cooperative-modules";

import {
  anggotaApi,
  type CreateAnggotaDto,
  type AnggotaListQuery,
  type UpdateAnggotaDto,
  type VerifyAnggotaDto,
  type ActivateAnggotaDto,
  type VerifyAnggotaDocumentDto,
  type TambahAnggotaLamaDto,
} from "../../services/api/anggotaApi";
import { createSimpananTransaksi } from "./simpananSlice";
import { isCacheFresh } from "../cacheGuards";

interface ThunkConfig {
  rejectValue: string;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data anggota.";
}

// GET ALL MEMBERS
export const fetchAnggota = createAsyncThunk<
  Anggota[],
  (AnggotaListQuery & { force?: boolean }) | void,
  ThunkConfig
>(
  "anggota/fetchMembers",
  async (query, { rejectWithValue }) => {
    try {
      const cleanQuery = query ? { ...query } : undefined;
      if (cleanQuery && "force" in cleanQuery) {
        delete cleanQuery.force;
      }
      return await anggotaApi.list(cleanQuery || undefined);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (query, { getState }) => {
      if (query && query.force) return true;
      const state = getState() as { anggota?: AnggotaState };
      if (state.anggota?.loadingAll) return false;
      // Mencegah double fetch: lewati jika data sudah ada dan masih fresh (< 30s)
      if (
        state.anggota &&
        state.anggota.allItems.length > 0 &&
        isCacheFresh(state.anggota.lastFetched)
      ) {
        return false;
      }
      return true;
    },
  },
);

// GET MEMBER DETAIL
export const fetchAnggotaDetail = createAsyncThunk<
  Anggota,
  string,
  ThunkConfig
>("anggota/fetchMemberDetail", async (anggotaId, { rejectWithValue }) => {
  try {
    return await anggotaApi.get(anggotaId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// CREATE MEMBER
// CREATE MEMBER
export const createAnggota = createAsyncThunk<
  Anggota,
  CreateAnggotaDto,
  ThunkConfig
>("anggota/createMember", async (data, { rejectWithValue }) => {
  try {
    return await anggotaApi.create(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// CREATE LEGACY MEMBER
export const tambahAnggotaLama = createAsyncThunk<
  Anggota,
  TambahAnggotaLamaDto,
  ThunkConfig
>("anggota/tambahAnggotaLama", async (data, { rejectWithValue }) => {
  try {
    return await anggotaApi.tambahAnggotaLama(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// UPDATE MEMBER
export const updateAnggota = createAsyncThunk<
  Anggota,
  UpdateAnggotaDto,
  ThunkConfig
>(
  "anggota/updateMember",
  async ({ memberId: anggotaId, data }, { rejectWithValue }) => {
    try {
      return await anggotaApi.update(anggotaId, data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// VERIFY MEMBERSHIP
export const verifyAnggota = createAsyncThunk<
  Anggota,
  VerifyAnggotaDto,
  ThunkConfig
>(
  "anggota/verifyMember",
  async ({ memberId: anggotaId, notes }, { rejectWithValue }) => {
    try {
      return await anggotaApi.verify(anggotaId, notes);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// ACTIVATE MEMBER AFTER BASIC SAVINGS
export const activateAnggotaAfterBasicSimpanan = createAsyncThunk<
  Anggota,
  ActivateAnggotaDto,
  ThunkConfig
>(
  "anggota/activateMemberAfterBasicSavings",
  async ({ memberId: anggotaId, payment }, { rejectWithValue }) => {
    try {
      return await anggotaApi.activateAfterBasicSavings(anggotaId, payment);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// GET MEMBER DOCUMENTS
export const fetchAnggotaDocuments = createAsyncThunk<
  AnggotaDocument[],
  string,
  ThunkConfig
>("anggota/fetchMemberDocuments", async (anggotaId, { rejectWithValue }) => {
  try {
    return await anggotaApi.documents(anggotaId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// UPLOAD MEMBER DOCUMENT
export const uploadAnggotaDocument = createAsyncThunk<
  AnggotaDocument,
  { memberId: string; data: FormData },
  ThunkConfig
>(
  "anggota/uploadMemberDocument",
  async ({ memberId: anggotaId, data }, { rejectWithValue }) => {
    try {
      return await anggotaApi.uploadDocument(anggotaId, data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// VERIFY MEMBER DOCUMENT
export const verifyAnggotaDocument = createAsyncThunk<
  AnggotaDocument,
  VerifyAnggotaDocumentDto,
  ThunkConfig
>(
  "anggota/verifyMemberDocument",
  async ({ memberId: anggotaId, documentId, data }, { rejectWithValue }) => {
    try {
      return await anggotaApi.verifyDocument(anggotaId, documentId, data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// GET MEMBERSHIP VERIFICATION HISTORY
export const fetchKeanggotaanVerificationHistory = createAsyncThunk<
  KeanggotaanVerificationRecord[],
  string,
  ThunkConfig
>(
  "anggota/fetchRiwayatVerifikasiKeanggotaan",
  async (anggotaId, { rejectWithValue }) => {
    try {
      return await anggotaApi.verificationHistory(anggotaId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// GET MEMBER STATUS HISTORY
export const fetchAnggotaStatusHistory = createAsyncThunk<
  AnggotaStatusHistory[],
  string,
  ThunkConfig
>(
  "anggota/fetchMemberStatusHistory",
  async (anggotaId, { rejectWithValue }) => {
    try {
      return await anggotaApi.statusHistory(anggotaId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

interface AnggotaState {
  allItems: Anggota[];
  detailMember: Anggota | null;
  editedMember: Anggota | null;
  currentMemberEdit: Anggota | null;

  documents: AnggotaDocument[];
  documentsByMemberId: Record<string, AnggotaDocument[]>;
  verificationHistory: KeanggotaanVerificationRecord[];
  statusHistory: AnggotaStatusHistory[];
  statusHistoryByMemberId: Record<string, AnggotaStatusHistory[]>;

  loadingAll: boolean;
  loadingDetail: boolean;
  loadingCreate: boolean;
  loadingCreateLegacy: boolean;
  loadingUpdate: boolean;
  loadingVerify: boolean;
  loadingActivation: boolean;
  loadingDocuments: boolean;
  loadingUploadDocument: boolean;
  loadingVerifyDocument: boolean;
  loadingVerificationHistory: boolean;
  loadingStatusHistory: boolean;

  lastFetched: number | null;
  error: string | null;
}

const initialState: AnggotaState = {
  allItems: [],
  detailMember: null,
  editedMember: null,
  currentMemberEdit: null,

  documents: [],
  documentsByMemberId: {},
  verificationHistory: [],
  statusHistory: [],
  statusHistoryByMemberId: {},

  loadingAll: false,
  loadingDetail: false,
  loadingCreate: false,
  loadingCreateLegacy: false,
  loadingUpdate: false,
  loadingVerify: false,
  loadingActivation: false,
  loadingDocuments: false,
  loadingUploadDocument: false,
  loadingVerifyDocument: false,
  loadingVerificationHistory: false,
  loadingStatusHistory: false,

  lastFetched: null,
  error: null,
};

const anggotaSlice = createSlice({
  name: "anggota",
  initialState,

  reducers: {
    setMember: (state, action: PayloadAction<Anggota | null>) => {
      state.currentMemberEdit = action.payload;
    },

    setMemberDetail: (state, action: PayloadAction<Anggota | null>) => {
      state.detailMember = action.payload;
    },

    addMemberLocal: (state, action: PayloadAction<Anggota>) => {
      state.allItems.unshift(action.payload);
    },

    updateMemberLocal: (
      state,
      action: PayloadAction<Partial<Anggota> & Pick<Anggota, "id">>,
    ) => {
      const index = state.allItems.findIndex(
        (anggota) => String(anggota.id) === String(action.payload.id),
      );

      if (index !== -1) {
        state.allItems[index] = {
          ...state.allItems[index],
          ...action.payload,
        };
      }

      if (
        state.detailMember &&
        String(state.detailMember.id) === String(action.payload.id)
      ) {
        state.detailMember = {
          ...state.detailMember,
          ...action.payload,
        };
      }
    },

    removeMemberLocal: (state, action: PayloadAction<string | number>) => {
      const deletedId = String(action.payload);

      state.allItems = state.allItems.filter(
        (anggota) => String(anggota.id) !== deletedId,
      );

      if (state.detailMember && String(state.detailMember.id) === deletedId) {
        state.detailMember = null;
      }

      if (
        state.currentMemberEdit &&
        String(state.currentMemberEdit.id) === deletedId
      ) {
        state.currentMemberEdit = null;
      }
    },

    clearMemberError: (state) => {
      state.error = null;
    },

    clearMemberDetail: (state) => {
      state.detailMember = null;
      state.documents = [];
      state.verificationHistory = [];
      state.statusHistory = [];
    },
  },

  extraReducers: (builder) => {
    builder
      // FETCH MEMBERS
      .addCase(fetchAnggota.pending, (state) => {
        state.loadingAll = true;
        state.error = null;
      })
      .addCase(fetchAnggota.fulfilled, (state, action) => {
        state.loadingAll = false;
        state.allItems = action.payload;
        state.lastFetched = Date.now();
      })
      .addCase(fetchAnggota.rejected, (state, action) => {
        state.loadingAll = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data anggota.";
      })

      // FETCH MEMBER DETAIL
      .addCase(fetchAnggotaDetail.pending, (state) => {
        state.loadingDetail = true;
        state.error = null;
      })
      .addCase(fetchAnggotaDetail.fulfilled, (state, action) => {
        state.loadingDetail = false;
        state.detailMember = action.payload;
        state.currentMemberEdit = action.payload;
      })
      .addCase(fetchAnggotaDetail.rejected, (state, action) => {
        state.loadingDetail = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil detail anggota.";
      })

      // CREATE MEMBER
      // CREATE MEMBER
      .addCase(createAnggota.pending, (state) => {
        state.loadingCreate = true;
        state.error = null;
      })
      .addCase(createAnggota.fulfilled, (state, action) => {
        state.loadingCreate = false;

        const index = state.allItems.findIndex(
          (anggota) => String(anggota.id) === String(action.payload.id),
        );

        if (index === -1) {
          state.allItems.unshift(action.payload);
        } else {
          state.allItems[index] = action.payload;
        }

        state.detailMember = action.payload;
        state.currentMemberEdit = action.payload;
        state.editedMember = null;
        state.lastFetched = null;
      })
      .addCase(createAnggota.rejected, (state, action) => {
        state.loadingCreate = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menambahkan anggota.";
      })
      // CREATE LEGACY MEMBER
      .addCase(tambahAnggotaLama.pending, (state) => {
        state.loadingCreateLegacy = true;
        state.error = null;
      })
      .addCase(tambahAnggotaLama.fulfilled, (state, action) => {
        state.loadingCreateLegacy = false;

        const index = state.allItems.findIndex(
          (anggota) => String(anggota.id) === String(action.payload.id),
        );

        if (index === -1) {
          state.allItems.unshift(action.payload);
        } else {
          state.allItems[index] = action.payload;
        }

        state.detailMember = action.payload;
        state.currentMemberEdit = action.payload;
        state.editedMember = null;
        state.lastFetched = null;
      })
      .addCase(tambahAnggotaLama.rejected, (state, action) => {
        state.loadingCreateLegacy = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menambahkan anggota lama.";
      })

      // UPDATE MEMBER
      .addCase(updateAnggota.pending, (state) => {
        state.loadingUpdate = true;
        state.error = null;
      })
      .addCase(updateAnggota.fulfilled, (state, action) => {
        state.loadingUpdate = false;

        const index = state.allItems.findIndex(
          (anggota) => String(anggota.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.allItems[index] = action.payload;
        }

        if (
          state.detailMember &&
          String(state.detailMember.id) === String(action.payload.id)
        ) {
          state.detailMember = action.payload;
        }

        state.currentMemberEdit = action.payload;
        state.editedMember = null;
        state.lastFetched = null;
      })
      .addCase(updateAnggota.rejected, (state, action) => {
        state.loadingUpdate = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memperbarui data anggota.";
      })

      // VERIFY MEMBERSHIP
      .addCase(verifyAnggota.pending, (state) => {
        state.loadingVerify = true;
        state.error = null;
      })
      .addCase(verifyAnggota.fulfilled, (state, action) => {
        state.loadingVerify = false;

        const index = state.allItems.findIndex(
          (anggota) => String(anggota.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.allItems[index] = action.payload;
        }

        if (
          state.detailMember &&
          String(state.detailMember.id) === String(action.payload.id)
        ) {
          state.detailMember = action.payload;
        }
        state.lastFetched = null;
      })
      .addCase(verifyAnggota.rejected, (state, action) => {
        state.loadingVerify = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memverifikasi anggota.";
      })

      // ACTIVATE MEMBER
      .addCase(activateAnggotaAfterBasicSimpanan.pending, (state) => {
        state.loadingActivation = true;
        state.error = null;
      })
      .addCase(activateAnggotaAfterBasicSimpanan.fulfilled, (state, action) => {
        state.loadingActivation = false;

        const index = state.allItems.findIndex(
          (anggota) => String(anggota.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.allItems[index] = action.payload;
        }

        if (
          state.detailMember &&
          String(state.detailMember.id) === String(action.payload.id)
        ) {
          state.detailMember = action.payload;
        }
      })
      .addCase(activateAnggotaAfterBasicSimpanan.rejected, (state, action) => {
        state.loadingActivation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengaktifkan anggota.";
      })

      // FETCH MEMBER DOCUMENTS
      .addCase(fetchAnggotaDocuments.pending, (state) => {
        state.loadingDocuments = true;
        state.error = null;
      })
      .addCase(fetchAnggotaDocuments.fulfilled, (state, action) => {
        state.loadingDocuments = false;
        state.documents = action.payload;
        state.documentsByMemberId[action.meta.arg] = action.payload;
      })
      .addCase(fetchAnggotaDocuments.rejected, (state, action) => {
        state.loadingDocuments = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil dokumen anggota.";
      })

      // UPLOAD MEMBER DOCUMENT
      .addCase(uploadAnggotaDocument.pending, (state) => {
        state.loadingUploadDocument = true;
        state.error = null;
      })
      .addCase(uploadAnggotaDocument.fulfilled, (state, action) => {
        state.loadingUploadDocument = false;
        state.documents.unshift(action.payload);

        const anggotaId = action.meta.arg.memberId;
        const anggotaDocuments = state.documentsByMemberId[anggotaId] ?? [];

        state.documentsByMemberId[anggotaId] = [
          action.payload,
          ...anggotaDocuments,
        ];
      })
      .addCase(uploadAnggotaDocument.rejected, (state, action) => {
        state.loadingUploadDocument = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengunggah dokumen anggota.";
      })

      // VERIFY MEMBER DOCUMENT
      .addCase(verifyAnggotaDocument.pending, (state) => {
        state.loadingVerifyDocument = true;
        state.error = null;
      })
      .addCase(verifyAnggotaDocument.fulfilled, (state, action) => {
        state.loadingVerifyDocument = false;

        const documentId = action.meta.arg.documentId;
        const index = state.documents.findIndex(
          (document) => String(document.id) === String(documentId),
        );

        if (index !== -1) {
          state.documents[index] = action.payload;
        }

        const anggotaId = action.meta.arg.memberId;
        const anggotaDocuments = state.documentsByMemberId[anggotaId] ?? [];

        const anggotaDocumentIndex = anggotaDocuments.findIndex(
          (document) => String(document.id) === String(documentId),
        );

        if (anggotaDocumentIndex !== -1) {
          anggotaDocuments[anggotaDocumentIndex] = action.payload;
        }
      })
      .addCase(verifyAnggotaDocument.rejected, (state, action) => {
        state.loadingVerifyDocument = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memverifikasi dokumen anggota.";
      })

      // FETCH VERIFICATION HISTORY
      .addCase(fetchKeanggotaanVerificationHistory.pending, (state) => {
        state.loadingVerificationHistory = true;
        state.error = null;
      })
      .addCase(
        fetchKeanggotaanVerificationHistory.fulfilled,
        (state, action) => {
          state.loadingVerificationHistory = false;
          state.verificationHistory = action.payload;
        },
      )
      .addCase(
        fetchKeanggotaanVerificationHistory.rejected,
        (state, action) => {
          state.loadingVerificationHistory = false;
          state.error =
            action.payload ??
            action.error.message ??
            "Gagal mengambil riwayat verifikasi anggota.";
        },
      )

      // FETCH STATUS HISTORY
      .addCase(fetchAnggotaStatusHistory.pending, (state) => {
        state.loadingStatusHistory = true;
        state.error = null;
      })
      .addCase(fetchAnggotaStatusHistory.fulfilled, (state, action) => {
        state.loadingStatusHistory = false;
        state.statusHistory = action.payload;
        state.statusHistoryByMemberId[action.meta.arg] = action.payload;
      })
      .addCase(fetchAnggotaStatusHistory.rejected, (state, action) => {
        state.loadingStatusHistory = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil riwayat status anggota.";
      })

      // UPDATE ANGGOTA TOTAL SP SECARA OPTIMIS KETIKA TRANSAKSI SP DICATAT
      .addCase(createSimpananTransaksi.fulfilled, (state, action) => {
        const tx = action.payload as any;
        if (!tx) return;
        const memberId = tx.id_anggota ?? tx.memberId;
        const amount = Number(tx.nominal ?? tx.amount ?? 0);
        const typeCode = String(
          tx.simpanan?.jenis_simpanan?.kode ??
          tx.simpanan?.jenisSimpanan?.kode ??
          tx.tipe ??
          tx.type ??
          tx.jenis_simpanan ??
          ""
        ).toUpperCase();
        const isSetor = !tx.jenis_transaksi || tx.jenis_transaksi === "setor";
        const isConfirmed = tx.status === "diterima" || tx.status === "CONFIRMED";

        if (memberId && typeCode === "POKOK" && isConfirmed) {
          const member = state.allItems.find(
            (m: any) => String(m.id ?? m.id_anggota) === String(memberId)
          );
          if (member) {
            const currentPaid = Number(
              member.total_simpanan_pokok ?? member.basicSavingsPaid ?? 0
            );
            const newPaid = isSetor
              ? currentPaid + amount
              : Math.max(0, currentPaid - amount);
            member.total_simpanan_pokok = newPaid;
            member.basicSavingsPaid = newPaid;
            if (
              newPaid >= 100_000 &&
              (member.status_keanggotaan === "menunggu_sp" ||
                member.status === "PAYMENT_PENDING")
            ) {
              member.status_keanggotaan = "aktif";
              member.status = "ACTIVE";
            }
          }
        }
      });
  },
});

export const {
  setMember: setAnggota,
  setMemberDetail: setAnggotaDetail,
  addMemberLocal: addAnggotaLocal,
  updateMemberLocal: updateAnggotaLocal,
  removeMemberLocal: removeAnggotaLocal,
  clearMemberError: clearAnggotaError,
  clearMemberDetail: clearAnggotaDetail,
} = anggotaSlice.actions;

export default anggotaSlice.reducer;
