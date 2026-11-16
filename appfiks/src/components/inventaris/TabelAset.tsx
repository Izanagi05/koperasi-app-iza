import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import DataTable, { type Column } from "@/components/common/DataTable";
import { fmtDate, rp } from "@/utils/format";
import {
  hitungNilaiBuku,
  type DataInventaris,
  type DataPenyusutanInventaris,
} from "@/services/operasional/inventaris";

interface Props {
  daftarInventaris: DataInventaris[];
  daftarPenyusutan: DataPenyusutanInventaris[];
  sedangMemuat: boolean;
  dapatMengubah: boolean;
  saatLihatRincian: (inventaris: DataInventaris) => void;
  saatUbah: (inventaris: DataInventaris) => void;
  saatUbahStatus: (inventaris: DataInventaris) => void;
  saatSegarkan?: () => void | Promise<void>;
}

function labelStatus(status: string) {
  const daftarLabel: Record<string, string> = {
    aktif: "Aktif",
    active: "Aktif",
    rusak: "Rusak",
    dijual: "Dijual",
    dihapuskan: "Dihapuskan",
  };

  return daftarLabel[status] ?? status;
}

function varianStatus(status: string) {
  if (status === "aktif" || status === "active") return "success";
  if (status === "rusak") return "danger";
  if (status === "dijual") return "warning";
  return "neutral";
}

export default function TabelAset({
  daftarInventaris,
  daftarPenyusutan,
  sedangMemuat,
  dapatMengubah,
  saatLihatRincian,
  saatUbah,
  saatUbahStatus,
  saatSegarkan,
}: Props) {
  const [filterStatus, aturFilterStatus] = useState("semua");

  const inventarisTerfilter =
    filterStatus === "semua"
      ? daftarInventaris
      : daftarInventaris.filter((inventaris) => inventaris.status === filterStatus);

  const kolom: Column<DataInventaris>[] = [
    {
      key: "aset",
      header: "Kode & Nama Aset",
      render: (inventaris) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[#09A46E]">
            {inventaris.kode}
          </div>
          <div className="font-semibold text-[#17211C]">
            {inventaris.nama}
          </div>
        </div>
      ),
    },
    {
      key: "perolehan",
      header: "Tanggal Perolehan & Jumlah",
      render: (inventaris) => (
        <div>
          <div>{fmtDate(inventaris.tanggalPerolehan)}</div>
          <div className="text-xs text-[#7A857F]">
            {inventaris.jumlah} Unit
          </div>
        </div>
      ),
    },
    {
      key: "nilai-perolehan",
      header: "Nilai Perolehan",
      align: "right",
      render: (inventaris) => (
        <span className="tabular-nums">
          {rp(inventaris.nilaiPerolehan)}
        </span>
      ),
    },
    {
      key: "umur-manfaat",
      header: "Umur Manfaat",
      align: "center",
      render: (inventaris) => `${inventaris.umurManfaatTahun} Tahun`,
    },
    {
      key: "nilai-buku",
      header: "Nilai Buku",
      align: "right",
      render: (inventaris) => (
        <span className="font-semibold tabular-nums">
          {rp(hitungNilaiBuku(inventaris, daftarPenyusutan))}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (inventaris) => (
        <Badge
          variant={varianStatus(inventaris.status) as "success" | "neutral"}
          size="sm"
        >
          {labelStatus(inventaris.status)}
        </Badge>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (inventaris) => (
        <div className="flex justify-end gap-3 whitespace-nowrap">
          <button
            type="button"
            className="font-semibold text-[#09A46E] hover:underline"
            onClick={() => saatLihatRincian(inventaris)}
          >
            Rincian
          </button>

          {dapatMengubah && (
            <>
              <button
                type="button"
                className="font-semibold text-blue-600 hover:underline"
                onClick={() => saatUbah(inventaris)}
              >
                Ubah
              </button>

              <button
                type="button"
                className="font-semibold text-amber-600 hover:underline"
                onClick={() => saatUbahStatus(inventaris)}
              >
                Status
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-[#17211C]">Daftar Aset</h3>
          <p className="text-xs text-[#7A857F]">
            {inventarisTerfilter.length} aset ditampilkan
          </p>
        </div>

        <select
          value={filterStatus}
          onChange={(peristiwa) => aturFilterStatus(peristiwa.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none"
        >
          <option value="semua">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="rusak">Rusak</option>
          <option value="dijual">Dijual</option>
          <option value="dihapuskan">Dihapuskan</option>
        </select>
      </div>

      {sedangMemuat ? (
        <div className="py-10 text-center text-sm text-gray-500">
          Memuat data inventaris...
        </div>
      ) : (
        <DataTable
          rows={inventarisTerfilter}
          columns={kolom}
          rowKey={(inventaris) => inventaris.id}
          searchText={(inventaris) => `${inventaris.kode} ${inventaris.nama}`}
          onRefresh={saatSegarkan}
          loading={sedangMemuat}
        />
      )}
    </div>
  );
}
