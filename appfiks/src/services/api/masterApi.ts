import type {
  PinjamanApprovalStep,
} from "../../types/cooperative-modules";
import type { SimpananTypeMaster } from "../../types/cooperative-extra";
import { apiRequest } from "./client";

interface ApiResponse<T> {
  data?: {
    data?: T;
  } | null;
}

async function requestData<T>(
  path: string,
  options?: Parameters<typeof apiRequest>[1],
): Promise<T> {
  const response = await apiRequest<ApiResponse<T>>(path, options);
  const data = response.data?.data;

  if (data === undefined) {
    throw new Error("Respons data dari server tidak valid.");
  }

  return data;
}

export type SaveSimpananTypeDto = Omit<SimpananTypeMaster, "id"> & {
  id?: string;
};

export type SavePinjamanApprovalStepDto = Omit<PinjamanApprovalStep, "id"> & {
  id?: string;
};

export const masterApi = {
  savingsTypes: () => requestData<SimpananTypeMaster[]>("/jenis-simpanan"),
  saveSavingsType: (data: SaveSimpananTypeDto) =>
    requestData<SimpananTypeMaster>(
      data.id
        ? `/jenis-simpanan/${encodeURIComponent(data.id)}`
        : "/jenis-simpanan",
      { method: data.id ? "PUT" : "POST", body: data },
    ),
  loanApprovalSteps: () =>
    requestData<PinjamanApprovalStep[]>("/persetujuan-pinjaman"),
  saveLoanApprovalStep: (data: SavePinjamanApprovalStepDto) =>
    requestData<PinjamanApprovalStep>(
      data.id
        ? `/persetujuan-pinjaman/${encodeURIComponent(data.id)}`
        : "/persetujuan-pinjaman",
      { method: data.id ? "PUT" : "POST", body: data },
    ),
};
