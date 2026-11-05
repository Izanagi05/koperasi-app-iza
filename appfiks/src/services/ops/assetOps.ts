import type { FixedAsset, AssetDepreciation } from "@/types/cooperative-modules";

export interface InventoryDepreciation {
  id: string;
  assetId: string;
  year: number;
  expense: number;
  accumulatedEnd: number;
  bookEnd: number | null;
  status: string;
  date: string;
}

export interface InventoryAsset {
  id: string;
  code: string;
  name: string;
  purchaseDate: string;
  quantity: number;
  unitPrice: number;
  acquisitionCost: number;
  usefulLifeYears: number;
  openingAccumulatedDepreciation: number;
  residualValue: number;
  status: string;
  location?: string;
  depreciations: InventoryDepreciation[];
  source: FixedAsset;
}

export interface AccountingPeriodOption {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
}

const recordOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};

const numberOf = (value: unknown): number => {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
};

const stringOf = (value: unknown): string =>
  value == null ? "" : String(value);

const read = (
  row: Record<string, unknown>,
  camelCase: string,
  snakeCase: string,
) => row[camelCase] ?? row[snakeCase];

export function normalizeDepreciation(
  value: AssetDepreciation | unknown,
): InventoryDepreciation {
  const row = recordOf(value);
  const date = stringOf(
    read(row, "calculationDate", "tanggal_perhitungan") ??
      row.created_at,
  );

  const rawBookValue = read(row, "closingBookValue", "nilai_buku_akhir");

  return {
    id: stringOf(read(row, "id", "id_penyusutan_aset")),
    assetId: stringOf(read(row, "assetId", "id_aset")),
    year: numberOf(
      read(row, "year", "tahun_buku") ??
        (date ? date.slice(0, 4) : 0),
    ),
    expense: numberOf(read(row, "periodDepreciation", "beban_penyusutan")),
    accumulatedEnd: numberOf(
      read(row, "closingAccumulatedDepreciation", "akumulasi_akhir"),
    ),
    bookEnd:
      rawBookValue == null ? null : numberOf(rawBookValue),
    status: stringOf(row.status).toLowerCase(),
    date,
  };
}

export function normalizeAsset(value: FixedAsset): InventoryAsset {
  const row = recordOf(value);
  const quantity = numberOf(read(row, "quantity", "jumlah_unit"));
  const unitPrice = numberOf(read(row, "unitPrice", "harga_satuan"));

  const usefulLifeMonths = numberOf(row.usefulLifeMonths);
  const usefulLifeYears = numberOf(row.umur_manfaat_tahun) ||
    usefulLifeMonths / 12;

  const nestedDepreciations = (
    row.penyusutan ?? row.depreciations ?? []
  ) as unknown[];

  return {
    id: stringOf(read(row, "id", "id_aset")),
    code: stringOf(read(row, "code", "kode_aset")),
    name: stringOf(read(row, "name", "nama_aset")),
    purchaseDate: stringOf(read(row, "purchaseDate", "tanggal_perolehan")),
    quantity,
    unitPrice,
    acquisitionCost: numberOf(
      read(row, "acquisitionCost", "nilai_perolehan") ??
        quantity * unitPrice,
    ),
    usefulLifeYears,
    openingAccumulatedDepreciation: numberOf(
      read(row, "openingAccumulatedDepreciation", "akumulasi_penyusutan_awal"),
    ),
    residualValue: numberOf(row.residualValue ?? row.nilai_residu),
    status: stringOf(row.status || "aktif").toLowerCase(),
    location: stringOf(row.location ?? row.lokasi),
    depreciations: nestedDepreciations.map(normalizeDepreciation),
    source: value,
  };
}

export function normalizeAccountingPeriod(
  value: unknown,
): AccountingPeriodOption {
  const row = recordOf(value);

  return {
    id: stringOf(row.id ?? row.id_periode_akuntansi),
    name: stringOf(row.name ?? row.nama ?? "Periode Akuntansi"),
    startDate: stringOf(row.startDate ?? row.start_date),
    endDate: stringOf(row.endDate ?? row.end_date),
    status: stringOf(row.status ?? "OPEN").toLowerCase(),
  };
}

export function getAssetDepreciationRows(
  asset: InventoryAsset,
  allDepreciations: InventoryDepreciation[],
): InventoryDepreciation[] {
  const rows = [
    ...asset.depreciations,
    ...allDepreciations.filter((item) => item.assetId === asset.id),
  ];

  const unique = new Map<string, InventoryDepreciation>();

  rows.forEach((item, index) => {
    const key = item.id || `${item.year}-${item.expense}-${index}`;
    unique.set(key, item);
  });

  return [...unique.values()]
    .filter((item) => !["cancelled", "dibatalkan"].includes(item.status))
    .sort((a, b) => b.year - a.year);
}

export function getAssetBookValue(
  asset: InventoryAsset,
  allDepreciations: InventoryDepreciation[],
): number {
  const history = getAssetDepreciationRows(asset, allDepreciations);
  const latest = history.find((item) => item.bookEnd !== null);

  return latest?.bookEnd ??
    Math.max(
      0,
      asset.acquisitionCost - asset.openingAccumulatedDepreciation,
    );
}

export function getAnnualDepreciationEstimate(
  asset: InventoryAsset,
  allDepreciations: InventoryDepreciation[],
): number {
  const bookValue = getAssetBookValue(asset, allDepreciations);
  const base = Math.max(0, asset.acquisitionCost - asset.residualValue);

  if (asset.usefulLifeYears <= 0) return 0;

  return Math.max(
    0,
    Math.min(
      Math.round(base / asset.usefulLifeYears),
      bookValue - asset.residualValue,
    ),
  );
}

export function getInventorySummary(
  assets: InventoryAsset[],
  depreciations: InventoryDepreciation[],
  year: number,
) {
  const yearRows = depreciations.filter(
    (item) =>
      item.year === year &&
      !["cancelled", "dibatalkan"].includes(item.status),
  );

  const currentYearExpense =
    yearRows.length > 0
      ? yearRows.reduce((sum, item) => sum + item.expense, 0)
      : assets
          .filter((asset) => asset.status === "aktif" || asset.status === "active")
          .reduce(
            (sum, asset) =>
              sum + getAnnualDepreciationEstimate(asset, depreciations),
            0,
          );

  return {
    acquisition: assets.reduce(
      (sum, asset) => sum + asset.acquisitionCost,
      0,
    ),
    bookValue: assets.reduce(
      (sum, asset) => sum + getAssetBookValue(asset, depreciations),
      0,
    ),
    annualDepreciation: currentYearExpense,
    activeUnits: assets
      .filter((asset) => asset.status === "aktif" || asset.status === "active")
      .reduce((sum, asset) => sum + asset.quantity, 0),
  };
}

function monthsBetweenInclusive(from: string, to: string): number {
  const start = new Date(from);
  const end = new Date(to);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }

  return Math.max(
    0,
    (end.getFullYear() - start.getFullYear()) * 12 +
      (end.getMonth() - start.getMonth()) +
      1,
  );
}

export function estimatePeriodDepreciation(
  asset: InventoryAsset,
  allDepreciations: InventoryDepreciation[],
  period: AccountingPeriodOption,
): number {
  if (asset.status !== "aktif" && asset.status !== "active") return 0;
  if (!asset.purchaseDate || !period.startDate || !period.endDate) return 0;
  if (asset.purchaseDate > period.endDate) return 0;
  if (asset.usefulLifeYears <= 0) return 0;

  const startDate =
    asset.purchaseDate > period.startDate
      ? asset.purchaseDate
      : period.startDate;

  const months = monthsBetweenInclusive(startDate, period.endDate);
  const base = Math.max(0, asset.acquisitionCost - asset.residualValue);

  const previousPosted = getAssetDepreciationRows(
    asset,
    allDepreciations,
  )
    .filter(
      (item) =>
        item.status === "posted" &&
        item.date &&
        item.date < period.startDate,
    )
    .reduce((sum, item) => sum + item.expense, 0);

  const opening =
    asset.openingAccumulatedDepreciation + previousPosted;

  const monthlyDepreciation =
    base / (asset.usefulLifeYears * 12);

  return Math.max(
    0,
    Math.min(
      Math.round(monthlyDepreciation * months),
      base - opening,
    ),
  );
}

export function getNextAssetCode(assets: InventoryAsset[]): string {
  const highest = assets.reduce((max, asset) => {
    const match = asset.code.match(/(\d+)$/);
    return Math.max(max, match ? Number(match[1]) : 0);
  }, 0);

  return `AST-${String(highest + 1).padStart(4, "0")}`;
}