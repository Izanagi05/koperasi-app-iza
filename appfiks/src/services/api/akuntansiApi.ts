import type {
  AkuntansiAccount,
  AkuntansiPeriod,
  GeneralJournal,
  TrialBalanceRow,
} from "../../types/cooperative-modules";
import type {
  BalanceSheet,
  ProfitAndLossStatement,
} from "../../types/cooperative-reports";
import { apiRequest } from "./client";

export interface AkuntansiAccountListQuery {
  search?: string;
  type?: AkuntansiAccount["type"];
  activeOnly?: boolean;
}

export interface GeneralJournalListQuery {
  from?: string;
  to?: string;
  status?: GeneralJournal["status"];
  periodId?: string;
}

export interface AccountLedgerQuery {
  from?: string;
  to?: string;
}

export interface TrialBalanceReport {
  asOfDate: string;
  rows: TrialBalanceRow[];
  totalDebit: number;
  totalCredit: number;
}

export interface AccountLedgerMovement {
  date: string;
  journalNumber: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface AccountLedgerReport {
  account: AkuntansiAccount;
  openingBalance: number;
  movements: AccountLedgerMovement[];
}

export type CreateAkuntansiPeriodDto = Omit<
  AkuntansiPeriod,
  "id" | "status"
>;

export type SaveAkuntansiAccountDto = Omit<
  AkuntansiAccount,
  "id"
> & {
  id?: string;
};

export type CreateGeneralJournalDto = Omit<
  GeneralJournal,
  "id" | "number" | "status" | "totalDebit" | "totalCredit"
>;

export type UpdateGeneralJournalDto = Partial<
  Pick<GeneralJournal, "date" | "type" | "description" | "lines">
>;
export interface AkunKasBank {
  id_akun_kas_bank: number;
  kode: string;
  nama: string;
  jenis: string;
  nomor_rekening: string | null;
  saldo_awal: number;
  tanggal_saldo_awal: string | null;
  aktif: boolean;
}

export type CreateAkunKasBankDto = Omit<
  AkunKasBank,
  "id_akun_kas_bank"
>;

export type UpdateAkunKasBankDto = Partial<CreateAkunKasBankDto>;

function handleServiceError(error: unknown, fallback: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(fallback);
}

export const akuntansiApi = {
  // ACCOUNTING PERIODS
  periods: async (): Promise<AkuntansiPeriod[]> => {
    try {
      const response = await apiRequest<{ data: AkuntansiPeriod[] }>(
        "/accounting/periods",
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil periode akuntansi.");
    }
  },

  createPeriod: async (
    data: CreateAkuntansiPeriodDto,
  ): Promise<AkuntansiPeriod> => {
    try {
      const response = await apiRequest<{ data: AkuntansiPeriod }>(
        "/accounting/periods",
        {
          method: "POST",
          body: data,
        },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membuat periode akuntansi.");
    }
  },

  updatePeriod: async (
    id: string,
    data: Partial<CreateAkuntansiPeriodDto>,
  ): Promise<AkuntansiPeriod> => {
    try {
      const response = await apiRequest<{ data: AkuntansiPeriod }>(
        `/accounting/periods/${encodeURIComponent(id)}`,
        { method: "PATCH", body: data },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memperbarui periode akuntansi.");
    }
  },

  closePeriod: async (id: string, lock = false): Promise<AkuntansiPeriod> => {
    try {
      const response = await apiRequest<{ data: AkuntansiPeriod }>(
        `/accounting/periods/${encodeURIComponent(id)}/close`,
        { method: "POST", body: { lock } },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menutup periode akuntansi.");
    }
  },

  reopenPeriod: async (id: string): Promise<AkuntansiPeriod> => {
    try {
      const response = await apiRequest<{ data: AkuntansiPeriod }>(
        `/accounting/periods/${encodeURIComponent(id)}/reopen`,
        { method: "POST" },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membuka kembali periode akuntansi.");
    }
  },

  saveOpeningBalances: async (
    periodId: string,
    balances: Array<{ accountId: string; debit: number; credit: number }>,
  ): Promise<GeneralJournal> => {
    try {
      const response = await apiRequest<{ data: GeneralJournal }>(
        `/accounting/periods/${encodeURIComponent(periodId)}/opening-balances`,
        { method: "PUT", body: { balances } },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan saldo awal.");
    }
  },

  // CHART OF ACCOUNTS
  accounts: async (
    query?: AkuntansiAccountListQuery,
  ): Promise<AkuntansiAccount[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.search) params.set("search", query.search);
      if (query?.type) params.set("type", query.type);

      if (query?.activeOnly !== undefined) {
        params.set("activeOnly", String(query.activeOnly));
      }

      const response = await apiRequest<{ data: AkuntansiAccount[] }>(
        `/accounting/accounts${params.toString() ? `?${params.toString()}` : ""}`,
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil daftar akun akuntansi.");
    }
  },

  saveAccount: async (
    data: SaveAkuntansiAccountDto,
  ): Promise<AkuntansiAccount> => {
    try {
      const response = await apiRequest<{ data: AkuntansiAccount }>(
        data.id
          ? `/accounting/accounts/${encodeURIComponent(data.id)}`
          : "/accounting/accounts",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan akun akuntansi.");
    }
  },

  // GENERAL JOURNALS
  journals: async (
    query?: GeneralJournalListQuery,
  ): Promise<GeneralJournal[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.from) params.set("from", query.from);
      if (query?.to) params.set("to", query.to);
      if (query?.status) params.set("status", query.status);
      if (query?.periodId) params.set("periodId", query.periodId);

      const response = await apiRequest<{ data: GeneralJournal[] }>(
        `/accounting/journals${params.toString() ? `?${params.toString()}` : ""}`,
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil jurnal umum.");
    }
  },

  getJournal: async (id: string): Promise<GeneralJournal> => {
    try {
      const response = await apiRequest<{ data: GeneralJournal }>(
        `/accounting/journals/${encodeURIComponent(id)}`,
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail jurnal.");
    }
  },

  createJournal: async (
    data: CreateGeneralJournalDto,
  ): Promise<GeneralJournal> => {
    try {
      const response = await apiRequest<{ data: GeneralJournal }>(
        "/accounting/journals",
        {
          method: "POST",
          body: data,
        },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membuat jurnal umum.");
    }
  },

  updateJournal: async (
    id: string,
    data: UpdateGeneralJournalDto,
  ): Promise<GeneralJournal> => {
    try {
      const response = await apiRequest<{ data: GeneralJournal }>(
        `/accounting/journals/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: data,
        },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memperbarui jurnal umum.");
    }
  },

  postJournal: async (id: string): Promise<GeneralJournal> => {
    try {
      const response = await apiRequest<{ data: GeneralJournal }>(
        `/accounting/journals/${encodeURIComponent(id)}/post`,
        {
          method: "POST",
        },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memposting jurnal umum.");
    }
  },

  cancelJournal: async (
    id: string,
    reason: string,
  ): Promise<GeneralJournal> => {
    try {
      const response = await apiRequest<{ data: GeneralJournal }>(
        `/accounting/journals/${encodeURIComponent(id)}/cancel`,
        {
          method: "POST",
          body: { reason },
        },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membatalkan jurnal umum.");
    }
  },

  // TRIAL BALANCE
  trialBalance: async (date: string): Promise<TrialBalanceReport> => {
    try {
      const response = await apiRequest<{ data: TrialBalanceReport }>(
        `/reports/trial-balance?date=${encodeURIComponent(date)}`,
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil laporan neraca saldo.");
    }
  },

  // PROFIT AND LOSS / PHU
  profitAndLoss: async (year: number): Promise<ProfitAndLossStatement> => {
    try {
      const response = await apiRequest<{ data: ProfitAndLossStatement }>(
        `/reports/phu?year=${encodeURIComponent(String(year))}`,
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil laporan PHU.");
    }
  },

  // BALANCE SHEET
  balanceSheet: async (date: string): Promise<BalanceSheet> => {
    try {
      const response = await apiRequest<{ data: BalanceSheet }>(
        `/reports/neraca?date=${encodeURIComponent(date)}`,
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil laporan neraca.");
    }
  },

  // ACCOUNT LEDGER
  accountLedger: async (
    accountId: string,
    query?: AccountLedgerQuery,
  ): Promise<AccountLedgerReport> => {
    try {
      const params = new URLSearchParams();

      if (query?.from) params.set("from", query.from);
      if (query?.to) params.set("to", query.to);

      const response = await apiRequest<{ data: AccountLedgerReport }>(
        `/accounting/accounts/${encodeURIComponent(accountId)}/ledger${params.toString() ? `?${params.toString()}` : ""}`,
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil buku besar akun.");
    }
  },

    // AKUN KAS BANK
  akunKasBank: async (): Promise<AkunKasBank[]> => {
    try {
      const response = await apiRequest<{ data: AkunKasBank[] }>("/akun-kas-bank");
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil daftar akun kas bank.");
    }
  },

  getAkunKasBank: async (id: number): Promise<AkunKasBank> => {
    try {
      const response = await apiRequest<{ data: AkunKasBank }>(
        `/akun-kas-bank/${encodeURIComponent(String(id))}`,
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail akun kas bank.");
    }
  },

  createAkunKasBank: async (
    data: CreateAkunKasBankDto,
  ): Promise<AkunKasBank> => {
    try {
      const response = await apiRequest<{ data: AkunKasBank }>(
        "/akun-kas-bank",
        {
          method: "POST",
          body: data,
        },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membuat akun kas bank.");
    }
  },

  updateAkunKasBank: async (
    id: number,
    data: UpdateAkunKasBankDto,
  ): Promise<AkunKasBank> => {
    try {
      const response = await apiRequest<{ data: AkunKasBank }>(
        `/akun-kas-bank/${encodeURIComponent(String(id))}`,
        {
          method: "PUT",
          body: data,
        },
      );
      return (response as any)?.data?.data ?? response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memperbarui akun kas bank.");
    }
  },

  deleteAkunKasBank: async (id: number): Promise<void> => {
    try {
      await apiRequest<void>(
        `/akun-kas-bank/${encodeURIComponent(String(id))}`,
        {
          method: "DELETE",
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal menghapus akun kas bank.");
    }
  },
};