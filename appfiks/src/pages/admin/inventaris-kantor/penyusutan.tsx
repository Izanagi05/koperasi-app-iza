import { useEffect, useMemo, useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { SelectInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { rp } from "@/utils/format";
import { useAppDispatch } from "@/store/hooks";
import {
  normalisasiDataInventaris,
  normalisasiDataPenyusutan,
  normalisasiPeriodeAkuntansi,
  type DataInventaris,
  type DataPenyusutanInventaris,
} from "@/services/operasional/inventaris";
import {
  hitungPenyusutanInventaris,
  batalkanPenyusutanInventaris,
  postingPenyusutanInventaris,
} from "@/store/slices/inventarisSlice";

export default function AdminInventarisKantorPenyusutanPage() {
  const { aset, akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const dapatMengubah = can("accounting.manage");
  const [notice, notify] = useNotice();
  const daftarInventaris = useMemo(
    () => (Array.isArray(aset.semuaAset) ? aset.semuaAset : []).map(normalisasiDataInventaris),
    [aset.semuaAset],
  );
  const daftarPenyusutan = useMemo(
    () => (Array.isArray(aset.daftarPenyusutan) ? aset.daftarPenyusutan : []).map(normalisasiDataPenyusutan),
    [aset.daftarPenyusutan],
  );
  const daftarPeriode = useMemo(
    () => (Array.isArray(akuntansi.periods) ? akuntansi.periods : []).map(normalisasiPeriodeAkuntansi),
    [akuntansi.periods],
  );
  const [idPeriodeAkuntansi, aturIdPeriodeAkuntansi] = useState(
    daftarPeriode.find((periode) => periode.status === "open")?.id ??
      daftarPeriode[0]?.id ??
      "",
  );
  const [dialog, aturDialog] = useState<{
    jenis: "posting" | "pembatalan";
    penyusutan: DataPenyusutanInventaris;
  } | null>(null);

  useEffect(() => {
    if (idPeriodeAkuntansi || daftarPeriode.length === 0) return;

    const periodeAwal =
      daftarPeriode.find((periode) => periode.status === "open") ??
      daftarPeriode[0];

    if (periodeAwal) aturIdPeriodeAkuntansi(periodeAwal.id);
  }, [idPeriodeAkuntansi, daftarPeriode]);

  const barisPenyusutan = daftarPenyusutan.filter(
    (penyusutan) =>
      penyusutan.idPeriodeAkuntansi === idPeriodeAkuntansi &&
      penyusutan.status !== "cancelled",
  );
  const cariAset = (idAset: string): DataInventaris | undefined =>
    daftarInventaris.find((inventaris) => inventaris.id === idAset);
  const totalPenyusutan = barisPenyusutan.reduce(
    (jumlah, penyusutan) => jumlah + penyusutan.bebanPenyusutan,
    0,
  );

  const kolom: Column<DataPenyusutanInventaris>[] = [
    {
      key: "a",
      header: "Aset",
      render: (penyusutan) => (
        <span>
          <span className="font-mono text-[#09A46E] font-semibold">
            {cariAset(penyusutan.idAset)?.kode}
          </span>{" "}
          {cariAset(penyusutan.idAset)?.nama}
        </span>
      ),
    },
    {
      key: "c",
      header: "Harga Perolehan",
      align: "right",
      render: (penyusutan) => rp(penyusutan.nilaiPerolehanSnapshot),
    },
    {
      key: "o",
      header: "Akumulasi Awal",
      align: "right",
      render: (penyusutan) => rp(penyusutan.akumulasiPenyusutanAwal),
    },
    {
      key: "p",
      header: "Penyusutan",
      align: "right",
      render: (penyusutan) => (
        <span className="tabular-nums font-bold">
          {rp(penyusutan.bebanPenyusutan)}
        </span>
      ),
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
    ...(dapatMengubah
      ? [
          {
            key: "x",
            header: "",
            align: "right" as const,
            render: (penyusutan: DataPenyusutanInventaris) =>
              penyusutan.status === "draft" ? (
                <div className="flex justify-end gap-3 font-semibold">
                  <button
                    type="button"
                    className="text-[#09A46E] hover:underline cursor-pointer"
                    onClick={() =>
                      aturDialog({ jenis: "posting", penyusutan })
                    }
                  >
                    Posting
                  </button>
                  <button
                    type="button"
                    className="text-rose-700 hover:underline cursor-pointer"
                    onClick={() =>
                      aturDialog({ jenis: "pembatalan", penyusutan })
                    }
                  >
                    Batal
                  </button>
                </div>
              ) : null,
          },
        ]
      : []),
  ];

  const jalankanPerhitungan = async () => {
    try {
      const hasil = await dispatch(
        hitungPenyusutanInventaris({ idPeriodeAkuntansi }),
      ).unwrap();
      notify(`${hasil.length} aset dihitung (draf).`);
    } catch (error) {
      notify(
        typeof error === "string"
          ? error
          : "Gagal menghitung penyusutan.",
        "error",
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penyusutan Inventaris"
        description="Hitung penyusutan garis lurus per periode, periksa, lalu posting ke jurnal (beban penyusutan ↔ akumulasi penyusutan). Penyusutan tidak mengeluarkan kas."
        actions={
          <>
            <SelectInput
              value={idPeriodeAkuntansi}
              onChange={(peristiwa) => aturIdPeriodeAkuntansi(peristiwa.target.value)}
              className="!w-auto"
            >
              {daftarPeriode.map((periode) => (
                <option key={periode.id} value={periode.id}>
                  {periode.nama}
                </option>
              ))}
            </SelectInput>
            {dapatMengubah && (
              <Button size="sm" onClick={jalankanPerhitungan}>
                Hitung Penyusutan
              </Button>
            )}
          </>
        }
      />
      {notice}
      <Card
        title="Daftar Penyusutan"
        actions={<span className="text-xs font-bold">Jumlah: {rp(totalPenyusutan)}</span>}
      >
        <DataTable
          rows={barisPenyusutan}
          columns={kolom}
          rowKey={(penyusutan) => penyusutan.id}
          emptyTitle="Belum Ada Perhitungan"
          emptyDescription="Klik Hitung Penyusutan untuk periode ini."
        />
      </Card>
      <ConfirmModal
        isOpen={!!dialog}
        onClose={() => aturDialog(null)}
        danger={dialog?.jenis === "pembatalan"}
        title={dialog?.jenis === "posting" ? "Posting Penyusutan" : "Batalkan Draf"}
        message={
          dialog
            ? `${cariAset(dialog.penyusutan.idAset)?.nama} — ${rp(dialog.penyusutan.bebanPenyusutan)}`
            : ""
        }
        onConfirm={async () => {
          if (!dialog) return;
          try {
            if (dialog.jenis === "posting") {
              await dispatch(
                postingPenyusutanInventaris({
                  idPenyusutan: dialog.penyusutan.id,
                }),
              ).unwrap();
            } else {
              await dispatch(
                batalkanPenyusutanInventaris(dialog.penyusutan.id),
              ).unwrap();
            }
            notify("Berhasil.");
          } catch (error) {
            return typeof error === "string"
              ? error
              : "Gagal memproses penyusutan.";
          }
        }}
      />
    </div>
  );
}
