
import type {
  MerchandiseCategory,
  MerchandiseItem,
  MerchandisePurchase,
  MerchandiseSale,
  PersediaanMovement,
} from "../../types/cooperative-modules";
import { apiRequest } from "./client";

export interface PersediaanItemListQuery {
  search?: string;
  categoryId?: string;
  lowStockOnly?: boolean;
}

export interface PersediaanPurchaseListQuery {
  from?: string;
  to?: string;
  status?: MerchandisePurchase["status"];
}

export interface PersediaanSaleListQuery {
  from?: string;
  to?: string;
  status?: MerchandiseSale["status"];
  memberId?: string;
}

export interface PersediaanMovementQuery {
  itemId?: string;
  from?: string;
  to?: string;
}

export interface MonthlyPersediaanRecapRow {
  itemId: string;
  itemCode: string;
  itemName: string;
  openingQuantity: number;
  openingValue: number;
  quantityIn: number;
  valueIn: number;
  quantityOut: number;
  valueOut: number;
  closingQuantity: number;
  unitCost: number;
  closingValue: number;
}

export interface MonthlyPersediaanRecapQuery {
  year: number;
  month: number;
}

export type SavePersediaanCategoryDto = Omit<
  MerchandiseCategory,
  "id"
> & {
  id?: string;
};

export type CreatePersediaanItemDto = Omit<
  MerchandiseItem,
  "id" | "currentStock" | "averageCost"
>;

export type CreatePersediaanPurchaseDto = Omit<
  MerchandisePurchase,
  "id" | "number" | "status" | "recordedBy"
>;

export type CreatePersediaanSaleDto = Omit<
  MerchandiseSale,
  "id" | "number" | "status" | "recordedBy"
>;

function handleServiceError(error: unknown, fallback: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(fallback);
}

export const persediaanApi = {
  // STOCK CATEGORIES
  categories: async (): Promise<MerchandiseCategory[]> => {
    try {
      return await apiRequest<MerchandiseCategory[]>("/kategori-barang");
    } catch (error) {
      handleServiceError(error, "Gagal mengambil kategori barang.");
    }
  },

  saveCategory: async (
    data: SavePersediaanCategoryDto,
  ): Promise<MerchandiseCategory> => {
    try {
      return await apiRequest<MerchandiseCategory>(
        data.id
          ? `/kategori-barang/${encodeURIComponent(data.id)}`
          : "/kategori-barang",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan kategori barang.");
    }
  },

  // STOCK ITEMS
  listItems: async (
    query?: PersediaanItemListQuery,
  ): Promise<MerchandiseItem[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.search) params.set("search", query.search);
      if (query?.categoryId) params.set("categoryId", query.categoryId);

      if (query?.lowStockOnly !== undefined) {
        params.set("lowStockOnly", String(query.lowStockOnly));
      }

      return await apiRequest<MerchandiseItem[]>(
        `/barang${params.toString() ? `?${params.toString()}` : ""}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data stok barang.");
    }
  },

  createItem: async (
    data: CreatePersediaanItemDto,
  ): Promise<MerchandiseItem> => {
    try {
      return await apiRequest<MerchandiseItem>("/barang", {
        method: "POST",
        body: data,
      });
    } catch (error) {
      handleServiceError(error, "Gagal menambahkan barang.");
    }
  },

  updateItem: async (
    id: string,
    data: Partial<MerchandiseItem>,
  ): Promise<MerchandiseItem> => {
    try {
      return await apiRequest<MerchandiseItem>(
        `/barang/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: data,
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal memperbarui data barang.");
    }
  },

  adjustItemStock: async (
    id: string,
    data: { quantity: number; notes: string },
  ): Promise<MerchandiseItem> => {
    try {
      return await apiRequest<MerchandiseItem>(
        `/barang/${encodeURIComponent(id)}`,
        { method: "PATCH", body: data },
      );
    } catch (error) {
      handleServiceError(error, "Gagal menyesuaikan stok barang.");
    }
  },

  // STOCK PURCHASES
  purchases: async (
    query?: PersediaanPurchaseListQuery,
  ): Promise<MerchandisePurchase[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.from) params.set("from", query.from);
      if (query?.to) params.set("to", query.to);
      if (query?.status) params.set("status", query.status);

      return await apiRequest<MerchandisePurchase[]>(
        `/pembelian-barang${params.toString() ? `?${params.toString()}` : ""}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data pembelian barang.");
    }
  },

  createPurchase: async (
    data: CreatePersediaanPurchaseDto,
  ): Promise<MerchandisePurchase> => {
    try {
      return await apiRequest<MerchandisePurchase>("/pembelian-barang", {
        method: "POST",
        body: data,
      });
    } catch (error) {
      handleServiceError(error, "Gagal membuat pembelian barang.");
    }
  },

  receivePurchase: async (id: string): Promise<MerchandisePurchase> => {
    try {
      return await apiRequest<MerchandisePurchase>(
        `/pembelian-barang/${encodeURIComponent(id)}`,
        { method: "PATCH", body: { status: "RECEIVED" } },
      );
    } catch (error) {
      handleServiceError(error, "Gagal menerima barang pembelian.");
    }
  },

  postPurchase: async (
    id: string,
    cashBankAccountId: string,
  ): Promise<MerchandisePurchase> => {
    try {
      return await apiRequest<MerchandisePurchase>(
        `/pembelian-barang/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: { status: "POSTED", id_akun_kas_bank: cashBankAccountId },
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal memposting pembelian barang.");
    }
  },

  cancelPurchase: async (id: string): Promise<MerchandisePurchase> => {
    try {
      return await apiRequest<MerchandisePurchase>(
        `/pembelian-barang/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
    } catch (error) {
      handleServiceError(error, "Gagal membatalkan pembelian barang.");
    }
  },

  // STOCK SALES
  sales: async (
    query?: PersediaanSaleListQuery,
  ): Promise<MerchandiseSale[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.from) params.set("from", query.from);
      if (query?.to) params.set("to", query.to);
      if (query?.status) params.set("status", query.status);
      if (query?.memberId) params.set("memberId", query.memberId);

      return await apiRequest<MerchandiseSale[]>(
        `/penjualan-barang${params.toString() ? `?${params.toString()}` : ""}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data penjualan barang.");
    }
  },

  createSale: async (
    data: CreatePersediaanSaleDto,
  ): Promise<MerchandiseSale> => {
    try {
      return await apiRequest<MerchandiseSale>("/penjualan-barang", {
        method: "POST",
        body: data,
      });
    } catch (error) {
      handleServiceError(error, "Gagal membuat penjualan barang.");
    }
  },

  postSale: async (
    id: string,
    cashBankAccountId: string,
  ): Promise<MerchandiseSale> => {
    try {
      return await apiRequest<MerchandiseSale>(
        `/penjualan-barang/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: { status: "POSTED", id_akun_kas_bank: cashBankAccountId },
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal memposting penjualan barang.");
    }
  },

  completeSale: async (id: string): Promise<MerchandiseSale> => {
    try {
      return await apiRequest<MerchandiseSale>(
        `/penjualan-barang/${encodeURIComponent(id)}`,
        { method: "PATCH", body: { status: "COMPLETED" } },
      );
    } catch (error) {
      handleServiceError(error, "Gagal menyerahkan barang penjualan.");
    }
  },

  cancelSale: async (id: string): Promise<MerchandiseSale> => {
    try {
      return await apiRequest<MerchandiseSale>(
        `/penjualan-barang/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
    } catch (error) {
      handleServiceError(error, "Gagal membatalkan penjualan barang.");
    }
  },

  // STOCK MOVEMENTS
  movements: async (
    query?: PersediaanMovementQuery,
  ): Promise<PersediaanMovement[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.itemId) params.set("itemId", query.itemId);
      if (query?.from) params.set("from", query.from);
      if (query?.to) params.set("to", query.to);

      return await apiRequest<PersediaanMovement[]>(
        `/stock/movements${params.toString() ? `?${params.toString()}` : ""}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil pergerakan stok barang.");
    }
  },

  // MONTHLY STOCK RECAP
  monthlyRecap: async (
    year: number,
    month: number,
  ): Promise<MonthlyPersediaanRecapRow[]> => {
    try {
      return await apiRequest<MonthlyPersediaanRecapRow[]>(
        `/stock/reports/monthly-recap?year=${encodeURIComponent(String(year))}&month=${encodeURIComponent(String(month))}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil rekap stok bulanan.");
    }
  },
};
