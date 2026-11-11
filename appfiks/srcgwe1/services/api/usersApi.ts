import type { ManagedPengguna } from "../../types/cooperative-extra";
import { apiRequest } from "./client";

export const penggunaApi = {
  list: () => apiRequest<ManagedPengguna[]>("/admin/users"),
  setActive: (id: string, isActive: boolean) =>
    apiRequest<ManagedPengguna>(`/admin/users/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: { isActive },
    }),
};
