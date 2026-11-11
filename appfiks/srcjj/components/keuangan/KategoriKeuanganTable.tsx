import { useState } from "react";
import { BaseTable, type BaseTableColumn, type BaseTableFilter } from "@/components/ui/BaseTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { IconPlus } from "@/components/ui/Icons";
import type { KeuanganCategory } from "@/types/cooperative-extra";

interface Props {
  categories: KeuanganCategory[];
  canEdit?: boolean;
  onAddCategory?: () => void;
  onEditCategory?: (category: KeuanganCategory) => void;
}

export const KategoriKeuanganTable = ({
  categories,
  canEdit = false,
  onAddCategory,
  onEditCategory,
}: Props) => {
  const [activeGroup, setActiveGroup] = useState<string>("ALL");

  const columns: BaseTableColumn<KeuanganCategory>[] = [
    {
      key: "code",
      header: "Kode",
      render: (c: KeuanganCategory) => (
        <span className="font-mono font-bold text-[#09A46E] text-xs">{c.code}</span>
      ),
    },
    {
      key: "name",
      header: "Nama Kategori",
      render: (c: KeuanganCategory) => (
        <div>
          <div className="font-semibold text-xs text-[#17211C]">{c.name}</div>
          {c.description && (
            <div className="text-[11px] text-[#7A857F] mt-0.5">{c.description}</div>
          )}
        </div>
      ),
    },
    {
      key: "direction",
      header: "Arah Arus Kas",
      render: (c: KeuanganCategory) => {
        const isIncome = c.direction === "INCOME";
        const isExpense = c.direction === "EXPENSE";
        return (
          <Badge
            variant={isIncome ? "success" : isExpense ? "danger" : "neutral"}
            size="sm"
          >
            {isIncome ? "Pemasukan (Masuk)" : isExpense ? "Pengeluaran (Keluar)" : "Mutasi Kas/Bank"}
          </Badge>
        );
      },
    },
    {
      key: "reportGroup",
      header: "Kelompok Laporan",
      render: (c: KeuanganCategory) => (
        <span className="font-semibold text-xs text-[#2A3B31]">
          {c.reportGroup}
        </span>
      ),
    },
    {
      key: "requiresVerification",
      header: "Verifikasi",
      align: "center",
      render: (c: KeuanganCategory) => (
        <Badge variant={c.requiresVerification ? "warning" : "neutral"} size="sm">
          {c.requiresVerification ? "Wajib Validasi" : "Otomatis"}
        </Badge>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      align: "center",
      render: (c: KeuanganCategory) => (
        <Badge variant={c.isActive ? "success" : "neutral"} size="sm">
          {c.isActive ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      key: "id",
      header: "Aksi",
      align: "right",
      render: (c: KeuanganCategory) =>
        canEdit && onEditCategory ? (
          <button
            type="button"
            onClick={() => onEditCategory(c)}
            className="text-[#09A46E] hover:underline cursor-pointer font-semibold text-xs"
          >
            Ubah
          </button>
        ) : null,
    },
  ];

  const pills: BaseTableFilter[] = [
    { value: "ALL", label: "Semua Kategori", count: categories.length },
    {
      value: "NERACA",
      label: "Neraca (Harta / Kewajiban)",
      count: categories.filter((c) => c.reportGroup.toUpperCase() === "NERACA").length,
    },
    {
      value: "PENDAPATAN",
      label: "Pendapatan (PHU)",
      count: categories.filter((c) => c.reportGroup.toUpperCase().includes("PENDAPATAN")).length,
    },
    {
      value: "BEBAN",
      label: "Beban Operasional",
      count: categories.filter((c) => c.reportGroup.toUpperCase().includes("BEBAN")).length,
    },
  ];

  const filteredCategories = categories.filter((c) => {
    if (activeGroup === "ALL") return true;
    if (activeGroup === "NERACA") return c.reportGroup.toUpperCase() === "NERACA";
    if (activeGroup === "PENDAPATAN") return c.reportGroup.toUpperCase().includes("PENDAPATAN");
    if (activeGroup === "BEBAN") return c.reportGroup.toUpperCase().includes("BEBAN");
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[#17211C]">Kategori Transaksi Keuangan</h2>
          <p className="text-xs text-[#526158]">
            Klasifikasi akuntansi yang memetakan arus dana ke dalam pos neraca atau laba rugi (PHU).
          </p>
        </div>
        {canEdit && onAddCategory && (
          <Button size="sm" onClick={onAddCategory} className="flex items-center gap-1.5 text-xs">
            <IconPlus size={14} />
            Tambah Kategori
          </Button>
        )}
      </div>

      <BaseTable
        data={filteredCategories}
        columns={columns}
        rowKey="id"
        filters={pills}
        activeFilter={activeGroup}
        onFilterChange={setActiveGroup}
        searchPlaceholder="Cari kode atau nama kategori..."
        searchKeys={["code", "name", "reportGroup"]}
        emptyMessage="Tidak ada kategori keuangan yang cocok dengan filter."
      />
    </div>
  );
};
export default KategoriKeuanganTable;
