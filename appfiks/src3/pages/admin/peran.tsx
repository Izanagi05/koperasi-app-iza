import { allCredentials } from "@/services/authService";
import { ROLE_PERMISSIONS, getRoleBadgeLabel } from "@/services/rbac";
import PageHeader, { Card } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/Badge";
import type { UserRole } from "@/types";

const ROLES: UserRole[] = ["ketua", "sekretaris", "bendahara", "pengawas", "anggota", "calon_anggota"];

export default function AdminPeranPage() {
  const creds = allCredentials();
  return (
    <div className="space-y-6">
      <PageHeader title="Peran" description="Peran dan ringkasan kewenangan. Pembatasan akses sebenarnya harus ditegakkan juga di backend." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ROLES.map((r) => {
          const b = getRoleBadgeLabel(r);
          return (
            <Card key={r} title={b.label} description={b.desc} actions={<Badge variant="neutral" size="sm">{creds.filter((c) => c.user.role === r).length} akun</Badge>}>
              <div className="text-xs text-[#526158]">{ROLE_PERMISSIONS[r].length} izin: {ROLE_PERMISSIONS[r].slice(0, 6).join(", ")}{ROLE_PERMISSIONS[r].length > 6 ? ` +${ROLE_PERMISSIONS[r].length - 6} lainnya` : ""}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
