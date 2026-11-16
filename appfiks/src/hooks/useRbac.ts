import { useAppSelector } from "@/store/hooks";
import { hasPermission } from "@/services/rbac";
import type { Permission } from "@/types";

/**
 * Hook standar otorisasi & peran pengguna untuk semua modul frontend.
 * Memberikan akses ke currentRole, currentUser (actor), dan helper `can(permission)`.
 */
export function useRbac() {
  const role = useAppSelector((state) => state.autentikasi.currentRole);
  const actor = useAppSelector((state) => state.autentikasi.currentUser);
  const can = (permission: Permission) => hasPermission(role, permission);

  return { role, actor, can };
}
