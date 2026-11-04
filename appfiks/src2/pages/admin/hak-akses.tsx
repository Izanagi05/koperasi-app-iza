import { ROLE_PERMISSIONS, getRoleBadgeLabel } from "src3/services/rbac";
import PageHeader, { Card } from "src3/components/common/PageHeader";
import type { Permission, UserRole } from "src3/types";

const ROLES: UserRole[] = ["ketua", "sekretaris", "bendahara", "pengawas", "anggota", "calon_anggota"];
const GROUPS: Array<[string, string]> = [["members", "Keanggotaan"], ["savings", "Simpanan"], ["loans", "Pinjaman"], ["cash", "Kas"], ["accounting", "Akuntansi"], ["stock", "Persediaan"], ["shu", "SHU"], ["reports", "Laporan"], ["content", "Konten"], ["settings", "Pengaturan"], ["audit", "Audit"], ["users", "Pengguna"]];

export default function AdminHakAksesPage() {
  const all = [...new Set(Object.values(ROLE_PERMISSIONS).flat())] as Permission[];
  return (
    <div className="space-y-6">
      <PageHeader title="Hak Akses" description="Matriks izin per peran (hanya baca). Izin didefinisikan di services/rbac.ts dan menu per URL di config/access.ts; ubah di sana atau pindahkan ke backend." />
      {GROUPS.map(([prefix, label]) => {
        const perms = all.filter((p) => p.startsWith(`${prefix}.`));
        if (perms.length === 0) return null;
        return (
          <Card key={prefix} title={label}>
            <div className="overflow-x-auto"><table className="w-full text-xs">
              <thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Izin</th>{ROLES.map((r) => <th key={r} className="text-center font-medium px-2">{getRoleBadgeLabel(r).label}</th>)}</tr></thead>
              <tbody className="divide-y divide-[#F0F3EF]">{perms.map((p) => (<tr key={p}><td className="py-2 font-mono text-[#17211C]">{p}</td>{ROLES.map((r) => <td key={r} className="text-center">{ROLE_PERMISSIONS[r].includes(p) ? <span className="text-emerald-700 font-bold">✓</span> : <span className="text-stone-300">–</span>}</td>)}</tr>))}</tbody>
            </table></div>
          </Card>
        );
      })}
    </div>
  );
}
