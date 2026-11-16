
import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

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
import type { ShuAnggotaBasis } from "../../services/api/shuApi";

import {
  shuApi,
  type CreateShuSchemeDto,
  type SaveShuSchemeComponentDto,
  type SaveShuDeductionRuleDto,
  type CalculateShuDto,
  type PayShuRecipientDto,
  type ShuSchemeValidation,
} from "../../services/api/shuApi";

type ShuThunkConfig = {
  rejectValue: string;
};

interface UpdateShuSchemeDto {
  id: string;
  data: Partial<ShuScheme>;
}

interface ShuReviewDto {
  id: string;
  notes?: string;
}

interface SaveShuDistributionRulesDto {
  year: number;
  rows: ShuDistributionRow[];
}

interface ShuSchemeValidationResult extends ShuSchemeValidation {
  schemeId: string;
}

interface ShuDistributionRulesResult {
  year: number;
  rows: ShuDistributionRow[];
}

interface AnggotaShuDistributionResult {
  year: number;
  rows: AnggotaShuRow[];
}

interface PayShuRecipientRequest {
  recipientId: string;
  data: PayShuRecipientDto;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses data SHU.";
}

// SHU SCHEMES
export const fetchShuSchemes = createAsyncThunk<
  ShuScheme[],
  number | void,
  ShuThunkConfig
>("shu/fetchSchemes", async (year, { rejectWithValue }) => {
  try {
    return await shuApi.schemes(year ?? undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createShuScheme = createAsyncThunk<
  ShuScheme,
  CreateShuSchemeDto,
  ShuThunkConfig
>("shu/createScheme", async (data, { rejectWithValue }) => {
  try {
    return await shuApi.createScheme(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateShuScheme = createAsyncThunk<
  ShuScheme,
  UpdateShuSchemeDto,
  ShuThunkConfig
>("shu/updateScheme", async ({ id, data }, { rejectWithValue }) => {
  try {
    return await shuApi.updateScheme(id, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const approveShuScheme = createAsyncThunk<
  ShuScheme,
  string,
  ShuThunkConfig
>("shu/approveScheme", async (id, { rejectWithValue }) => {
  try {
    return await shuApi.approveScheme(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU SCHEME COMPONENTS
export const fetchShuSchemeComponents = createAsyncThunk<
  ShuSchemeComponent[],
  string,
  ShuThunkConfig
>("shu/fetchSchemeComponents", async (schemeId, { rejectWithValue }) => {
  try {
    return await shuApi.components(schemeId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const saveShuSchemeComponent = createAsyncThunk<
  ShuSchemeComponent,
  SaveShuSchemeComponentDto,
  ShuThunkConfig
>("shu/saveSchemeComponent", async (data, { rejectWithValue }) => {
  try {
    return await shuApi.saveComponent(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const deleteShuSchemeComponent = createAsyncThunk<
  string,
  string,
  ShuThunkConfig
>("shu/deleteSchemeComponent", async (id, { rejectWithValue }) => {
  try {
    await shuApi.deleteComponent(id);
    return id;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// VALIDATE SHU SCHEME
export const validateShuScheme = createAsyncThunk<
  ShuSchemeValidationResult,
  string,
  ShuThunkConfig
>("shu/validateScheme", async (schemeId, { rejectWithValue }) => {
  try {
    const result = await shuApi.validateScheme(schemeId);

    return {
      schemeId,
      ...result,
    };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU PERIODS
export const fetchShuPeriods = createAsyncThunk<
  ShuPeriod[],
  number | void,
  ShuThunkConfig
>("shu/fetchPeriods", async (year, { rejectWithValue }) => {
  try {
    return await shuApi.periods(year ?? undefined);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createShuPeriod = createAsyncThunk<
  ShuPeriod,
  string,
  ShuThunkConfig
>("shu/createPeriod", async (akuntansiPeriodId, { rejectWithValue }) => {
  try {
    return await shuApi.createPeriod(akuntansiPeriodId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const closeShuPeriod = createAsyncThunk<
  ShuPeriod,
  { id: string; meeting: { number: string; date: string } },
  ShuThunkConfig
>("shu/closePeriod", async ({ id, meeting }, { rejectWithValue }) => {
  try {
    return await shuApi.closePeriod(id, meeting);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU CALCULATIONS
export const fetchShuCalculations = createAsyncThunk<
  ShuCalculation[],
  string,
  ShuThunkConfig
>("shu/fetchCalculations", async (periodId, { rejectWithValue }) => {
  try {
    return await shuApi.calculations(periodId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchShuAnggotaBases = createAsyncThunk<
  ShuAnggotaBasis[],
  number,
  ShuThunkConfig
>("shu/fetchMemberBases", async (year, { rejectWithValue }) => {
  try {
    return await shuApi.memberBases(year);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchLatestShuAnggotaBases = createAsyncThunk<
  ShuAnggotaBasis[],
  void,
  ShuThunkConfig
>("shu/fetchLatestMemberBases", async (_, { rejectWithValue }) => {
  try {
    return await shuApi.latestMemberBases();
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const calculateShu = createAsyncThunk<
  ShuCalculation,
  CalculateShuDto,
  ShuThunkConfig
>("shu/calculate", async (data, { rejectWithValue }) => {
  try {
    return await shuApi.calculate(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const reviewShuCalculation = createAsyncThunk<
  ShuCalculation,
  ShuReviewDto,
  ShuThunkConfig
>("shu/reviewCalculation", async ({ id, notes }, { rejectWithValue }) => {
  try {
    return await shuApi.reviewCalculation(id, notes);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const approveShuCalculation = createAsyncThunk<
  ShuCalculation,
  ShuReviewDto,
  ShuThunkConfig
>("shu/approveCalculation", async ({ id, notes }, { rejectWithValue }) => {
  try {
    return await shuApi.approveCalculation(id, notes);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const cancelShuCalculation = createAsyncThunk<
  ShuCalculation,
  string,
  ShuThunkConfig
>("shu/cancelCalculation", async (id, { rejectWithValue }) => {
  try {
    return await shuApi.cancelCalculation(id);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU ALLOCATIONS
export const fetchShuAllocations = createAsyncThunk<
  ShuAllocation[],
  string,
  ShuThunkConfig
>("shu/fetchAllocations", async (calculationId, { rejectWithValue }) => {
  try {
    return await shuApi.allocations(calculationId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU RECIPIENTS
export const fetchShuRecipients = createAsyncThunk<
  ShuRecipient[],
  string,
  ShuThunkConfig
>("shu/fetchRecipients", async (calculationId, { rejectWithValue }) => {
  try {
    return await shuApi.recipients(calculationId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchShuRecipientDetails = createAsyncThunk<
  ShuRecipientComponent[],
  string,
  ShuThunkConfig
>("shu/fetchRecipientDetails", async (recipientId, { rejectWithValue }) => {
  try {
    return await shuApi.recipientDetails(recipientId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU DEDUCTIONS
export const fetchShuDeductions = createAsyncThunk<
  ShuDeduction[],
  string,
  ShuThunkConfig
>("shu/fetchDeductions", async (recipientId, { rejectWithValue }) => {
  try {
    return await shuApi.deductions(recipientId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchShuDeductionRules = createAsyncThunk<
  ShuDeductionRule[],
  boolean | void,
  ShuThunkConfig
>("shu/fetchDeductionRules", async (activeOnly, { rejectWithValue }) => {
  try {
    return await shuApi.deductionRules(activeOnly ?? true);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const saveShuDeductionRule = createAsyncThunk<
  ShuDeductionRule,
  SaveShuDeductionRuleDto,
  ShuThunkConfig
>("shu/saveDeductionRule", async (data, { rejectWithValue }) => {
  try {
    return await shuApi.saveDeductionRule(data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU PAYMENTS
export const fetchShuPayments = createAsyncThunk<
  ShuPayment[],
  string,
  ShuThunkConfig
>("shu/fetchPayments", async (recipientId, { rejectWithValue }) => {
  try {
    return await shuApi.payments(recipientId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const payShuRecipient = createAsyncThunk<
  ShuPayment,
  PayShuRecipientRequest,
  ShuThunkConfig
>("shu/payRecipient", async ({ recipientId, data }, { rejectWithValue }) => {
  try {
    return await shuApi.payRecipient(recipientId, data);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU MEMBER REPORT
export const fetchAnggotaShuDistribution = createAsyncThunk<
  AnggotaShuDistributionResult,
  number,
  ShuThunkConfig
>("shu/fetchMemberDistribution", async (year, { rejectWithValue }) => {
  try {
    const rows = await shuApi.memberDistribution(year);

    return { year, rows };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// SHU DISTRIBUTION RULES REPORT
export const fetchShuDistributionRules = createAsyncThunk<
  ShuDistributionRulesResult,
  number,
  ShuThunkConfig
>("shu/fetchDistributionRules", async (year, { rejectWithValue }) => {
  try {
    const rows = await shuApi.distributionRules(year);

    return { year, rows };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const saveShuDistributionRules = createAsyncThunk<
  ShuDistributionRulesResult,
  SaveShuDistributionRulesDto,
  ShuThunkConfig
>(
  "shu/saveDistributionRules",
  async ({ year, rows }, { rejectWithValue }) => {
    try {
      const savedRows = await shuApi.saveDistributionRules(year, rows);

      return {
        year,
        rows: savedRows,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

// STATE
interface ShuState {
  schemes: ShuScheme[];
  schemeComponents: ShuSchemeComponent[];
  schemeComponentsSchemeId: string | null;
  schemeValidation: ShuSchemeValidationResult | null;

  periods: ShuPeriod[];
  calculations: ShuCalculation[];
  calculationsPeriodId: string | null;
  detailCalculation: ShuCalculation | null;
  memberBases: ShuAnggotaBasis[];
  latestMemberBases: ShuAnggotaBasis[];
  loadingMemberBases: boolean;

  allocations: ShuAllocation[];
  allocationsCalculationId: string | null;

  recipients: ShuRecipient[];
  recipientsCalculationId: string | null;

  recipientDetails: ShuRecipientComponent[];
  recipientDetailsRecipientId: string | null;

  deductions: ShuDeduction[];
  deductionsRecipientId: string | null;

  deductionRules: ShuDeductionRule[];
  payments: ShuPayment[];
  paymentsRecipientId: string | null;

  memberDistribution: AnggotaShuRow[];
  memberDistributionYear: number | null;

  distributionRules: ShuDistributionRow[];
  distributionRulesYear: number | null;

  loadingSchemes: boolean;
  loadingSaveScheme: boolean;
  loadingSchemeComponents: boolean;
  loadingSaveComponent: boolean;
  loadingValidateScheme: boolean;
  loadingPeriods: boolean;
  loadingCalculations: boolean;
  loadingCalculate: boolean;
  loadingReviewCalculation: boolean;
  loadingApproveCalculation: boolean;
  loadingAllocations: boolean;
  loadingRecipients: boolean;
  loadingRecipientDetails: boolean;
  loadingDeductions: boolean;
  loadingDeductionRules: boolean;
  loadingSaveDeductionRule: boolean;
  loadingPayments: boolean;
  loadingPayRecipient: boolean;
  loadingMemberDistribution: boolean;
  loadingDistributionRules: boolean;
  loadingSaveDistributionRules: boolean;

  error: string | null;
}

const initialState: ShuState = {
  schemes: [],
  schemeComponents: [],
  schemeComponentsSchemeId: null,
  schemeValidation: null,

  periods: [],
  calculations: [],
  calculationsPeriodId: null,
  detailCalculation: null,
  memberBases: [],
  latestMemberBases: [],
  loadingMemberBases: false,

  allocations: [],
  allocationsCalculationId: null,

  recipients: [],
  recipientsCalculationId: null,

  recipientDetails: [],
  recipientDetailsRecipientId: null,

  deductions: [],
  deductionsRecipientId: null,

  deductionRules: [],
  payments: [],
  paymentsRecipientId: null,

  memberDistribution: [],
  memberDistributionYear: null,

  distributionRules: [],
  distributionRulesYear: null,

  loadingSchemes: false,
  loadingSaveScheme: false,
  loadingSchemeComponents: false,
  loadingSaveComponent: false,
  loadingValidateScheme: false,
  loadingPeriods: false,
  loadingCalculations: false,
  loadingCalculate: false,
  loadingReviewCalculation: false,
  loadingApproveCalculation: false,
  loadingAllocations: false,
  loadingRecipients: false,
  loadingRecipientDetails: false,
  loadingDeductions: false,
  loadingDeductionRules: false,
  loadingSaveDeductionRule: false,
  loadingPayments: false,
  loadingPayRecipient: false,
  loadingMemberDistribution: false,
  loadingDistributionRules: false,
  loadingSaveDistributionRules: false,

  error: null,
};

const shuSlice = createSlice({
  name: "shu",
  initialState,

  reducers: {
    schemeSaved: (state, action: PayloadAction<ShuScheme>) => {
      const index = state.schemes.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.schemes.unshift(action.payload);
      else state.schemes[index] = action.payload;
    },

    componentSaved: (state, action: PayloadAction<ShuSchemeComponent>) => {
      const index = state.schemeComponents.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.schemeComponents.unshift(action.payload);
      else state.schemeComponents[index] = action.payload;
    },

    componentRemoved: (state, action: PayloadAction<string>) => {
      state.schemeComponents = state.schemeComponents.filter((item) => item.id !== action.payload);
    },

    periodSaved: (state, action: PayloadAction<ShuPeriod>) => {
      const index = state.periods.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.periods.unshift(action.payload);
      else state.periods[index] = action.payload;
    },

    calculationSaved: (state, action: PayloadAction<ShuCalculation>) => {
      const index = state.calculations.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.calculations.unshift(action.payload);
      else state.calculations[index] = action.payload;
    },

    calculationResultStored: (
      state,
      action: PayloadAction<{
        calculation: ShuCalculation;
        allocations: ShuAllocation[];
        recipients: ShuRecipient[];
        recipientComponents: ShuRecipientComponent[];
        deductions: ShuDeduction[];
      }>,
    ) => {
      const { calculation, allocations, recipients, recipientComponents, deductions } = action.payload;
      state.calculations.unshift(calculation);
      state.allocations = allocations;
      state.recipients = recipients;
      state.recipientDetails = recipientComponents;
      state.deductions = deductions;
    },

    deductionSaved: (state, action: PayloadAction<ShuDeduction>) => {
      const index = state.deductions.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.deductions.unshift(action.payload);
      else state.deductions[index] = action.payload;
    },

    deductionRuleSaved: (state, action: PayloadAction<ShuDeductionRule>) => {
      const index = state.deductionRules.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.deductionRules.unshift(action.payload);
      else state.deductionRules[index] = action.payload;
    },

    paymentSaved: (state, action: PayloadAction<ShuPayment>) => {
      const index = state.payments.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.payments.unshift(action.payload);
      else state.payments[index] = action.payload;
    },

    recipientSaved: (state, action: PayloadAction<ShuRecipient>) => {
      const index = state.recipients.findIndex((item) => item.id === action.payload.id);
      if (index === -1) state.recipients.unshift(action.payload);
      else state.recipients[index] = action.payload;
    },

    clearShuError: (state) => {
      state.error = null;
    },

    clearShuSelection: (state) => {
      state.schemeComponents = [];
      state.schemeComponentsSchemeId = null;
      state.schemeValidation = null;

      state.detailCalculation = null;
      state.allocations = [];
      state.allocationsCalculationId = null;
      state.recipients = [];
      state.recipientsCalculationId = null;

      state.recipientDetails = [];
      state.recipientDetailsRecipientId = null;
      state.deductions = [];
      state.deductionsRecipientId = null;
      state.payments = [];
      state.paymentsRecipientId = null;
    },

    setShuCalculation: (
      state,
      action: PayloadAction<ShuCalculation | null>,
    ) => {
      state.detailCalculation = action.payload;
    },
  },

  extraReducers: (builder) => {
    builder
      // FETCH SHU SCHEMES
      .addCase(fetchShuSchemes.pending, (state) => {
        state.loadingSchemes = true;
        state.error = null;
      })
      .addCase(fetchShuSchemes.fulfilled, (state, action) => {
        state.loadingSchemes = false;
        state.schemes = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchShuSchemes.rejected, (state, action) => {
        state.loadingSchemes = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil skema SHU.";
      })

      // CREATE SHU SCHEME
      .addCase(createShuScheme.pending, (state) => {
        state.loadingSaveScheme = true;
        state.error = null;
      })
      .addCase(createShuScheme.fulfilled, (state, action) => {
        state.loadingSaveScheme = false;
        state.schemes.unshift(action.payload);
      })
      .addCase(createShuScheme.rejected, (state, action) => {
        state.loadingSaveScheme = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal membuat skema SHU.";
      })

      // UPDATE SHU SCHEME
      .addCase(updateShuScheme.pending, (state) => {
        state.loadingSaveScheme = true;
        state.error = null;
      })
      .addCase(updateShuScheme.fulfilled, (state, action) => {
        state.loadingSaveScheme = false;

        const index = state.schemes.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.schemes[index] = action.payload;
        } else {
          state.schemes.unshift(action.payload);
        }
      })
      .addCase(updateShuScheme.rejected, (state, action) => {
        state.loadingSaveScheme = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memperbarui skema SHU.";
      })

      // APPROVE SHU SCHEME
      .addCase(approveShuScheme.pending, (state) => {
        state.loadingSaveScheme = true;
        state.error = null;
      })
      .addCase(approveShuScheme.fulfilled, (state, action) => {
        state.loadingSaveScheme = false;

        const index = state.schemes.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.schemes[index] = action.payload;
        } else {
          state.schemes.unshift(action.payload);
        }
      })
      .addCase(approveShuScheme.rejected, (state, action) => {
        state.loadingSaveScheme = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyetujui skema SHU.";
      })

      // FETCH SCHEME COMPONENTS
      .addCase(fetchShuSchemeComponents.pending, (state) => {
        state.loadingSchemeComponents = true;
        state.error = null;
      })
      .addCase(fetchShuSchemeComponents.fulfilled, (state, action) => {
        state.loadingSchemeComponents = false;
        state.schemeComponents = Array.isArray(action.payload) ? action.payload : [];
        state.schemeComponentsSchemeId = action.meta.arg;
      })
      .addCase(fetchShuSchemeComponents.rejected, (state, action) => {
        state.loadingSchemeComponents = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil komponen skema SHU.";
      })

      // SAVE SCHEME COMPONENT
      .addCase(saveShuSchemeComponent.pending, (state) => {
        state.loadingSaveComponent = true;
        state.error = null;
      })
      .addCase(saveShuSchemeComponent.fulfilled, (state, action) => {
        state.loadingSaveComponent = false;

        const index = state.schemeComponents.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.schemeComponents[index] = action.payload;
        } else {
          state.schemeComponents.unshift(action.payload);
        }
      })
      .addCase(saveShuSchemeComponent.rejected, (state, action) => {
        state.loadingSaveComponent = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyimpan komponen skema SHU.";
      })
      .addCase(deleteShuSchemeComponent.fulfilled, (state, action) => {
        state.schemeComponents = state.schemeComponents.filter(
          (item) => item.id !== action.payload,
        );
      })
      .addCase(deleteShuSchemeComponent.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menghapus komponen skema SHU.";
      })

      // VALIDATE SCHEME
      .addCase(validateShuScheme.pending, (state) => {
        state.loadingValidateScheme = true;
        state.error = null;
      })
      .addCase(validateShuScheme.fulfilled, (state, action) => {
        state.loadingValidateScheme = false;
        state.schemeValidation = action.payload;
      })
      .addCase(validateShuScheme.rejected, (state, action) => {
        state.loadingValidateScheme = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal memvalidasi skema SHU.";
      })

      // FETCH SHU PERIODS
      .addCase(fetchShuPeriods.pending, (state) => {
        state.loadingPeriods = true;
        state.error = null;
      })
      .addCase(fetchShuPeriods.fulfilled, (state, action) => {
        state.loadingPeriods = false;
        state.periods = Array.isArray(action.payload) ? action.payload : [];
        state.calculations = [];
        state.calculationsPeriodId = null;
      })
      .addCase(fetchShuPeriods.rejected, (state, action) => {
        state.loadingPeriods = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil periode SHU.";
      })
      .addCase(createShuPeriod.fulfilled, (state, action) => {
        state.periods.unshift(action.payload);
      })
      .addCase(createShuPeriod.rejected, (state, action) => {
        state.error =
          action.payload ?? action.error.message ?? "Gagal membuka periode SHU.";
      })
      .addCase(closeShuPeriod.fulfilled, (state, action) => {
        const index = state.periods.findIndex(
          (period) => period.id === action.payload.id,
        );
        if (index !== -1) state.periods[index] = action.payload;
      })
      .addCase(closeShuPeriod.rejected, (state, action) => {
        state.error =
          action.payload ?? action.error.message ?? "Gagal menutup periode SHU.";
      })

      // FETCH CALCULATIONS
      .addCase(fetchShuCalculations.pending, (state) => {
        state.loadingCalculations = true;
        state.error = null;
      })
      .addCase(fetchShuCalculations.fulfilled, (state, action) => {
        state.loadingCalculations = false;
        const incoming = Array.isArray(action.payload) ? action.payload : [];
        const existing = Array.isArray(state.calculations) ? state.calculations : [];
        state.calculations = [
          ...existing.filter(
            (calculation) => calculation.shuPeriodId !== action.meta.arg,
          ),
          ...incoming,
        ];
        state.calculationsPeriodId = action.meta.arg;
      })
      .addCase(fetchShuCalculations.rejected, (state, action) => {
        state.loadingCalculations = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil perhitungan SHU.";
      })
      .addCase(fetchShuAnggotaBases.fulfilled, (state, action) => {
        state.loadingMemberBases = false;
        state.memberBases = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchShuAnggotaBases.rejected, (state, action) => {
        state.loadingMemberBases = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil basis anggota.";
      })
      .addCase(fetchShuAnggotaBases.pending, (state) => {
        state.loadingMemberBases = true;
        state.error = null;
      })
      .addCase(fetchLatestShuAnggotaBases.fulfilled, (state, action) => {
        state.loadingMemberBases = false;
        state.latestMemberBases = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchLatestShuAnggotaBases.rejected, (state, action) => {
        state.loadingMemberBases = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil basis SHU terakhir.";
      })
      .addCase(fetchLatestShuAnggotaBases.pending, (state) => {
        state.loadingMemberBases = true;
        state.error = null;
      })

      // CALCULATE SHU
      .addCase(calculateShu.pending, (state) => {
        state.loadingCalculate = true;
        state.error = null;
      })
      .addCase(calculateShu.fulfilled, (state, action) => {
        state.loadingCalculate = false;
        state.detailCalculation = action.payload;

        const index = state.calculations.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.calculations[index] = action.payload;
        } else {
          state.calculations.unshift(action.payload);
        }

        state.calculationsPeriodId = action.meta.arg.periodId;
      })
      .addCase(calculateShu.rejected, (state, action) => {
        state.loadingCalculate = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal menghitung SHU.";
      })

      // REVIEW SHU CALCULATION
      .addCase(reviewShuCalculation.pending, (state) => {
        state.loadingReviewCalculation = true;
        state.error = null;
      })
      .addCase(reviewShuCalculation.fulfilled, (state, action) => {
        state.loadingReviewCalculation = false;
        state.detailCalculation = action.payload;

        const index = state.calculations.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.calculations[index] = action.payload;
        }
      })
      .addCase(reviewShuCalculation.rejected, (state, action) => {
        state.loadingReviewCalculation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal melakukan review perhitungan SHU.";
      })

      // APPROVE SHU CALCULATION
      .addCase(approveShuCalculation.pending, (state) => {
        state.loadingApproveCalculation = true;
        state.error = null;
      })
      .addCase(approveShuCalculation.fulfilled, (state, action) => {
        state.loadingApproveCalculation = false;
        state.detailCalculation = action.payload;

        const index = state.calculations.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.calculations[index] = action.payload;
        }
      })
      .addCase(approveShuCalculation.rejected, (state, action) => {
        state.loadingApproveCalculation = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyetujui perhitungan SHU.";
      })
      .addCase(cancelShuCalculation.fulfilled, (state, action) => {
        const index = state.calculations.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (index !== -1) state.calculations[index] = action.payload;
      })
      .addCase(cancelShuCalculation.rejected, (state, action) => {
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal membatalkan perhitungan SHU.";
      })

      // FETCH ALLOCATIONS
      .addCase(fetchShuAllocations.pending, (state) => {
        state.loadingAllocations = true;
        state.error = null;
      })
      .addCase(fetchShuAllocations.fulfilled, (state, action) => {
        state.loadingAllocations = false;
        state.allocations = Array.isArray(action.payload) ? action.payload : [];
        state.allocationsCalculationId = action.meta.arg;
      })
      .addCase(fetchShuAllocations.rejected, (state, action) => {
        state.loadingAllocations = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil alokasi SHU.";
      })

      // FETCH RECIPIENTS
      .addCase(fetchShuRecipients.pending, (state) => {
        state.loadingRecipients = true;
        state.error = null;
      })
      .addCase(fetchShuRecipients.fulfilled, (state, action) => {
        state.loadingRecipients = false;
        state.recipients = Array.isArray(action.payload) ? action.payload : [];
        state.recipientsCalculationId = action.meta.arg;
        state.recipientDetails = [];
        state.recipientDetailsRecipientId = null;
      })
      .addCase(fetchShuRecipients.rejected, (state, action) => {
        state.loadingRecipients = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil penerima SHU.";
      })

      // FETCH RECIPIENT DETAILS
      .addCase(fetchShuRecipientDetails.pending, (state) => {
        state.loadingRecipientDetails = true;
        state.error = null;
      })
      .addCase(fetchShuRecipientDetails.fulfilled, (state, action) => {
        state.loadingRecipientDetails = false;
        const incoming = Array.isArray(action.payload) ? action.payload : [];
        state.recipientDetails = [
          ...state.recipientDetails.filter(
            (detail) => detail.recipientResultId !== action.meta.arg,
          ),
          ...incoming,
        ];
        state.recipientDetailsRecipientId = action.meta.arg;
      })
      .addCase(fetchShuRecipientDetails.rejected, (state, action) => {
        state.loadingRecipientDetails = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil rincian SHU penerima.";
      })

      // FETCH DEDUCTIONS
      .addCase(fetchShuDeductions.pending, (state) => {
        state.loadingDeductions = true;
        state.error = null;
      })
      .addCase(fetchShuDeductions.fulfilled, (state, action) => {
        state.loadingDeductions = false;
        state.deductions = Array.isArray(action.payload) ? action.payload : [];
        state.deductionsRecipientId = action.meta.arg;
      })
      .addCase(fetchShuDeductions.rejected, (state, action) => {
        state.loadingDeductions = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil potongan SHU.";
      })

      // FETCH DEDUCTION RULES
      .addCase(fetchShuDeductionRules.pending, (state) => {
        state.loadingDeductionRules = true;
        state.error = null;
      })
      .addCase(fetchShuDeductionRules.fulfilled, (state, action) => {
        state.loadingDeductionRules = false;
        state.deductionRules = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchShuDeductionRules.rejected, (state, action) => {
        state.loadingDeductionRules = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil aturan potongan SHU.";
      })

      // SAVE DEDUCTION RULE
      .addCase(saveShuDeductionRule.pending, (state) => {
        state.loadingSaveDeductionRule = true;
        state.error = null;
      })
      .addCase(saveShuDeductionRule.fulfilled, (state, action) => {
        state.loadingSaveDeductionRule = false;

        const index = state.deductionRules.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.deductionRules[index] = action.payload;
        } else {
          state.deductionRules.unshift(action.payload);
        }
      })
      .addCase(saveShuDeductionRule.rejected, (state, action) => {
        state.loadingSaveDeductionRule = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyimpan aturan potongan SHU.";
      })

      // FETCH PAYMENTS
      .addCase(fetchShuPayments.pending, (state) => {
        state.loadingPayments = true;
        state.error = null;
      })
      .addCase(fetchShuPayments.fulfilled, (state, action) => {
        state.loadingPayments = false;
        state.payments = Array.isArray(action.payload) ? action.payload : [];
        state.paymentsRecipientId = action.meta.arg;
      })
      .addCase(fetchShuPayments.rejected, (state, action) => {
        state.loadingPayments = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal mengambil pembayaran SHU.";
      })

      // PAY RECIPIENT
      .addCase(payShuRecipient.pending, (state) => {
        state.loadingPayRecipient = true;
        state.error = null;
      })
      .addCase(payShuRecipient.fulfilled, (state, action) => {
        state.loadingPayRecipient = false;

        const index = state.payments.findIndex(
          (item) => String(item.id) === String(action.payload.id),
        );

        if (index !== -1) {
          state.payments[index] = action.payload;
        } else {
          state.payments.unshift(action.payload);
        }

        state.paymentsRecipientId = action.meta.arg.recipientId;
      })
      .addCase(payShuRecipient.rejected, (state, action) => {
        state.loadingPayRecipient = false;
        state.error =
          action.payload ?? action.error.message ?? "Gagal memproses pembayaran SHU.";
      })

      // FETCH MEMBER SHU DISTRIBUTION
      .addCase(fetchAnggotaShuDistribution.pending, (state) => {
        state.loadingMemberDistribution = true;
        state.error = null;
      })
      .addCase(fetchAnggotaShuDistribution.fulfilled, (state, action) => {
        state.loadingMemberDistribution = false;
        state.memberDistribution = Array.isArray(action.payload?.rows)
          ? action.payload.rows
          : Array.isArray(action.payload)
            ? action.payload
            : [];
        state.memberDistributionYear = action.payload?.year ?? null;
      })
      .addCase(fetchAnggotaShuDistribution.rejected, (state, action) => {
        state.loadingMemberDistribution = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil laporan SHU anggota.";
      })

      // FETCH SHU DISTRIBUTION RULES
      .addCase(fetchShuDistributionRules.pending, (state) => {
        state.loadingDistributionRules = true;
        state.error = null;
      })
      .addCase(fetchShuDistributionRules.fulfilled, (state, action) => {
        state.loadingDistributionRules = false;
        state.distributionRules = Array.isArray(action.payload?.rows)
          ? action.payload.rows
          : Array.isArray(action.payload)
            ? action.payload
            : [];
        state.distributionRulesYear = action.payload?.year ?? null;
      })
      .addCase(fetchShuDistributionRules.rejected, (state, action) => {
        state.loadingDistributionRules = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal mengambil aturan distribusi SHU.";
      })

      // SAVE SHU DISTRIBUTION RULES
      .addCase(saveShuDistributionRules.pending, (state) => {
        state.loadingSaveDistributionRules = true;
        state.error = null;
      })
      .addCase(saveShuDistributionRules.fulfilled, (state, action) => {
        state.loadingSaveDistributionRules = false;
        state.distributionRules = action.payload.rows;
        state.distributionRulesYear = action.payload.year;
      })
      .addCase(saveShuDistributionRules.rejected, (state, action) => {
        state.loadingSaveDistributionRules = false;
        state.error =
          action.payload ??
          action.error.message ??
          "Gagal menyimpan aturan distribusi SHU.";
      });
  },
});
export const shuActions = shuSlice.actions;

export const {
  clearShuError,
  clearShuSelection,
  setShuCalculation,
} = shuSlice.actions;

export default shuSlice.reducer;