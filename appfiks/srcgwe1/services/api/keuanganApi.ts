
import type { CashTransaksi } from "../../types";
import type {
  CashBankAccount,
  KeuanganTransaksi,
  OperatingExpense,
} from "../../types/cooperative-modules";
import type { KeuanganCategory } from "../../types/cooperative-extra";
import { apiRequest } from "./client";

export interface CashTransaksiListQuery {
  from?: string;
  to?: string;
  type?: CashTransaksi["type"];
}

export interface KeuanganTransaksiListQuery {
  from?: string;
  to?: string;
  direction?: KeuanganTransaksi["direction"];
  status?: KeuanganTransaksi["status"];
}

export interface OperatingExpenseListQuery {
  from?: string;
  to?: string;
  status?: OperatingExpense["status"];
}

export type CreateCashTransaksiDto = Omit<
  CashTransaksi,
  "id" | "referenceNumber" | "recordedBy"
>;

export interface CreateKeuanganTransaksiDto {
  date: string;
  direction: KeuanganTransaksi["direction"];
  categoryId: string;
  cashBankAccountId: string;
  paymentMethod?: string;
  amount: number;
  description: string;
  recordedBy: string;
}

export type SaveCashBankAccountDto = Omit<CashBankAccount, "id"> & {
  id?: string;
};

export type SaveKeuanganCategoryDto = Omit<KeuanganCategory, "id"> & {
  id?: string;
};

export type CreateOperatingExpenseDto = Omit<
  OperatingExpense,
  "id" | "referenceNumber" | "recordedBy" | "status"
>;

export interface PayOperatingExpenseDto {
  cashBankAccountId: string;
  paymentDate: string;
}

export interface KeuanganOverview {
  totalAset: number;
  totalSimpanan: number;
  totalPiutang: number;
  saldoKas: number;
  pendapatanAdmin: number;
  activeMembersCount: number;
  activeLoansCount: number;
}

interface ApiEnvelope<T> {
  data: T;
}

interface ApiPaginator<T> {
  data: T[];
  current_page: number;
  last_page: number;
}

interface RawAkunKasBank {
  id_akun_kas_bank: number | string;
  kode: string;
  nama: string;
  jenis: string;
  nomor_rekening: string | null;
  saldo_awal: number | string;
  tanggal_saldo_awal: string | null;
  aktif: boolean | number;
}

interface RawKategoriTransaksi {
  id_kategori_transaksi: number | string;
  kode: string;
  nama: string;
  arah_transaksi: string;
  kelompok_laporan: string;
  pos_laporan: string | null;
  perlu_verifikasi: boolean | number;
  status_aktif: boolean | number;
  deskripsi: string | null;
}

interface RawTransaksiKeuangan {
  id_transaksi_keuangan: number | string;
  nomor_transaksi: string;
  id_kategori_transaksi: number | string;
  nominal: number | string;
  tanggal_transaksi: string;
  metode_pembayaran: string | null;
  id_akun_kas_asal: number | string | null;
  id_akun_kas_tujuan: number | string | null;
  referensi_modul: string | null;
  referensi_id: number | string | null;
  deskripsi: string | null;
  status: string;
  dicatat_oleh: number | string;
  diverifikasi_oleh: number | string | null;
  diverifikasi_pada: string | null;
}

function unwrap<T>(response: ApiEnvelope<T>): T {
  return response.data;
}

async function fetchAll<T>(path: string): Promise<T[]> {
  const rows: T[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const response = await apiRequest<ApiEnvelope<ApiPaginator<T>>>(
      `${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`,
    );
    const paginator = unwrap(response);
    if (
      !Array.isArray(paginator.data) ||
      !Number.isInteger(paginator.last_page) ||
      paginator.last_page < 1
    ) {
      throw new Error("Format daftar data keuangan dari server tidak valid.");
    }

    rows.push(...paginator.data);
    lastPage = paginator.last_page;
    page += 1;
  } while (page <= lastPage);

  return rows;
}

function toId(value: number | string | null): string {
  return value == null ? "" : String(value);
}

function toBoolean(value: boolean | number): boolean {
  return value === true || value === 1;
}

function toAmount(value: number | string, field: string): number {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    throw new Error(`Nilai ${field} dari server tidak valid.`);
  }
  return amount;
}

function mapDirection(value: string): KeuanganCategory["direction"] {
  switch (value.toLowerCase()) {
    case "masuk":
    case "income":
      return "INCOME";
    case "keluar":
    case "expense":
      return "EXPENSE";
    case "mutasi":
    case "transfer":
      return "TRANSFER";
    default:
      throw new Error(`Arah transaksi keuangan tidak dikenal: ${value}`);
  }
}

function mapStatus(value: string): KeuanganTransaksi["status"] {
  switch (value.toLowerCase()) {
    case "draft":
      return "DRAFT";
    case "menunggu_verifikasi":
    case "pending_verification":
      return "PENDING_VERIFICATION";
    case "terverifikasi":
    case "verified":
      return "VERIFIED";
    case "dibukukan":
    case "posted":
      return "POSTED";
    case "dibatalkan":
    case "cancelled":
      return "CANCELLED";
    default:
      throw new Error(`Status transaksi keuangan tidak dikenal: ${value}`);
  }
}

function mapExpenseStatus(
  status: KeuanganTransaksi["status"],
): OperatingExpense["status"] {
  switch (status) {
    case "DRAFT":
      return "DRAFT";
    case "PENDING_VERIFICATION":
      return "PENDING_APPROVAL";
    case "VERIFIED":
      return "APPROVED";
    case "POSTED":
      return "PAID";
    case "CANCELLED":
      return "CANCELLED";
    default:
      return "DRAFT";
  }
}

function mapAccount(raw: RawAkunKasBank): CashBankAccount {
  const type = raw.jenis.toLowerCase();
  if (type !== "kas" && type !== "bank") {
    throw new Error(`Jenis akun kas/bank tidak dikenal: ${raw.jenis}`);
  }

  return {
    id: toId(raw.id_akun_kas_bank),
    code: raw.kode,
    name: raw.nama,
    type: type === "bank" ? "BANK" : "CASH",
    accountNumber: raw.nomor_rekening ?? undefined,
    openingBalance: toAmount(raw.saldo_awal, "saldo awal"),
    openingBalanceDate: raw.tanggal_saldo_awal ?? undefined,
    isActive: toBoolean(raw.aktif),
  };
}

function mapCategory(raw: RawKategoriTransaksi): KeuanganCategory {
  return {
    id: toId(raw.id_kategori_transaksi),
    code: raw.kode,
    name: raw.nama,
    direction: mapDirection(raw.arah_transaksi),
    reportGroup: raw.kelompok_laporan,
    reportPosition: raw.pos_laporan ?? undefined,
    requiresVerification: toBoolean(raw.perlu_verifikasi),
    description: raw.deskripsi ?? undefined,
    isActive: toBoolean(raw.status_aktif),
  };
}

function mapTransaction(
  raw: RawTransaksiKeuangan,
  categories: KeuanganCategory[],
): KeuanganTransaksi {
  const categoryId = toId(raw.id_kategori_transaksi);
  const category = categories.find((item) => item.id === categoryId);
  if (!category) {
    throw new Error(`Kategori transaksi ${categoryId} tidak ditemukan.`);
  }

  const sourceAccountId = toId(raw.id_akun_kas_asal);
  const targetAccountId = toId(raw.id_akun_kas_tujuan);
  const accountId =
    category.direction === "EXPENSE" ? sourceAccountId : targetAccountId;

  return {
    id: toId(raw.id_transaksi_keuangan),
    referenceNumber: raw.nomor_transaksi,
    date: raw.tanggal_transaksi,
    direction: category.direction,
    categoryId,
    cashBankAccountId: accountId || sourceAccountId || targetAccountId,
    paymentMethod: raw.metode_pembayaran ?? undefined,
    sourceCashBankAccountId: sourceAccountId || undefined,
    targetCashBankAccountId: targetAccountId || undefined,
    amount: toAmount(raw.nominal, "nominal transaksi"),
    description: raw.deskripsi ?? "",
    sourceModule: raw.referensi_modul ?? undefined,
    sourceId: raw.referensi_id == null ? undefined : String(raw.referensi_id),
    status: mapStatus(raw.status),
    createdBy: toId(raw.dicatat_oleh),
    verifiedBy:
      raw.diverifikasi_oleh == null ? undefined : String(raw.diverifikasi_oleh),
    verifiedAt: raw.diverifikasi_pada ?? undefined,
  };
}

function createReferenceNumber(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replaceAll("-", "");
  const time = now.getTime().toString().slice(-8);
  return `KAS-${date}-${time}`;
}

function handleServiceError(error: unknown, fallback: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(fallback);
}

export const keuanganApi = {
  categories: async (): Promise<KeuanganCategory[]> => {
    try {
      const rows = await fetchAll<RawKategoriTransaksi>(
        "/kategori-transaksi-keuangan",
      );
      return rows.map(mapCategory);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil kategori keuangan.");
    }
  },

  saveCategory: async (
    data: SaveKeuanganCategoryDto,
  ): Promise<KeuanganCategory> => {
    try {
      const payload = {
        kode: data.code,
        nama: data.name,
        arah_transaksi:
          data.direction === "INCOME"
            ? "masuk"
            : data.direction === "EXPENSE"
              ? "keluar"
              : "mutasi",
        kelompok_laporan: data.reportGroup,
        pos_laporan: data.reportPosition ?? null,
        perlu_verifikasi: data.requiresVerification,
        status_aktif: data.isActive,
        deskripsi: data.description ?? null,
      };
      const response = await apiRequest<ApiEnvelope<RawKategoriTransaksi>>(
        data.id
          ? `/kategori-transaksi-keuangan/${encodeURIComponent(data.id)}`
          : "/kategori-transaksi-keuangan",
        { method: data.id ? "PUT" : "POST", body: payload },
      );
      return mapCategory(unwrap(response));
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan kategori keuangan.");
    }
  },

  /** Legacy/demo-shaped cash rows for existing screens. */
  listCashTransactions: async (
    query?: CashTransaksiListQuery,
  ): Promise<CashTransaksi[]> => {
    try {
      const rows = await keuanganApi.transactions();
      const categories = await keuanganApi.categories();
      return rows
        .filter((row) => {
          const category = categories.find((item) => item.id === row.categoryId);
          return (
            (!query?.from || row.date >= query.from) &&
            (!query?.to || row.date <= query.to) &&
            (!query?.type || row.direction === query.type) &&
            category !== undefined
          );
        })
        .map((row) => {
          const category = categories.find((item) => item.id === row.categoryId);
          const code = category?.code.toUpperCase() ?? "";
          const legacyCategory: CashTransaksi["category"] =
            code === "SIMPANAN_POKOK"
              ? "SIMPANAN_POKOK"
              : code === "SIMPANAN_WAJIB"
                ? "SIMPANAN_WAJIB"
                : code === "PENCAIRAN_PINJAMAN"
                  ? "PENCAIRAN_PINJAMAN"
                  : code === "PEMBAYARAN_ANGSURAN"
                    ? "PEMBAYARAN_CICILAN"
                    : code === "ADMIN_PINJAMAN" || code === "JASA_PINJAMAN"
                      ? "BIAYA_ADMIN_PINJAMAN"
                      : row.direction === "INCOME"
                        ? "OPERASIONAL_MASUK"
                        : "OPERASIONAL_KELUAR";
          return {
            id: row.id,
            referenceNumber: row.referenceNumber,
            type: row.direction === "EXPENSE" ? "EXPENSE" : "INCOME",
            category: legacyCategory,
            amount: row.amount,
            date: row.date,
            description: row.description,
            relatedId: row.sourceId,
            recordedBy: row.createdBy,
          };
        });
    } catch (error) {
      handleServiceError(error, "Gagal mengambil transaksi kas.");
    }
  },

  createCashTransaction: async (
    _data: CreateCashTransaksiDto,
  ): Promise<CashTransaksi> => {
    throw new Error(
      "Pembuatan transaksi memerlukan kategori dan akun kas/bank dari modul keuangan.",
    );
  },

  /** Canonical money movement APIs use the shared financial ledger. */
  transactions: async (
    query?: KeuanganTransaksiListQuery,
  ): Promise<KeuanganTransaksi[]> => {
    try {
      const [rows, categories] = await Promise.all([
        fetchAll<RawTransaksiKeuangan>("/transaksi-keuangan"),
        keuanganApi.categories(),
      ]);
      return rows
        .map((row) => mapTransaction(row, categories))
        .filter(
          (row) =>
            (!query?.from || row.date >= query.from) &&
            (!query?.to || row.date <= query.to) &&
            (!query?.direction || row.direction === query.direction) &&
            (!query?.status || row.status === query.status),
        );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil transaksi keuangan.");
    }
  },

  createTransaction: async (
    data: CreateKeuanganTransaksiDto,
  ): Promise<KeuanganTransaksi> => {
    try {
      const accountId =
        data.direction === "EXPENSE" ? data.cashBankAccountId : null;
      const targetAccountId =
        data.direction === "INCOME" ? data.cashBankAccountId : null;
      const response = await apiRequest<ApiEnvelope<RawTransaksiKeuangan>>(
        "/transaksi-keuangan",
        {
          method: "POST",
          body: {
            nomor_transaksi: createReferenceNumber(),
            id_kategori_transaksi: Number(data.categoryId),
            nominal: data.amount,
            tanggal_transaksi: data.date,
            metode_pembayaran: data.paymentMethod ?? "tunai",
            id_akun_kas_asal: accountId ? Number(accountId) : null,
            id_akun_kas_tujuan: targetAccountId
              ? Number(targetAccountId)
              : null,
            deskripsi: data.description,
            dicatat_oleh: Number(data.recordedBy),
          },
        },
      );
      const categories = await keuanganApi.categories();
      return mapTransaction(unwrap(response), categories);
    } catch (error) {
      handleServiceError(error, "Gagal membuat transaksi keuangan.");
    }
  },

  verifyTransaction: async (
    id: string,
    verifiedBy: string,
  ): Promise<KeuanganTransaksi> => {
    try {
      const response = await apiRequest<ApiEnvelope<RawTransaksiKeuangan>>(
        `/transaksi-keuangan/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: {
            status: "terverifikasi",
            diverifikasi_oleh: Number(verifiedBy),
            diverifikasi_pada: new Date().toISOString(),
          },
        },
      );
      const categories = await keuanganApi.categories();
      return mapTransaction(unwrap(response), categories);
    } catch (error) {
      handleServiceError(error, "Gagal memverifikasi transaksi.");
    }
  },

  postTransaction: async (id: string): Promise<KeuanganTransaksi> => {
    try {
      const response = await apiRequest<ApiEnvelope<RawTransaksiKeuangan>>(
        `/transaksi-keuangan/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: { status: "dibukukan" },
        },
      );
      const categories = await keuanganApi.categories();
      return mapTransaction(unwrap(response), categories);
    } catch (error) {
      handleServiceError(error, "Gagal memposting transaksi keuangan.");
    }
  },

  cancelTransaction: async (id: string): Promise<KeuanganTransaksi> => {
    try {
      const response = await apiRequest<ApiEnvelope<RawTransaksiKeuangan>>(
        `/transaksi-keuangan/${encodeURIComponent(id)}`,
        { method: "PATCH", body: { status: "dibatalkan" } },
      );
      const categories = await keuanganApi.categories();
      return mapTransaction(unwrap(response), categories);
    } catch (error) {
      handleServiceError(error, "Gagal membatalkan transaksi keuangan.");
    }
  },

  cashBankAccounts: async (
    activeOnly = true,
  ): Promise<CashBankAccount[]> => {
    try {
      const rows = await fetchAll<RawAkunKasBank>("/akun-kas-bank");
      return rows
        .map(mapAccount)
        .filter((account) => !activeOnly || account.isActive);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil rekening kas dan bank.");
    }
  },

  saveCashBankAccount: async (
    data: SaveCashBankAccountDto,
  ): Promise<CashBankAccount> => {
    try {
      const response = await apiRequest<ApiEnvelope<RawAkunKasBank>>(
        data.id
          ? `/akun-kas-bank/${encodeURIComponent(data.id)}`
          : "/akun-kas-bank",
        {
          method: data.id ? "PUT" : "POST",
          body: {
            kode: data.code,
            nama: data.name,
            jenis: data.type === "BANK" ? "bank" : "kas",
            nomor_rekening: data.accountNumber ?? null,
            saldo_awal: data.openingBalance,
            tanggal_saldo_awal: data.openingBalanceDate ?? null,
            aktif: data.isActive,
          },
        },
      );
      return mapAccount(unwrap(response));
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan rekening kas dan bank.");
    }
  },

  expenses: async (
    query?: OperatingExpenseListQuery,
  ): Promise<OperatingExpense[]> => {
    try {
      const [transactions, categories] = await Promise.all([
        keuanganApi.transactions(),
        keuanganApi.categories(),
      ]);
      return transactions
        .filter((transaction) => {
          const category = categories.find(
            (item) => item.id === transaction.categoryId,
          );
          return (
            category?.reportGroup.toLowerCase() === "beban" &&
            transaction.direction === "EXPENSE" &&
            (!query?.from || transaction.date >= query.from) &&
            (!query?.to || transaction.date <= query.to)
          );
        })
        .map((transaction) => {
          const expense: OperatingExpense = {
            id: transaction.id,
            referenceNumber: transaction.referenceNumber,
            date: transaction.date,
            categoryId: transaction.categoryId,
            description: transaction.description,
            amount: transaction.amount,
            cashBankAccountId: transaction.cashBankAccountId,
            status: mapExpenseStatus(transaction.status),
            financeTransactionId: transaction.id,
            recordedBy: transaction.createdBy,
          };
          return expense;
        })
        .filter((expense) => !query?.status || expense.status === query.status);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil beban operasional.");
    }
  },

  createExpense: async (
    _data: CreateOperatingExpenseDto,
  ): Promise<OperatingExpense> => {
    throw new Error(
      "Beban dicatat melalui transaksi keuangan dengan kategori kelompok BEBAN.",
    );
  },

  approveExpense: async (
    _id: string,
    _notes?: string,
  ): Promise<OperatingExpense> => {
    throw new Error("Persetujuan beban belum tersedia pada API Laravel.");
  },

  payExpense: async (
    _id: string,
    _data: PayOperatingExpenseDto,
  ): Promise<OperatingExpense> => {
    throw new Error("Pembayaran beban dicatat sebagai transaksi keuangan.");
  },

  cancelExpense: async (_id: string): Promise<OperatingExpense> => {
    throw new Error("Pembatalan dilakukan dari detail transaksi keuangan.");
  },

  getOverview: async (): Promise<KeuanganOverview> => {
    try {
      const response = await apiRequest<ApiEnvelope<KeuanganOverview>>("/transaksi-keuangan/overview");
      return unwrap(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil ringkasan keuangan.");
    }
  },
};
