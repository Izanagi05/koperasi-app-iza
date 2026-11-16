import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import type {
  MerchandiseCategory,
  MerchandiseItem,
  MerchandisePurchase,
  MerchandiseSale,
  PersediaanMovement,
} from "../../types/cooperative-modules";
import {
  persediaanApi,
  type SavePersediaanCategoryDto,
  type CreatePersediaanItemDto,
  type CreatePersediaanPurchaseDto,
  type CreatePersediaanSaleDto,
  type PersediaanItemListQuery,
  type PersediaanPurchaseListQuery,
  type PersediaanSaleListQuery,
  type PersediaanMovementQuery,
  type MonthlyPersediaanRecapRow,
} from "../../services/api/unitUsahaApi";

type PersediaanThunkConfig = {
  rejectValue: string;
};

// force: true = abaikan cache dan ambil ulang dari server.
interface FetchOptions {
  force?: boolean;
}

type FetchArg<T> = T & FetchOptions;

interface UpdatePersediaanItemDto {
  id: string;
  data: Partial<MerchandiseItem>;
}

interface MonthlyPersediaanRecapResult {
  year: number;
  month: number;
  rows: MonthlyPersediaanRecapRow[];
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data stok barang.";
}

// Ambil state persediaan di dalam condition (getState bertipe unknown).
function getStockState(getState: () => unknown): PersediaanState {
  return (getState() as { persediaan: PersediaanState }).persediaan;
}

function isForced(arg: unknown): boolean {
  return Boolean((arg as FetchOptions | undefined)?.force);
}

// Pisahkan opsi force dari query agar tidak ikut terkirim ke API.
function splitQuery<T extends object>(arg: FetchArg<T> | void): T | undefined {
  const { force, ...params } = (arg ?? {}) as FetchArg<T>;
  void force;
  return Object.keys(params).length > 0 ? (params as unknown as T) : undefined;
}

// STOCK CATEGORIES
export const fetchPersediaanCategories = createAsyncThunk<
  MerchandiseCategory[],
  FetchOptions | void,
  PersediaanThunkConfig
>(
  "persediaan/fetchCategories",
  async (_, { rejectWithValue }) => {
    try {
      return await persediaanApi.categories();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getStockState(getState);
      return isForced(arg) || !(state.categoriesLoaded || state.loadingCategories);
    },
  },
);

export const savePersediaanCategory = createAsyncThunk<
  MerchandiseCategory,
  SavePersediaanCategoryDto,
  PersediaanThunkConfig
>("persediaan/saveCategory", async (data, { rejectWithValue }) => {
  try {
    return await persediaanApi.saveCategory(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// STOCK ITEMS
export const fetchPersediaanItems = createAsyncThunk<
  MerchandiseItem[],
  FetchArg<PersediaanItemListQuery> | void,
  PersediaanThunkConfig
>(
  "persediaan/fetchItems",
  async (query, { rejectWithValue }) => {
    try {
      return await persediaanApi.listItems(splitQuery(query));
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getStockState(getState);
      return isForced(arg) || !(state.itemsLoaded || state.loadingItems);
    },
  },
);

export const createPersediaanItem = createAsyncThunk<
  MerchandiseItem,
  CreatePersediaanItemDto,
  PersediaanThunkConfig
>("persediaan/createItem", async (data, { rejectWithValue }) => {
  try {
    return await persediaanApi.createItem(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updatePersediaanItem = createAsyncThunk<
  MerchandiseItem,
  UpdatePersediaanItemDto,
  PersediaanThunkConfig
>("persediaan/updateItem", async ({ id, data }, { rejectWithValue }) => {
  try {
    return await persediaanApi.updateItem(id, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const adjustPersediaanItem = createAsyncThunk<
  MerchandiseItem,
  { id: string; quantity: number; notes: string },
  PersediaanThunkConfig
>("persediaan/adjustItem", async ({ id, ...data }, { rejectWithValue }) => {
  try {
    return await persediaanApi.adjustItemStock(id, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// STOCK PURCHASES
export const fetchPersediaanPurchases = createAsyncThunk<
  MerchandisePurchase[],
  FetchArg<PersediaanPurchaseListQuery> | void,
  PersediaanThunkConfig
>(
  "persediaan/fetchPurchases",
  async (query, { rejectWithValue }) => {
    try {
      return await persediaanApi.purchases(splitQuery(query));
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getStockState(getState);
      return isForced(arg) || !(state.purchasesLoaded || state.loadingPurchases);
    },
  },
);

export const createPersediaanPurchase = createAsyncThunk<
  MerchandisePurchase,
  CreatePersediaanPurchaseDto,
  PersediaanThunkConfig
>("persediaan/createPurchase", async (data, { rejectWithValue }) => {
  try {
    return await persediaanApi.createPurchase(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const receivePersediaanPurchase = createAsyncThunk<
  MerchandisePurchase,
  string,
  PersediaanThunkConfig
>("persediaan/receivePurchase", async (id, { rejectWithValue }) => {
  try {
    return await persediaanApi.receivePurchase(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const postPersediaanPurchase = createAsyncThunk<
  MerchandisePurchase,
  { id: string; cashBankAccountId: string },
  PersediaanThunkConfig
>("persediaan/postPurchase", async ({ id, cashBankAccountId }, { rejectWithValue }) => {
  try {
    return await persediaanApi.postPurchase(id, cashBankAccountId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const cancelPersediaanPurchase = createAsyncThunk<
  MerchandisePurchase,
  string,
  PersediaanThunkConfig
>("persediaan/cancelPurchase", async (id, { rejectWithValue }) => {
  try {
    return await persediaanApi.cancelPurchase(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// STOCK SALES
export const fetchPersediaanSales = createAsyncThunk<
  MerchandiseSale[],
  FetchArg<PersediaanSaleListQuery> | void,
  PersediaanThunkConfig
>(
  "persediaan/fetchSales",
  async (query, { rejectWithValue }) => {
    try {
      return await persediaanApi.sales(splitQuery(query));
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getStockState(getState);
      return isForced(arg) || !(state.salesLoaded || state.loadingSales);
    },
  },
);

export const createPersediaanSale = createAsyncThunk<
  MerchandiseSale,
  CreatePersediaanSaleDto,
  PersediaanThunkConfig
>("persediaan/createSale", async (data, { rejectWithValue }) => {
  try {
    return await persediaanApi.createSale(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const postPersediaanSale = createAsyncThunk<
  MerchandiseSale,
  { id: string; cashBankAccountId: string },
  PersediaanThunkConfig
>("persediaan/postSale", async ({ id, cashBankAccountId }, { rejectWithValue }) => {
  try {
    return await persediaanApi.postSale(id, cashBankAccountId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const completePersediaanSale = createAsyncThunk<
  MerchandiseSale,
  string,
  PersediaanThunkConfig
>("persediaan/completeSale", async (id, { rejectWithValue }) => {
  try {
    return await persediaanApi.completeSale(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const cancelPersediaanSale = createAsyncThunk<
  MerchandiseSale,
  string,
  PersediaanThunkConfig
>("persediaan/cancelSale", async (id, { rejectWithValue }) => {
  try {
    return await persediaanApi.cancelSale(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// STOCK MOVEMENTS
export const fetchPersediaanMovements = createAsyncThunk<
  PersediaanMovement[],
  FetchArg<PersediaanMovementQuery> | void,
  PersediaanThunkConfig
>(
  "persediaan/fetchMovements",
  async (query, { rejectWithValue }) => {
    try {
      return await persediaanApi.movements(splitQuery(query));
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getStockState(getState);
      return isForced(arg) || !(state.movementsLoaded || state.loadingMovements);
    },
  },
);

// MONTHLY STOCK RECAP
export const fetchMonthlyPersediaanRecap = createAsyncThunk<
  MonthlyPersediaanRecapResult,
  { year: number; month: number } & FetchOptions,
  PersediaanThunkConfig
>(
  "persediaan/fetchMonthlyRecap",
  async ({ year, month }, { rejectWithValue }) => {
    try {
      const rows = await persediaanApi.monthlyRecap(year, month);

      return {
        year,
        month,
        rows,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    // Cache per bulan: hanya ambil ulang jika tahun/bulan berbeda dari yang tersimpan.
    condition: (arg, { getState }) => {
      const state = getStockState(getState);
      return (
        isForced(arg) ||
        state.monthlyRecapYear !== arg.year ||
        state.monthlyRecapMonth !== arg.month
      );
    },
  },
);

// STATE
interface PersediaanState {
  categories: MerchandiseCategory[];
  items: MerchandiseItem[];
  purchases: MerchandisePurchase[];
  sales: MerchandiseSale[];
  movements: PersediaanMovement[];
  monthlyRecap: MonthlyPersediaanRecapRow[];
  monthlyRecapYear: number | null;
  monthlyRecapMonth: number | null;

  // Penanda data sudah pernah berhasil diambil (dasar cache per halaman).
  categoriesLoaded: boolean;
  itemsLoaded: boolean;
  purchasesLoaded: boolean;
  salesLoaded: boolean;
  movementsLoaded: boolean;

  loadingCategories: boolean;
  loadingSaveCategory: boolean;
  loadingItems: boolean;
  loadingCreateItem: boolean;
  loadingUpdateItem: boolean;
  loadingPurchases: boolean;
  loadingCreatePurchase: boolean;
  loadingReceivePurchase: boolean;
  loadingPostPurchase: boolean;
  loadingSales: boolean;
  loadingCreateSale: boolean;
  loadingPostSale: boolean;
  loadingMovements: boolean;
  loadingMonthlyRecap: boolean;
  error: string | null;
}

const initialState: PersediaanState = {
  categories: [],
  items: [],
  purchases: [],
  sales: [],
  movements: [],
  monthlyRecap: [],
  monthlyRecapYear: null,
  monthlyRecapMonth: null,

  categoriesLoaded: false,
  itemsLoaded: false,
  purchasesLoaded: false,
  salesLoaded: false,
  movementsLoaded: false,

  loadingCategories: false,
  loadingSaveCategory: false,
  loadingItems: false,
  loadingCreateItem: false,
  loadingUpdateItem: false,
  loadingPurchases: false,
  loadingCreatePurchase: false,
  loadingReceivePurchase: false,
  loadingPostPurchase: false,
  loadingSales: false,
  loadingCreateSale: false,
  loadingPostSale: false,
  loadingMovements: false,
  loadingMonthlyRecap: false,
  error: null,
};

// Stok/HPP berubah di server -> data turunan harus diambil ulang saat halamannya dibuka lagi.
function invalidateStockData(state: PersediaanState) {
  state.itemsLoaded = false;
  state.movementsLoaded = false;
  state.monthlyRecapYear = null;
  state.monthlyRecapMonth = null;
}

const persediaanSlice = createSlice({
  name: "persediaan",
  initialState,
  reducers: {
    categorySaved: (state, action: PayloadAction<MerchandiseCategory>) => {
      const index = state.categories.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.categories.unshift(action.payload);
      else state.categories[index] = action.payload;
    },

    itemSaved: (state, action: PayloadAction<MerchandiseItem>) => {
      const index = state.items.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.items.unshift(action.payload);
      else state.items[index] = action.payload;
    },

    purchaseSaved: (state, action: PayloadAction<MerchandisePurchase>) => {
      const index = state.purchases.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.purchases.unshift(action.payload);
      else state.purchases[index] = action.payload;
    },

    saleSaved: (state, action: PayloadAction<MerchandiseSale>) => {
      const index = state.sales.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.sales.unshift(action.payload);
      else state.sales[index] = action.payload;
    },

    movementsAdded: (state, action: PayloadAction<PersediaanMovement[]>) => {
      state.movements.unshift(...action.payload);
    },

    updateStockItemLocal: (
      state,
      action: PayloadAction<
        Partial<MerchandiseItem> & Pick<MerchandiseItem, "id">
      >,
    ) => {
      const index = state.items.findIndex(
        (item) => String(item.id) === String(action.payload.id),
      );

      if (index !== -1) {
        state.items[index] = {
          ...state.items[index],
          ...action.payload,
        };
      }
    },

    clearStockError: (state) => {
      state.error = null;
    },

    clearMonthlyStockRecap: (state) => {
      state.monthlyRecap = [];
      state.monthlyRecapYear = null;
      state.monthlyRecapMonth = null;
    },

    // Panggil saat logout / ganti user agar halaman mengambil data baru.
    invalidatePersediaanCache: (state) => {
      state.categoriesLoaded = false;
      state.itemsLoaded = false;
      state.purchasesLoaded = false;
      state.salesLoaded = false;
      state.movementsLoaded = false;
      state.monthlyRecapYear = null;
      state.monthlyRecapMonth = null;
    },
  },

  extraReducers: (builder) => {
    builder
      // FETCH CATEGORIES
      .addCase(fetchPersediaanCategories.pending, (state) => {
        state.loadingCategories = true;
        state.error = null;
      })
      .addCase(fetchPersediaanCategories.fulfilled, (state, action) => {
        state.loadingCategories = false;
        state.categoriesLoaded = true;
        state.categories = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchPersediaanCategories.rejected, (state, action) => {
        state.loadingCategories = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil kategori barang.";
      })

      // SAVE CATEGORY
      .addCase(savePersediaanCategory.pending, (state) => {
        state.loadingSaveCategory = true;
        state.error = null;
      })
      .addCase(savePersediaanCategory.fulfilled, (state, action) => {
        state.loadingSaveCategory = false;

        const index = state.categories.findIndex(
          (category) => String(category.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.categories[index] = action.payload;
        } else {
          state.categories.unshift(action.payload);
        }
      })
      .addCase(savePersediaanCategory.rejected, (state, action) => {
        state.loadingSaveCategory = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyimpan kategori barang.";
      })

      // FETCH ITEMS
      .addCase(fetchPersediaanItems.pending, (state) => {
        state.loadingItems = true;
        state.error = null;
      })
      .addCase(fetchPersediaanItems.fulfilled, (state, action) => {
        state.loadingItems = false;
        state.itemsLoaded = true;
        state.items = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchPersediaanItems.rejected, (state, action) => {
        state.loadingItems = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil data stok barang.";
      })

      // CREATE ITEM
      .addCase(createPersediaanItem.pending, (state) => {
        state.loadingCreateItem = true;
        state.error = null;
      })
      .addCase(createPersediaanItem.fulfilled, (state, action) => {
        state.loadingCreateItem = false;
        state.items.unshift(action.payload);
        // HPP awal bisa membentuk mutasi stok awal di server.
        state.movementsLoaded = false;
        state.monthlyRecapYear = null;
        state.monthlyRecapMonth = null;
      })
      .addCase(createPersediaanItem.rejected, (state, action) => {
        state.loadingCreateItem = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menambahkan barang.";
      })

      // UPDATE ITEM
      .addCase(updatePersediaanItem.pending, (state) => {
        state.loadingUpdateItem = true;
        state.error = null;
      })
      .addCase(updatePersediaanItem.fulfilled, (state, action) => {
        state.loadingUpdateItem = false;

        const index = state.items.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updatePersediaanItem.rejected, (state, action) => {
        state.loadingUpdateItem = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memperbarui barang.";
      })

      .addCase(adjustPersediaanItem.fulfilled, (state, action) => {
        const index = state.items.findIndex(
          (item) => item.id === action.payload.id,
        );

        if (index !== -1) state.items[index] = action.payload;

        // Opname menambah mutasi penyesuaian di server.
        state.movementsLoaded = false;
        state.monthlyRecapYear = null;
        state.monthlyRecapMonth = null;
      })
      .addCase(adjustPersediaanItem.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyesuaikan stok.";
      })

      // FETCH PURCHASES
      .addCase(fetchPersediaanPurchases.pending, (state) => {
        state.loadingPurchases = true;
        state.error = null;
      })
      .addCase(fetchPersediaanPurchases.fulfilled, (state, action) => {
        state.loadingPurchases = false;
        state.purchasesLoaded = true;
        state.purchases = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchPersediaanPurchases.rejected, (state, action) => {
        state.loadingPurchases = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil pembelian barang.";
      })

      // CREATE PURCHASE
      .addCase(createPersediaanPurchase.pending, (state) => {
        state.loadingCreatePurchase = true;
        state.error = null;
      })
      .addCase(createPersediaanPurchase.fulfilled, (state, action) => {
        state.loadingCreatePurchase = false;
        state.purchases.unshift(action.payload);
      })
      .addCase(createPersediaanPurchase.rejected, (state, action) => {
        state.loadingCreatePurchase = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membuat pembelian barang.";
      })

      // RECEIVE PURCHASE
      .addCase(receivePersediaanPurchase.pending, (state) => {
        state.loadingReceivePurchase = true;
        state.error = null;
      })
      .addCase(receivePersediaanPurchase.fulfilled, (state, action) => {
        state.loadingReceivePurchase = false;

        const index = state.purchases.findIndex(
          (purchase) => String(purchase.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.purchases[index] = action.payload;
        } else {
          state.purchases.unshift(action.payload);
        }

        // Stok & HPP barang berubah.
        invalidateStockData(state);
      })
      .addCase(receivePersediaanPurchase.rejected, (state, action) => {
        state.loadingReceivePurchase = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menerima barang pembelian.";
      })

      // POST PURCHASE
      .addCase(postPersediaanPurchase.pending, (state) => {
        state.loadingPostPurchase = true;
        state.error = null;
      })
      .addCase(postPersediaanPurchase.fulfilled, (state, action) => {
        state.loadingPostPurchase = false;

        const index = state.purchases.findIndex(
          (purchase) => String(purchase.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.purchases[index] = action.payload;
        } else {
          state.purchases.unshift(action.payload);
        }
      })
      .addCase(postPersediaanPurchase.rejected, (state, action) => {
        state.loadingPostPurchase = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memposting pembelian barang.";
      })

      .addCase(cancelPersediaanPurchase.fulfilled, (state, action) => {
        const index = state.purchases.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) state.purchases[index] = action.payload;
      })
      .addCase(cancelPersediaanPurchase.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan pembelian.";
      })

      // FETCH SALES
      .addCase(fetchPersediaanSales.pending, (state) => {
        state.loadingSales = true;
        state.error = null;
      })
      .addCase(fetchPersediaanSales.fulfilled, (state, action) => {
        state.loadingSales = false;
        state.salesLoaded = true;
        state.sales = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchPersediaanSales.rejected, (state, action) => {
        state.loadingSales = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil penjualan barang.";
      })

      // CREATE SALE
      .addCase(createPersediaanSale.pending, (state) => {
        state.loadingCreateSale = true;
        state.error = null;
      })
      .addCase(createPersediaanSale.fulfilled, (state, action) => {
        state.loadingCreateSale = false;
        state.sales.unshift(action.payload);
      })
      .addCase(createPersediaanSale.rejected, (state, action) => {
        state.loadingCreateSale = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membuat penjualan barang.";
      })

      // POST SALE
      .addCase(postPersediaanSale.pending, (state) => {
        state.loadingPostSale = true;
        state.error = null;
      })
      .addCase(postPersediaanSale.fulfilled, (state, action) => {
        state.loadingPostSale = false;

        const index = state.sales.findIndex(
          (sale) => String(sale.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.sales[index] = action.payload;
        } else {
          state.sales.unshift(action.payload);
        }
      })
      .addCase(postPersediaanSale.rejected, (state, action) => {
        state.loadingPostSale = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memposting penjualan barang.";
      })

      .addCase(completePersediaanSale.fulfilled, (state, action) => {
        const index = state.sales.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) state.sales[index] = action.payload;

        // Barang diserahkan -> stok berkurang.
        invalidateStockData(state);
      })
      .addCase(completePersediaanSale.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyerahkan barang.";
      })

      .addCase(cancelPersediaanSale.fulfilled, (state, action) => {
        const index = state.sales.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) state.sales[index] = action.payload;
      })
      .addCase(cancelPersediaanSale.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan penjualan.";
      })

      // FETCH STOCK MOVEMENTS
      .addCase(fetchPersediaanMovements.pending, (state) => {
        state.loadingMovements = true;
        state.error = null;
      })
      .addCase(fetchPersediaanMovements.fulfilled, (state, action) => {
        state.loadingMovements = false;
        state.movementsLoaded = true;
        state.movements = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchPersediaanMovements.rejected, (state, action) => {
        state.loadingMovements = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil pergerakan stok.";
      })

      // FETCH MONTHLY RECAP
      .addCase(fetchMonthlyPersediaanRecap.pending, (state) => {
        state.loadingMonthlyRecap = true;
        state.error = null;
      })
      .addCase(fetchMonthlyPersediaanRecap.fulfilled, (state, action) => {
        state.loadingMonthlyRecap = false;
        state.monthlyRecap = action.payload.rows;
        state.monthlyRecapYear = action.payload.year;
        state.monthlyRecapMonth = action.payload.month;
      })
      .addCase(fetchMonthlyPersediaanRecap.rejected, (state, action) => {
        state.loadingMonthlyRecap = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil rekap stok bulanan.";
      });
  },
});

export const persediaanActions = persediaanSlice.actions;

export const {
  updateStockItemLocal: updatePersediaanItemLocal,
  clearStockError: clearPersediaanError,
  clearMonthlyStockRecap: clearMonthlyPersediaanRecap,
  invalidatePersediaanCache,
} = persediaanSlice.actions;

export default persediaanSlice.reducer;