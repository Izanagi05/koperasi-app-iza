// Domain Type Definitions: Aset Tetap & Inventaris (Fixed Assets & Depreciation)

export interface AsetTetap {
  id: string;
  id_inventaris_aset?: number | string;
  code: string;
  kode_aset?: string;
  name: string;
  nama_aset?: string;
  purchaseDate: string;
  tanggal_pembelian?: string;
  quantity: number;
  jumlah?: number;
  unitPrice: number;
  acquisitionCost: number;
  nilai_perolehan?: number;
  residualValue: number;
  nilai_residu?: number;
  usefulLifeMonths: number;
  masa_manfaat_bulan?: number;
  depreciationMethod: 'STRAIGHT_LINE' | 'OTHER' | string;
  metode_penyusutan?: string;
  assetAccountId: string;
  accumulatedDepreciationAccountId: string;
  depreciationExpenseAccountId: string;
  depreciationStartDate: string;
  status: 'ACTIVE' | 'SOLD' | 'DAMAGED' | 'WRITTEN_OFF' | string;
  openingAccumulatedDepreciation: number;
  location?: string;
  lokasi?: string | null;
  responsiblePerson?: string;
  penanggung_jawab?: string | null;
}

export interface PenyusutanAset {
  id: string;
  id_penyusutan?: number | string;
  assetId: string;
  id_inventaris_aset?: number | string;
  accountingPeriodId: string;
  calculationDate: string;
  acquisitionCostSnapshot: number;
  openingAccumulatedDepreciation: number;
  periodDepreciation: number;
  closingAccumulatedDepreciation: number;
  closingBookValue: number;
  status: 'DRAFT' | 'POSTED' | 'CANCELLED' | string;
  journalId?: string;
  calculatedBy: string;
}

