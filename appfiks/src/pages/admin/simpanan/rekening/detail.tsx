import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppSelector } from "@/store/hooks";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { fmtDate, rp } from "@/utils/format";
import type { SimpananTransaksi } from "@/types";

export default function AdminSimpananRekeningDetailPage() {
  const { id } = useParams();
  const anggota = useAppSelector((state) => state.anggota.allItems);
  const simpanan = useAppSelector((state) => state.simpanan.allItems);
  const jenisSimpananItems = useAppSelector((state) => state.simpanan.jenisSimpananItems);
  const targetSp = Number(
    jenisSimpananItems.find((j) => String(j.kode || "").toUpperCase() === "POKOK")?.nominal_standar
  ) || 1_000_000;
  const monthlySavingsAmount = Number(
    jenisSimpananItems.find((j) => String(j.kode || "").toUpperCase() === "WAJIB")?.nominal_standar
  ) || COOPERATIVE_RULES.MONTHLY_SAVINGS || 50_000;
  const m = anggota.find((x) => x.id === id);
  if (!m) return <EmptyState title="Rekening Tidak Ditemukan" action={<Link to={ROUTES.admin.simpanan.rekening.root} className="text-[#09A46E] font-semibold text-sm">← Daftar rekening</Link>} />;

  const anggotaSimpanan = simpanan.filter((entry) => entry.memberId === m.id);
  const s = {
    pokok: anggotaSimpanan.filter((entry) => entry.type === "POKOK").reduce((sum, entry) => sum + entry.amount, 0),
    wajib: anggotaSimpanan.filter((entry) => entry.type === "WAJIB").reduce((sum, entry) => sum + entry.amount, 0),
  };
  const totalSimpanan = s.pokok + s.wajib;
  const rows = simpanan.filter((x) => x.memberId === m.id).slice().sort((a, b) => a.transactionDate.localeCompare(b.transactionDate));
  const withBal = rows.reduce<Array<{ r: SimpananTransaksi; bal: number }>>(
    (items, r) => [
      ...items,
      { r, bal: (items.at(-1)?.bal ?? 0) + r.amount },
    ],
    [],
  ).reverse();
  const columns: Column<{ r: SimpananTransaksi; bal: number }>[] = [
    { key: "d", header: "Tanggal", render: ({ r }) => fmtDate(r.transactionDate) },
    { key: "f", header: "Referensi", render: ({ r }) => <span className="font-mono">{r.referenceNumber}</span> },
    { key: "t", header: "Jenis", render: ({ r }) => <Badge variant={r.type === "POKOK" ? "info" : "neutral"} size="sm">{r.type === "POKOK" ? "Pokok" : "Wajib"}</Badge> },
    { key: "a", header: "Setoran", align: "right", render: ({ r }) => <span className="tabular-nums font-semibold text-emerald-700">+{rp(r.amount)}</span> },
    { key: "b", header: "Saldo", align: "right", render: ({ bal }) => <span className="tabular-nums font-bold">{rp(bal)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={m.fullName || m.nama_lengkap || "-"} description={`${m.memberNumber || m.nomor_anggota || "-"} • rekening simpanan`} actions={<Link to={ROUTES.admin.simpanan.rekening.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar Rekening</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Simpanan Pokok" value={rp(s.pokok)} subValue={s.pokok >= targetSp ? "lunas" : "belum lunas"} /><StatCard label="Simpanan Wajib" value={rp(s.wajib)} subValue={`${Math.round(s.wajib / monthlySavingsAmount)} bulan`} /><StatCard label="Total" value={rp(totalSimpanan)} variant="highlight" /><StatCard label="Transaksi" value={rows.length} /></div>
      <Card title="Mutasi Rekening"><DataTable rows={withBal} columns={columns} rowKey={({ r }) => r.id} emptyTitle="Belum Ada Mutasi" /></Card>
    </div>
  );
}
