// Domain Type Definitions: Persediaan & Unit Usaha (Merchandise & Stock)

export interface MerchandiseCategory {
  id: string;
  id_kategori_barang?: number | string;
  code: string;
  kode?: string;
  name: string;
  nama?: string;
  description?: string;
  deskripsi?: string | null;
  isActive: boolean;
  status_aktif?: boolean;
}

export interface MerchandiseItem {
  id: string;
  id_barang?: number | string;
  code: string;
  kode_barang?: string;
  categoryId?: string;
  id_kategori_barang?: number | string;
  name: string;
  nama_barang?: string;
  unit: string;
  satuan?: string;
  minimumStock?: number;
  stok_minimum?: number;
  currentStock: number;
  stok_saat_ini?: number;
  averageCost: number;
  harga_beli_rata_rata?: number;
  sellingPrice: number;
  harga_jual?: number;
  isActive: boolean;
  status_aktif?: boolean;
}

export interface MerchandiseDocumentLine {
  id?: string;
  itemId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  costOfGoodsUnit?: number;
  subtotalCostOfGoods?: number;
}

export interface MerchandisePurchase {
  id: string;
  number: string;
  date: string;
  supplierName: string;
  invoiceNumber?: string;
  lines: MerchandiseDocumentLine[];
  total: number;
  status: 'DRAFT' | 'RECEIVED' | 'POSTED' | 'CANCELLED';
  financeTransactionId?: string;
  recordedBy: string;
  notes?: string;
}

export interface MerchandiseSale {
  id: string;
  number: string;
  date: string;
  memberId?: string;
  buyerName?: string;
  lines: MerchandiseDocumentLine[];
  total: number;
  status: 'DRAFT' | 'COMPLETED' | 'POSTED' | 'CANCELLED';
  financeTransactionId?: string;
  recordedBy: string;
  notes?: string;
}

export interface PersediaanMovement {
  id: string;
  itemId: string;
  date: string;
  type: 'OPENING_STOCK' | 'PURCHASE_IN' | 'SALE_OUT' | 'RETURN' | 'ADJUSTMENT';
  quantityIn: number;
  quantityOut: number;
  unitCost: number;
  value: number;
  sourceModule: string;
  sourceId: string;
  createdBy: string;
  notes?: string;
}

