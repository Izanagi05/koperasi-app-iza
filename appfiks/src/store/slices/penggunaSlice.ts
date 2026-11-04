import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { ManagedPengguna } from "../../types/cooperative-extra";
import { penggunaApi } from "../../services/api/usersApi";

type PenggunaState = {
  items: ManagedPengguna[];
  loading: boolean;
  error: string | null;
};

const initialState: PenggunaState = {
  items: [],
  loading: false,
  error: null,
};

type PenggunaThunkConfig = { rejectValue: string };
const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Gagal memproses data pengguna.";

export const fetchManagedPengguna = createAsyncThunk<
  ManagedPengguna[],
  void,
  PenggunaThunkConfig
>("pengguna/fetch", async (_, { rejectWithValue }) => {
  try {
    return await penggunaApi.list();
  } catch (error) {
    return rejectWithValue(errorMessage(error));
  }
});

export const setManagedPenggunaActive = createAsyncThunk<
  ManagedPengguna,
  { id: string; isActive: boolean },
  PenggunaThunkConfig
>("pengguna/setActive", async ({ id, isActive }, { rejectWithValue }) => {
  try {
    return await penggunaApi.setActive(id, isActive);
  } catch (error) {
    return rejectWithValue(errorMessage(error));
  }
});

const penggunaSlice = createSlice({
  name: "pengguna",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchManagedPengguna.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchManagedPengguna.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchManagedPengguna.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil pengguna.";
      })
      .addCase(setManagedPenggunaActive.fulfilled, (state, action) => {
        const index = state.items.findIndex((pengguna) => pengguna.id === action.payload.id);
        if (index !== -1) state.items[index] = action.payload;
      })
      .addCase(setManagedPenggunaActive.rejected, (state, action) => {
        state.error =
          action.payload ?? action.error.message ?? "Gagal memperbarui pengguna.";
      });
  },
});

export default penggunaSlice.reducer;
