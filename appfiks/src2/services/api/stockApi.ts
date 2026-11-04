import type {
  MerchandiseCategory,
  MerchandiseItem,
  MerchandisePurchase,
  MerchandiseSale,
  StockMovement,
} from "../../types/cooperative-modules";
import { apiRequest } from "./client";

export const stockApi = {
  categories: () => apiRequest<MerchandiseCategory[]>("/stock/categories"),
  saveCategory: (data: Omit<MerchandiseCategory, "id"> & { id?: string }) =>
    apiRequest<MerchandiseCategory>(
      data.id
        ? `/stock/categories/${encodeURIComponent(data.id)}`
        : "/stock/categories",
      {
        method: data.id ? "PUT" : "POST",
        body: data,
      },
    ),
  listItems: (query?: {
    search?: string;
    categoryId?: string;
    lowStockOnly?: boolean;
  }) => {
    const params = new URLSearchParams();
    if (query?.search) params.set("search", query.search);
    if (query?.categoryId) params.set("categoryId", query.categoryId);
    if (query?.lowStockOnly !== undefined)
      params.set("lowStockOnly", String(query.lowStockOnly));
    return apiRequest<MerchandiseItem[]>(
      `/stock/items${params.toString() ? `?${params}` : ""}`,
    );
  },
  createItem: (
    data: Omit<MerchandiseItem, "id" | "currentStock" | "averageCost">,
  ) =>
    apiRequest<MerchandiseItem>("/stock/items", { method: "POST", body: data }),
  updateItem: (id: string, data: Partial<MerchandiseItem>) =>
    apiRequest<MerchandiseItem>(`/stock/items/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: data,
    }),
  purchases: (query?: {
    from?: string;
    to?: string;
    status?: MerchandisePurchase["status"];
  }) => {
    const params = new URLSearchParams();
    if (query?.from) params.set("from", query.from);
    if (query?.to) params.set("to", query.to);
    if (query?.status) params.set("status", query.status);
    return apiRequest<MerchandisePurchase[]>(
      `/stock/purchases${params.toString() ? `?${params}` : ""}`,
    );
  },
  createPurchase: (
    data: Omit<MerchandisePurchase, "id" | "number" | "status" | "recordedBy">,
  ) =>
    apiRequest<MerchandisePurchase>("/stock/purchases", {
      method: "POST",
      body: data,
    }),
  receivePurchase: (id: string) =>
    apiRequest<MerchandisePurchase>(
      `/stock/purchases/${encodeURIComponent(id)}/receive`,
      { method: "POST" },
    ),
  postPurchase: (id: string) =>
    apiRequest<MerchandisePurchase>(
      `/stock/purchases/${encodeURIComponent(id)}/post`,
      { method: "POST" },
    ),
  sales: (query?: {
    from?: string;
    to?: string;
    status?: MerchandiseSale["status"];
    memberId?: string;
  }) => {
    const params = new URLSearchParams();
    if (query?.from) params.set("from", query.from);
    if (query?.to) params.set("to", query.to);
    if (query?.status) params.set("status", query.status);
    if (query?.memberId) params.set("memberId", query.memberId);
    return apiRequest<MerchandiseSale[]>(
      `/stock/sales${params.toString() ? `?${params}` : ""}`,
    );
  },
  createSale: (
    data: Omit<MerchandiseSale, "id" | "number" | "status" | "recordedBy">,
  ) =>
    apiRequest<MerchandiseSale>("/stock/sales", { method: "POST", body: data }),
  postSale: (id: string) =>
    apiRequest<MerchandiseSale>(`/stock/sales/${encodeURIComponent(id)}/post`, {
      method: "POST",
    }),
  movements: (query?: { itemId?: string; from?: string; to?: string }) => {
    const params = new URLSearchParams();
    if (query?.itemId) params.set("itemId", query.itemId);
    if (query?.from) params.set("from", query.from);
    if (query?.to) params.set("to", query.to);
    return apiRequest<StockMovement[]>(
      `/stock/movements${params.toString() ? `?${params}` : ""}`,
    );
  },
  monthlyRecap: (year: number, month: number) =>
    apiRequest<
      Array<{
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
      }>
    >(`/stock/reports/monthly-recap?year=${year}&month=${month}`),
};
