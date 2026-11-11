import { ROLE_PERMISSIONS, getRoleBadgeLabel } from "@/services/rbac";
import PageHeader, { Card } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/Badge";
import type { PenggunaRole } from "@/types";
import { useAppSelector } from "@/store/hooks";

const ROLES: PenggunaRole[] = ["ketua", "sekretaris", "bendahara", "pengawas", "anggota", "calon_anggota"];

export default function AdminPeranPage() {
  const pengguna = useAppSelector((state) => state.pengguna.items);
  const loading = useAppSelector((state) => state.pengguna.loading);
  const error = useAppSelector((state) => state.pengguna.error);
  return (
    <div className="space-y-6">
      <PageHeader title="Peran" description="Peran dan ringkasan kewenangan. Pembatasan akses sebenarnya harus ditegakkan juga di backend." />
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ROLES.map((r) => {
          const b = getRoleBadgeLabel(r);
          return (
            <Card key={r} title={b.label} description={b.desc} actions={<Badge variant="neutral" size="sm">{loading ? "Memuat..." : `${pengguna.filter((pengguna) => pengguna.role === r).length} akun`}</Badge>}>
              <div className="text-xs text-[#526158]">{ROLE_PERMISSIONS[r].length} izin: {ROLE_PERMISSIONS[r].slice(0, 6).join(", ")}{ROLE_PERMISSIONS[r].length > 6 ? ` +${ROLE_PERMISSIONS[r].length - 6} lainnya` : ""}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
