import { apiRequest } from "./client";

export type ApiRecord = Record<string, unknown>;
export type ApiQuery = Record<
  string,
  string | number | boolean | null | undefined
>;

function buildQuery(query?: ApiQuery): string {
  const params = new URLSearchParams();

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  return params.toString();
}

function resource<T extends ApiRecord>(path: string) {
  return {
    list: (query?: ApiQuery) => {
      const params = buildQuery(query);
      return apiRequest<T[]>(`${path}${params ? `?${params}` : ""}`);
    },
    get: (id: string | number) =>
      apiRequest<T>(`${path}/${encodeURIComponent(String(id))}`),
    create: (data: Partial<T>) =>
      apiRequest<T>(path, { method: "POST", body: data }),
    update: (id: string | number, data: Partial<T>) =>
      apiRequest<T>(`${path}/${encodeURIComponent(String(id))}`, {
        method: "PATCH",
        body: data,
      }),
    delete: (id: string | number) =>
      apiRequest<void>(`${path}/${encodeURIComponent(String(id))}`, {
        method: "DELETE",
      }),
  };
}

export const systemApi = {
  roles: resource<ApiRecord>("/peran"),
  permissions: resource<ApiRecord>("/hak-akses"),
  auditLogs: resource<ApiRecord>("/log-audit"),
  settings: resource<ApiRecord>("/pengaturan-sistem"),
  rolePermissions: {
    list: (query?: ApiQuery) => {
      const params = buildQuery(query);
      return apiRequest<ApiRecord[]>(
        `/peran-hak-akses${params ? `?${params}` : ""}`,
      );
    },
    get: (roleId: string | number, permissionId: string | number) =>
      apiRequest<ApiRecord>(
        `/peran-hak-akses/${encodeURIComponent(String(roleId))}/${encodeURIComponent(String(permissionId))}`,
      ),
    create: (data: ApiRecord) =>
      apiRequest<ApiRecord>("/peran-hak-akses", {
        method: "POST",
        body: data,
      }),
    update: (
      roleId: string | number,
      permissionId: string | number,
      data: Partial<ApiRecord>,
    ) =>
      apiRequest<ApiRecord>(
        `/peran-hak-akses/${encodeURIComponent(String(roleId))}/${encodeURIComponent(String(permissionId))}`,
        { method: "PATCH", body: data },
      ),
    delete: (roleId: string | number, permissionId: string | number) =>
      apiRequest<void>(
        `/peran-hak-akses/${encodeURIComponent(String(roleId))}/${encodeURIComponent(String(permissionId))}`,
        { method: "DELETE" },
      ),
  },
};

export const anggotaResourceApi = {
  ...resource<ApiRecord>("/anggota"),
  update: (id: string | number, data: Partial<ApiRecord>) =>
    apiRequest<ApiRecord>("/anggota/update", {
      method: "PATCH",
      body: { ...data, id_anggota: id },
    }),
  verify: (data: ApiRecord) =>
    apiRequest<ApiRecord>("/anggota/verifikasiAnggota", {
      method: "PATCH",
      body: data,
    }),
};

export const keuanganResourceApi = {
  cashBankAccounts: resource<ApiRecord>("/akun-kas-bank"),
  transactionCategories: resource<ApiRecord>("/kategori-transaksi-keuangan"),
  transactions: resource<ApiRecord>("/transaksi-keuangan"),
};

export const simpananResourceApi = {
  types: resource<ApiRecord>("/jenis-simpanan"),
  savings: resource<ApiRecord>("/simpanan"),
  transactions: resource<ApiRecord>("/transaksi-simpanan"),
};

export const pinjamanResourceApi = {
  types: resource<ApiRecord>("/jenis-pinjaman"),
  loans: resource<ApiRecord>("/pinjaman"),
  approvals: resource<ApiRecord>("/persetujuan-pinjaman"),
  disbursements: resource<ApiRecord>("/pencairan-pinjaman"),
  periods: resource<ApiRecord>("/periode-pinjaman"),
  installments: resource<ApiRecord>("/angsuran-pinjaman"),
  payments: resource<ApiRecord>("/pembayaran-pinjaman"),
  paymentDetails: resource<ApiRecord>("/detail-pembayaran-pinjaman"),
};

export const persediaanResourceApi = {
  categories: resource<ApiRecord>("/kategori-barang"),
  items: resource<ApiRecord>("/barang"),
  purchases: resource<ApiRecord>("/pembelian-barang"),
  purchaseDetails: resource<ApiRecord>("/detail-pembelian-barang"),
  sales: resource<ApiRecord>("/penjualan-barang"),
  saleDetails: resource<ApiRecord>("/detail-penjualan-barang"),
};

export const assetResourceApi = {
  assets: resource<ApiRecord>("/inventaris-aset"),
  depreciations: resource<ApiRecord>("/penyusutan-aset"),
};

export const shuResourceApi = {
  schemes: resource<ApiRecord>("/skema-shu"),
  schemeComponents: resource<ApiRecord>("/komponen-skema-shu"),
  periods: resource<ApiRecord>("/periode-shu"),
  allocations: resource<ApiRecord>("/hasil-alokasi-shu"),
  recipients: resource<ApiRecord>("/hasil-shu-penerima"),
  details: resource<ApiRecord>("/detail-hasil-shu"),
  payments: resource<ApiRecord>("/pembayaran-shu"),
};
