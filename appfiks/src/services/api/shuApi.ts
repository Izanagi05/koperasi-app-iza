import type {
  AnggotaShuRow,
  ShuDistributionRow,
} from "../../types/cooperative-reports";
import type {
  ShuAllocation,
  ShuCalculation,
  ShuDeduction,
  ShuDeductionRule,
  ShuPayment,
  ShuPeriod,
  ShuRecipient,
  ShuRecipientComponent,
  ShuScheme,
  ShuSchemeComponent,
} from "../../types/cooperative-modules";
import { apiRequest } from "./client";
import { ensureArray } from "@/utils/array";

export interface ShuSchemeValidation {
  valid: boolean;
  errors: string[];
  topLevelTotal: number;
  parentTotals: Record<string, number>;
}

export interface CalculateShuDto {
  periodId: string;
  schemeId: string;
  taxAndAdjustments?: number;
  notes?: string;
  members?: Array<{
    memberId: string;
    name: string;
    basicSavings: number;
    mandatorySavings: number;
    loanService: number;
    purchases: number;
  }>;
}

export interface ShuAnggotaBasis {
  memberId: string;
  name: string;
  basicSavings: number;
  mandatorySavings: number;
  remainingDebt: number;
  loanService: number;
  purchases: number;
  training: number;
}

export type CreateShuSchemeDto = Omit<ShuScheme, "id" | "status">;

export type SaveShuSchemeComponentDto = Omit<
  ShuSchemeComponent,
  "id"
> & {
  id?: string;
};

export type SaveShuDeductionRuleDto = Omit<
  ShuDeductionRule,
  "id"
> & {
  id?: string;
};

export type PayShuRecipientDto = Omit<
  ShuPayment,
  | "id"
  | "recipientResultId"
  | "financeTransactionId"
  | "referenceNumber"
  | "status"
  | "processedBy"
>;

function handleServiceError(error: unknown, fallback: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(fallback);
}

export const shuApi = {
  // SHU SCHEMES
  schemes: async (year?: number): Promise<ShuScheme[]> => {
    try {
      const response = await apiRequest<any>(
        `/skema-shu${year ? `?tahun=${year}` : ""}`,
      );
      return ensureArray<ShuScheme>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil skema SHU.");
    }
  },

  createScheme: async (
    data: CreateShuSchemeDto,
  ): Promise<ShuScheme> => {
    try {
      const response = await apiRequest<{ data: ShuScheme }>("/skema-shu", {
        method: "POST",
        body: data,
      });
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membuat skema SHU.");
    }
  },

  updateScheme: async (
    id: string,
    data: Partial<ShuScheme>,
  ): Promise<ShuScheme> => {
    try {
      const response = await apiRequest<{ data: ShuScheme }>(
        `/skema-shu/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memperbarui skema SHU.");
    }
  },

  approveScheme: async (id: string): Promise<ShuScheme> => {
    try {
      const response = await apiRequest<{ data: ShuScheme }>(
        `/skema-shu/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: { status: "APPROVED" },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyetujui skema SHU.");
    }
  },

  components: async (
    schemeId: string,
  ): Promise<ShuSchemeComponent[]> => {
    try {
      const response = await apiRequest<any>(
        `/komponen-skema-shu?id_skema_shu=${encodeURIComponent(schemeId)}`,
      );
      return ensureArray<ShuSchemeComponent>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil komponen skema SHU.");
    }
  },

  saveComponent: async (
    data: SaveShuSchemeComponentDto,
  ): Promise<ShuSchemeComponent> => {
    try {
      const response = await apiRequest<{ data: ShuSchemeComponent }>(
        data.id
          ? `/komponen-skema-shu/${encodeURIComponent(data.id)}`
          : "/komponen-skema-shu",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan komponen skema SHU.");
    }
  },

  deleteComponent: async (id: string): Promise<void> => {
    try {
      await apiRequest<void>(`/komponen-skema-shu/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    } catch (error) {
      handleServiceError(error, "Gagal menghapus komponen skema SHU.");
    }
  },

  validateScheme: async (
    schemeId: string,
  ): Promise<ShuSchemeValidation> => {
    try {
      const response = await apiRequest<{ data: ShuSchemeValidation }>(
        `/skema-shu/${encodeURIComponent(schemeId)}`,
        {},
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memvalidasi skema SHU.");
    }
  },

  // SHU PERIODS
  periods: async (year?: number): Promise<ShuPeriod[]> => {
    try {
      const response = await apiRequest<any>(
        `/periode-shu${year ? `?tahun=${year}` : ""}`,
      );
      return ensureArray<ShuPeriod>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil periode SHU.");
    }
  },

  createPeriod: async (akuntansiPeriodId: string): Promise<ShuPeriod> => {
    try {
      const response = await apiRequest<{ data: ShuPeriod }>("/periode-shu", {
        method: "POST",
        body: { accountingPeriodId: akuntansiPeriodId },
      });
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membuka periode SHU.");
    }
  },

  closePeriod: async (
    id: string,
    meeting: { number: string; date: string },
  ): Promise<ShuPeriod> => {
    try {
      const response = await apiRequest<{ data: ShuPeriod }>(
        `/periode-shu/${encodeURIComponent(id)}`,
        { method: "PATCH", body: meeting },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menutup periode SHU.");
    }
  },

  // SHU CALCULATIONS
  calculations: async (
    periodId: string,
  ): Promise<ShuCalculation[]> => {
    try {
      const response = await apiRequest<any>(
        `/hasil-alokasi-shu?id_periode_shu=${encodeURIComponent(periodId)}`,
      );
      return ensureArray<ShuCalculation>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil perhitungan SHU.");
    }
  },

  memberBases: async (year: number): Promise<ShuAnggotaBasis[]> => {
    try {
      const response = await apiRequest<any>(
        `/hasil-alokasi-shu?tahun=${encodeURIComponent(String(year))}`,
      );
      return ensureArray<ShuAnggotaBasis>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil basis anggota untuk SHU.");
    }
  },

  latestMemberBases: async (): Promise<ShuAnggotaBasis[]> => {
    try {
      const response = await apiRequest<any>(
        "/hasil-alokasi-shu",
      );
      return ensureArray<ShuAnggotaBasis>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil basis dari perhitungan SHU terakhir.");
    }
  },

  calculate: async (
    data: CalculateShuDto,
  ): Promise<ShuCalculation> => {
    try {
      const response = await apiRequest<{ data: ShuCalculation }>(
        "/hasil-alokasi-shu",
        {
          method: "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menghitung SHU.");
    }
  },

  reviewCalculation: async (
    id: string,
    notes?: string,
  ): Promise<ShuCalculation> => {
    try {
      const response = await apiRequest<{ data: ShuCalculation }>(
        `/hasil-alokasi-shu/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: { action: "review", notes },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal melakukan review perhitungan SHU.");
    }
  },

  approveCalculation: async (
    id: string,
    notes?: string,
  ): Promise<ShuCalculation> => {
    try {
      const response = await apiRequest<{ data: ShuCalculation }>(
        `/hasil-alokasi-shu/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: { action: "approve", notes },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyetujui perhitungan SHU.");
    }
  },

  cancelCalculation: async (id: string): Promise<ShuCalculation> => {
    try {
      const response = await apiRequest<{ data: ShuCalculation }>(
        `/hasil-alokasi-shu/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membatalkan perhitungan SHU.");
    }
  },

  // ALLOCATIONS AND RECIPIENTS
  allocations: async (
    calculationId: string,
  ): Promise<ShuAllocation[]> => {
    try {
      const response = await apiRequest<any>(
        `/hasil-alokasi-shu?id_hasil_alokasi=${encodeURIComponent(calculationId)}`,
      );
      return ensureArray<ShuAllocation>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil alokasi SHU.");
    }
  },

  recipients: async (
    calculationId: string,
  ): Promise<ShuRecipient[]> => {
    try {
      const response = await apiRequest<any>(
        `/hasil-shu-penerima?id_hasil_alokasi=${encodeURIComponent(calculationId)}`,
      );
      return ensureArray<ShuRecipient>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil penerima SHU.");
    }
  },

  recipientDetails: async (
    recipientId: string,
  ): Promise<ShuRecipientComponent[]> => {
    try {
      const response = await apiRequest<any>(
        `/detail-hasil-shu?id_hasil_shu_penerima=${encodeURIComponent(recipientId)}`,
      );
      return ensureArray<ShuRecipientComponent>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil rincian SHU penerima.");
    }
  },

  // SHU DEDUCTIONS
  deductions: async (
    recipientId: string,
  ): Promise<ShuDeduction[]> => {
    try {
      const response = await apiRequest<any>(
        `/detail-hasil-shu?type=deductions&id_hasil_shu_penerima=${encodeURIComponent(recipientId)}`,
      );
      return ensureArray<ShuDeduction>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil potongan SHU.");
    }
  },

  deductionRules: async (
    activeOnly = true,
  ): Promise<ShuDeductionRule[]> => {
    try {
      const response = await apiRequest<any>(
        `/shu/deduction-rules?activeOnly=${activeOnly}`,
      );
      return ensureArray<ShuDeductionRule>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil aturan potongan SHU.");
    }
  },

  saveDeductionRule: async (
    data: SaveShuDeductionRuleDto,
  ): Promise<ShuDeductionRule> => {
    try {
      const response = await apiRequest<{ data: ShuDeductionRule }>(
        data.id
          ? `/shu/deduction-rules/${encodeURIComponent(data.id)}`
          : "/shu/deduction-rules",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan aturan potongan SHU.");
    }
  },

  // SHU PAYMENTS
  payments: async (recipientId: string): Promise<ShuPayment[]> => {
    try {
      const response = await apiRequest<any>(
        `/pembayaran-shu?id_hasil_shu_penerima=${encodeURIComponent(recipientId)}`,
      );
      return ensureArray<ShuPayment>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil pembayaran SHU.");
    }
  },

  payRecipient: async (
    recipientId: string,
    data: PayShuRecipientDto,
  ): Promise<ShuPayment> => {
    try {
      const response = await apiRequest<{ data: ShuPayment }>(
        "/pembayaran-shu",
        {
          method: "POST",
          body: { ...data, recipientId },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memproses pembayaran SHU.");
    }
  },

  // SHU REPORTS
  memberDistribution: async (
    year: number,
  ): Promise<AnggotaShuRow[]> => {
    try {
      const response = await apiRequest<any>(
        `/reports/shu/members?year=${year}`,
      );
      return ensureArray<AnggotaShuRow>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil laporan SHU anggota.");
    }
  },

  distributionRules: async (
    year: number,
  ): Promise<ShuDistributionRow[]> => {
    try {
      const response = await apiRequest<any>(
        `/reports/shu/distribution-rules?year=${year}`,
      );
      return ensureArray<ShuDistributionRow>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil aturan distribusi SHU.");
    }
  },

  saveDistributionRules: async (
    year: number,
    rows: ShuDistributionRow[],
  ): Promise<ShuDistributionRow[]> => {
    try {
      const response = await apiRequest<any>(
        `/reports/shu/distribution-rules?year=${year}`,
        {
          method: "PUT",
          body: { rows },
        },
      );
      return ensureArray<ShuDistributionRow>(response);
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan aturan distribusi SHU.");
    }
  },
};