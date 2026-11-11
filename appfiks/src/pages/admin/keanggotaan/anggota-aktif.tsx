import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppSelector } from "@/store/hooks";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";
import { fmtDate, rp } from "@/utils/format";
import type { Anggota } from "@/types";

export default function AdminKeanggotaanAnggotaAktifPage() {
  const anggota = useAppSelector((state) => state.anggota.allItems);
  const pinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const simpanan = useAppSelector((state) => state.simpanan.allItems);
  const navigate = useNavigate();
  const active = anggota.filter((m) => m.status === "ACTIVE");
  const simpananSummary = (anggotaId: string) => {
    const entries = simpanan.filter((entry) => entry.memberId === anggotaId);
    const pokok = entries.filter((entry) => entry.type === "POKOK").reduce((sum, entry) => sum + entry.amount, 0);
    const wajib = entries.filter((entry) => entry.type === "WAJIB").reduce((sum, entry) => sum + entry.amount, 0);
    return { pokok, wajib, total: pokok + wajib };
  };
  const debt = (id: string) => pinjaman.filter((l) => l.memberId === id && ["ACTIVE", "EXTENDED"].includes(l.status)).reduce((s, l) => s + l.remainingBalance, 0);

  const columns: Column<Anggota>[] = [
    { key: "n", header: "No. Anggota", render: (m) => <span className="font-mono font-semibold text-[#09A46E]">{m.memberNumber}</span> },
    { key: "m", header: "Anggota", render: (m) => <div><div className="font-semibold text-[#17211C]">{m.fullName}</div><div className="text-[10px] text-[#7A857F]">NIK {m.nik}</div></div> },
    { key: "a", header: "Aktif Sejak", render: (m) => fmtDate(m.activatedAt) },
    { key: "s", header: "Simpanan", align: "right", render: (m) => rp(simpananSummary(m.id).total) },
    { key: "p", header: "Sisa Pinjaman", align: "right", render: (m) => (debt(m.id) ? <span className="text-amber-700 font-semibold tabular-nums">{rp(debt(m.id))}</span> : "-") },
    { key: "st", header: "Status", render: (m) => <AnggotaStatusBadge status={(m.status as any) || 'ACTIVE'} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Anggota Aktif" description="Klik anggota untuk melihat profil, dokumen, dan riwayat status." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Anggota Aktif" value={active.length} /><StatCard label="Total Simpanan" value={rp(active.reduce((s, m) => s + simpananSummary(m.id).total, 0))} /><StatCard label="Memiliki Pinjaman" value={active.filter((m) => debt(m.id) > 0).length} /></div>
      <Card><DataTable rows={active} columns={columns} rowKey={(m) => m.id} searchText={(m) => `${m.memberNumber} ${m.fullName} ${m.nik}`} searchPlaceholder="Cari nama / NIK / nomor..." onRowClick={(m) => navigate(ROUTES.admin.keanggotaan.detail.replace(":id", m.id))} /></Card>
    </div>
  );
}
