import { useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import PageHeader from "@/components/common/PageHeader";
import PersediaanStatCards from "@/components/stock/PersediaanStatCards";
import PersediaanQuickLinks from "@/components/stock/PersediaanQuickLinks";
import PersediaanRestockList from "@/components/stock/PersediaanRestockList";

import {
  fetchPersediaanCategories,
  fetchPersediaanItems,
  fetchPersediaanPurchases,
  fetchPersediaanSales,
} from "@/store/slices/persediaanSlice";

import {
  toArray,
  normalizeCategory,
  normalizeItem,
  normalizePurchase,
  normalizeSale,
  getStockValue,
  getLowStockItems,
  getMonthSales,
  getDraftDocumentCount,
} from "@/services/ops/persediaanOps";

export default function AdminPersediaanIndexPage() {
  const dispatch = useAppDispatch();

  const persediaan = useAppSelector((state) => state.persediaan);

  useEffect(() => {
    void dispatch(fetchPersediaanCategories());
    void dispatch(fetchPersediaanItems());
    void dispatch(fetchPersediaanPurchases());
    void dispatch(fetchPersediaanSales());
  }, [dispatch]);

  const categories = useMemo(
    () =>
      toArray(persediaan.categories).map(normalizeCategory),
    [persediaan.categories],
  );

  const items = useMemo(
    () =>
      toArray(persediaan.items).map((item) =>
        normalizeItem(item, categories),
      ),
    [persediaan.items, categories],
  );

  const purchases = useMemo(
    () =>
      toArray(persediaan.purchases).map(normalizePurchase),
    [persediaan.purchases],
  );

  const sales = useMemo(
    () =>
      toArray(persediaan.sales).map(normalizeSale),
    [persediaan.sales],
  );

  const lowStockItems = useMemo(
    () => getLowStockItems(items),
    [items],
  );

  const inventoryValue = useMemo(
    () => getStockValue(items),
    [items],
  );

  const monthlySales = useMemo(
    () => getMonthSales(sales),
    [sales],
  );

  const draftCount = useMemo(
    () => getDraftDocumentCount(purchases, sales),
    [purchases, sales],
  );

  const isLoading =
    persediaan.loadingItems ||
    persediaan.loadingCategories ||
    persediaan.loadingPurchases ||
    persediaan.loadingSales;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Persediaan Barang Dagangan"
        description="Kelola katalog barang, pembelian, penjualan, dan pergerakan stok koperasi."
      />

      {persediaan.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {persediaan.error}
        </div>
      )}

      {isLoading && items.length === 0 ? (
        <div className="rounded-xl border bg-white px-5 py-10 text-center text-sm text-gray-500">
          Memuat data persediaan...
        </div>
      ) : (
        <>
          <PersediaanStatCards
            inventoryValue={inventoryValue}
            totalItems={items.length}
            lowStockCount={lowStockItems.length}
            monthlySales={monthlySales}
            draftCount={draftCount}
          />

          <PersediaanQuickLinks
            itemCount={items.length}
            categoryCount={categories.length}
            purchaseCount={purchases.length}
            saleCount={sales.length}
          />

          <PersediaanRestockList items={lowStockItems} />
        </>
      )}

      {items.some((item) => item.averageCost <= 0) && (
        <p className="text-xs text-amber-700">
          Catatan: sebagian barang belum memiliki data HPP/harga beli rata-rata.
          Nilai persediaan pada ringkasan dapat lebih rendah dari nilai sebenarnya.
        </p>
      )}

      {items.some((item) => item.minimumStock === null) && (
        <p className="text-xs text-gray-500">
          Batas stok minimum belum tersedia untuk sebagian barang, sehingga
          barang tersebut belum dapat masuk peringatan restok.
        </p>
      )}
    </div>
  );
}