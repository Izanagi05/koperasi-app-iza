import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import {
  buatDaftarInventaris,
  normalisasiDataInventaris,
  normalisasiDataPenyusutan,
  normalisasiPeriodeAkuntansi,
  ambilRiwayatPenyusutan,
  type DataPenyusutanInventaris,
} from "@/services/operasional/inventaris";
import { fmtDate, rp } from "@/utils/format";

function labelStatusInventaris(status: string) {
  const daftarLabel: Record<string, string> = {
    aktif: "Aktif",
    dijual: "Dijual",
    rusak: "Rusak",
    dihapuskan: "Dihapuskan",
  };

  return daftarLabel[status] ?? status;
}

export default function AdminInventarisKantorRincianPage() {
  const { id } = useParams();
  const { aset, akuntansi } = useModules();

  const daftarInventaris = (Array.isArray(aset.semuaAset) ? aset.semuaAset : []).map(normalisasiDataInventaris);
  const daftarPenyusutan = (Array.isArray(aset.daftarPenyusutan) ? aset.daftarPenyusutan : []).map(normalisasiDataPenyusutan);
  const daftarPeriode = (Array.isArray(akuntansi.periods) ? akuntansi.periods : []).map(normalisasiPeriodeAkuntansi);
  const inventaris = daftarInventaris.find((baris) => baris.id === id);

  if (!inventaris) {
    return (
      <EmptyState
        title="Inventaris Tidak Ditemukan"
        action={
          <Link
            to={ROUTES.admin.inventarisKantor.root}
            className="text-[#09A46E] font-semibold text-sm"
          >
            ← Daftar inventaris
          </Link>
        }
      />
    );
  }

  const riwayatPenyusutan = ambilRiwayatPenyusutan(
    inventaris,
    daftarPenyusutan,
  ).sort((a, b) =>
    b.tanggalPerhitungan.localeCompare(a.tanggalPerhitungan),
  );
  const barisRegister = buatDaftarInventaris(
    [inventaris],
    daftarPenyusutan,
    new Date().getFullYear(),
  )[0];
  const namaPeriode = (idPeriode: string) =>
    daftarPeriode.find((periode) => periode.id === idPeriode)?.nama ??
    idPeriode;

  const kolom: Column<DataPenyusutanInventaris>[] = [
    {
      key: "p",
      header: "Periode",
      render: (penyusutan) =>
        namaPeriode(penyusutan.idPeriodeAkuntansi),
    },
    {
      key: "o",
      header: "Akumulasi Awal",
      align: "right",
      render: (penyusutan) => rp(penyusutan.akumulasiPenyusutanAwal),
    },
    {
      key: "d",
      header: "Penyusutan",
      align: "right",
      render: (penyusutan) => (
        <span className="tabular-nums font-bold">
          {rp(penyusutan.bebanPenyusutan)}
        </span>
      ),
    },
    {
      key: "c",
      header: "Akumulasi Akhir",
      align: "right",
      render: (penyusutan) =>
        rp(penyusutan.akumulasiPenyusutanAkhir),
    },
    {
      key: "b",
      header: "Nilai Buku",
      align: "right",
      render: (penyusutan) =>
        penyusutan.nilaiBukuAkhir === null
          ? "-"
          : rp(penyusutan.nilaiBukuAkhir),
    },
    {
      key: "s",
      header: "Status",
      render: (penyusutan) => <StatusBadge status={penyusutan.status.toUpperCase()} />,
    },
  ];

  const informasi: Array<[string, string]> = [
    ["Kode", inventaris.kode],
    ["Tanggal Perolehan", fmtDate(inventaris.tanggalPerolehan)],
    ["Jumlah", `${inventaris.jumlah} unit`],
    ["Harga Satuan", rp(inventaris.hargaSatuan)],
    ["Umur Manfaat", `${inventaris.umurManfaatTahun} tahun`],
    ["Nilai Residu", rp(inventaris.nilaiResidu)],
    ["Lokasi", inventaris.lokasi || "-"],
    ["Penanggung Jawab", inventaris.penanggungJawab || "-"],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={inventaris.nama}
        description={`${inventaris.kode} • ${labelStatusInventaris(inventaris.status)}`}
        actions={
          <Link
            to={ROUTES.admin.inventarisKantor.root}
            className="text-xs font-semibold text-[#526158] hover:text-[#17211C]"
          >
            ← Daftar Inventaris
          </Link>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Harga Perolehan" value={rp(inventaris.nilaiPerolehan)} />
        <StatCard
          label="Akumulasi Tahun Lalu"
          value={rp(barisRegister.akumulasiPenyusutanTahunLalu)}
        />
        <StatCard
          label="Penyusutan Tahun Ini"
          value={rp(barisRegister.penyusutanTahunBerjalan)}
        />
        <StatCard
          label="Nilai Buku"
          value={rp(barisRegister.nilaiBuku)}
          variant="highlight"
        />
      </div>
      <Card title="Data Aset">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {informasi.map(([label, nilai]) => (
            <div key={label}>
              <div className="text-[11px] text-[#7A857F] uppercase font-semibold">
                {label}
              </div>
              <div className="font-semibold text-[#17211C]">{nilai}</div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Riwayat Penyusutan">
        <DataTable
          rows={riwayatPenyusutan}
          columns={kolom}
          rowKey={(penyusutan) => penyusutan.id}
          emptyTitle="Belum Ada Penyusutan"
        />
      </Card>
    </div>
  );
}
