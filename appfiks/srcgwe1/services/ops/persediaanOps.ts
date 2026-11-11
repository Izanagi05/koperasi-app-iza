export interface PersediaanItemView {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  categoryName: string;
  unit: string;
  sellingPrice: number;
  averageCost: number;
  currentStock: number;
  minimumStock: number | null;
  isActive: boolean;
}

export interface PersediaanCategoryView {
  id: string;
  name: string;
}

export interface PersediaanDocumentView {
  id: string;
  number: string;
  date: string;
  supplier?: string;
  customer?: string;
  total: number;
  status: string;
}

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object"
    ? (value as AnyRecord)
    : {};
}

/** Mendukung array biasa dan respons pagination Laravel. */
export function toArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];

  const outer = asRecord(value);
  const data = outer.data;

  if (Array.isArray(data)) return data as T[];

  const inner = asRecord(data);

  if (Array.isArray(inner.data)) {
    return inner.data as T[];
  }

  if (Array.isArray(outer.results)) {
    return outer.results as T[];
  }

  return [];
}

function numberOf(value: unknown): number {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
}

function stringOf(value: unknown): string {
  return value == null ? "" : String(value);
}

function firstValue(
  row: AnyRecord,
  ...keys: string[]
): unknown {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) {
      return row[key];
    }
  }

  return undefined;
}

export function normalizeCategory(
  value: unknown,
): PersediaanCategoryView {
  const row = asRecord(value);

  return {
    id: stringOf(
      firstValue(row, "id", "id_kategori_barang"),
    ),
    name: stringOf(firstValue(row, "name", "nama")),
  };
}

export function normalizeItem(
  value: unknown,
  categories: PersediaanCategoryView[] = [],
): PersediaanItemView {
  const row = asRecord(value);

  const categoryId = stringOf(
    firstValue(row, "categoryId", "id_kategori_barang"),
  );

  const category = categories.find(
    (item) => item.id === categoryId,
  );

  const minimumValue = firstValue(
    row,
    "minimumStock",
    "minimum_stock",
    "stok_minimum",
  );

  return {
    id: stringOf(firstValue(row, "id", "id_barang")),
    code: stringOf(firstValue(row, "code", "kode_barang")),
    name: stringOf(firstValue(row, "name", "nama_barang")),
    categoryId,
    categoryName:
      category?.name ??
      stringOf(
        firstValue(row, "categoryName", "nama_kategori"),
      ),
    unit: stringOf(firstValue(row, "unit", "satuan")),
    sellingPrice: numberOf(
      firstValue(
        row,
        "sellingPrice",
        "selling_price",
        "harga_jual_standar",
      ),
    ),
    averageCost: numberOf(
      firstValue(
        row,
        "averageCost",
        "average_cost",
        "harga_beli_rata_rata",
        "hpp",
        "harga_beli",
      ),
    ),
    currentStock: numberOf(
      firstValue(
        row,
        "currentStock",
        "current_stock",
        "stok_saat_ini",
      ),
    ),
    minimumStock:
      minimumValue == null ? null : numberOf(minimumValue),
    isActive:
      firstValue(row, "isActive", "is_active", "aktif") !== false &&
      firstValue(row, "isActive", "is_active", "aktif") !== 0,
  };
}

export function normalizePurchase(
  value: unknown,
): PersediaanDocumentView {
  const row = asRecord(value);

  return {
    id: stringOf(
      firstValue(row, "id", "id_pembelian_barang"),
    ),
    number: stringOf(
      firstValue(row, "number", "nomor_pembelian"),
    ),
    date: stringOf(
      firstValue(row, "date", "tanggal_pembelian"),
    ),
    supplier: stringOf(
      firstValue(row, "supplier", "nama_pemasok"),
    ),
    total: numberOf(
      firstValue(row, "total", "total_pembelian"),
    ),
    status: stringOf(row.status).toLowerCase(),
  };
}

export function normalizeSale(
  value: unknown,
): PersediaanDocumentView {
  const row = asRecord(value);

  return {
    id: stringOf(
      firstValue(row, "id", "id_penjualan_barang"),
    ),
    number: stringOf(
      firstValue(row, "number", "nomor_penjualan"),
    ),
    date: stringOf(
      firstValue(row, "date", "tanggal_penjualan"),
    ),
    customer: stringOf(
      firstValue(row, "customerName", "nama_pembeli"),
    ),
    total: numberOf(
      firstValue(row, "total", "total_penjualan"),
    ),
    status: stringOf(row.status).toLowerCase(),
  };
}

export function getStockValue(
  items: PersediaanItemView[],
): number {
  return items.reduce(
    (total, item) =>
      total + item.currentStock * item.averageCost,
    0,
  );
}

export function getLowStockItems(
  items: PersediaanItemView[],
): PersediaanItemView[] {
  return items.filter(
    (item) =>
      item.isActive &&
      item.minimumStock !== null &&
      item.currentStock <= item.minimumStock,
  );
}

export function getMonthSales(
  sales: PersediaanDocumentView[],
  date = new Date(),
): number {
  const month = `${date.getFullYear()}-${String(
    date.getMonth() + 1,
  ).padStart(2, "0")}`;

  return sales
    .filter(
      (sale) =>
        sale.date.slice(0, 7) === month &&
        !["cancelled", "dibatalkan"].includes(sale.status),
    )
    .reduce((total, sale) => total + sale.total, 0);
}

export function getDraftDocumentCount(
  purchases: PersediaanDocumentView[],
  sales: PersediaanDocumentView[],
): number {
  const isDraft = (status: string) =>
    ["draft", "draf"].includes(status);

  return (
    purchases.filter((item) => isDraft(item.status)).length +
    sales.filter((item) => isDraft(item.status)).length
  );
}