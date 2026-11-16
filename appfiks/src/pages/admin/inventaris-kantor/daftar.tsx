import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useModules } from "@/context/ModulesContext";

import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";

import TabelAset from "@/components/inventaris/TabelAset";
import ModalFormulirAset, {
  type NilaiFormInventaris,
} from "@/components/inventaris/ModalFormulirAset";
import ModalRincianAset from "@/components/inventaris/ModalRincianAset";
import ModalPenyusutan from "@/components/inventaris/ModalPenyusutan";
import { InventoryManagementSkeleton } from "@/components/ui/Skeleton";

import { useNotice } from "@/hooks/useNotice";
import { rp } from "@/utils/format";

import type { AsetTetap } from "@/types/cooperative-modules";
import {
  normalisasiDataInventaris,
  normalisasiDataPenyusutan,
  normalisasiPeriodeAkuntansi,
  hitungRingkasanInventaris,
  buatKodeInventarisBerikutnya,
  type DataInventaris,
} from "@/services/operasional/inventaris";

import {
  ambilDataInventaris,
  ambilDataPenyusutanInventaris,
  tambahInventaris,
  ubahInventaris,
  hitungPenyusutanInventaris,
  postingPenyusutanInventaris,
  batalkanPenyusutanInventaris,
} from "@/store/slices/inventarisSlice";

function ambilPesanKesalahan(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses inventaris.";
}

function statusAsetKeApi(status: string): AsetTetap["status"] {
  const daftarStatus: Record<string, AsetTetap["status"]> = {
    aktif: "ACTIVE",
    dijual: "SOLD",
    rusak: "DAMAGED",
    dihapuskan: "WRITTEN_OFF",
  };

  return daftarStatus[status] ?? "ACTIVE";
}

export default function AdminInventarisKantorDaftarPage() {
  const dispatch = useAppDispatch();
  const { can } = useModules();

  const stateInventaris = useAppSelector((state) => state.aset);
  const dataInventarisMentah = stateInventaris.semuaAset;
  const dataPenyusutanMentah = stateInventaris.daftarPenyusutan;

  // Mendukung nama state periode akuntansi yang digunakan di store.
  const barisPeriode = useAppSelector((state) => {
    const root = state as unknown as {
      akuntansi?: { periods?: unknown[] };
      accounting?: { periods?: unknown[] };
    };

    return root.akuntansi?.periods ?? root.accounting?.periods ?? [];
  });

  const daftarInventaris = useMemo(
    () => dataInventarisMentah.map(normalisasiDataInventaris),
    [dataInventarisMentah],
  );

  const daftarPenyusutan = useMemo(
    () => dataPenyusutanMentah.map(normalisasiDataPenyusutan),
    [dataPenyusutanMentah],
  );

  const daftarPeriode = useMemo(
    () =>
      barisPeriode
        .map(normalisasiPeriodeAkuntansi)
        .filter((periode) => periode.id),
    [barisPeriode],
  );

  const [notice, notify] = useNotice();

  const [formTerbuka, aturFormTerbuka] = useState(false);
  const [inventarisForm, aturInventarisForm] = useState<DataInventaris | null>(null);

  const [idRincianInventaris, aturIdRincianInventaris] = useState<string | null>(null);
  const [penyusutanTerbuka, aturPenyusutanTerbuka] = useState(false);
  const [sedangMemuatAksiRiwayat, aturSedangMemuatAksiRiwayat] = useState(false);

  const tahunBerjalan = new Date().getFullYear();
  const dapatMengubah = can("accounting.manage");

  const ringkasan = hitungRingkasanInventaris(
    daftarInventaris,
    daftarPenyusutan,
    tahunBerjalan,
  );

  // Ambil ulang data dari API saat halaman dibuka; cache diputuskan oleh slice.
  useEffect(() => {
    void dispatch(ambilDataInventaris());
    void dispatch(ambilDataPenyusutanInventaris());
  }, [dispatch]);

  // Mengambil objek terbaru dari Redux berdasarkan ID.
  const inventarisTerpilih =
    idRincianInventaris == null
      ? null
      : daftarInventaris.find((inventaris) => inventaris.id === idRincianInventaris) ?? null;

  const bukaFormInventarisBaru = () => {
    aturInventarisForm(null);
    aturFormTerbuka(true);
  };

  const bukaFormUbahInventaris = (inventaris: DataInventaris) => {
    aturInventarisForm(inventaris);
    aturFormTerbuka(true);
  };

  const tutupFormInventaris = () => {
    aturFormTerbuka(false);
    aturInventarisForm(null);
  };

  const simpanInventaris = async (nilaiForm: NilaiFormInventaris) => {
    try {
      const sumber = inventarisForm?.sumber as
        | (AsetTetap & Record<string, unknown>)
        | undefined;

      // Nama properti muatan tetap mengikuti kontrak API/backend.
      const muatanInventaris: Omit<AsetTetap, "id"> = {
        code: nilaiForm.kode.trim(),
        name: nilaiForm.nama.trim(),
        purchaseDate: nilaiForm.tanggalPerolehan,
        quantity: nilaiForm.jumlah,
        unitPrice: nilaiForm.hargaSatuan,
        acquisitionCost: nilaiForm.jumlah * nilaiForm.hargaSatuan,
        residualValue: Number(sumber?.residualValue ?? 0),
        usefulLifeMonths: nilaiForm.umurManfaatTahun * 12,
        depreciationMethod: "STRAIGHT_LINE",
        assetAccountId: String(sumber?.assetAccountId ?? "1401"),
        accumulatedDepreciationAccountId: String(
          sumber?.accumulatedDepreciationAccountId ?? "1402",
        ),
        depreciationExpenseAccountId: String(
          sumber?.depreciationExpenseAccountId ?? "6108",
        ),
        depreciationStartDate: String(
          sumber?.depreciationStartDate ?? nilaiForm.tanggalPerolehan,
        ),
        status: statusAsetKeApi(nilaiForm.status),
        openingAccumulatedDepreciation: nilaiForm.akumulasiPenyusutanAwal,
        location: String(sumber?.location ?? "") || undefined,
        responsiblePerson: String(sumber?.responsiblePerson ?? "") || undefined,
      };

      if (inventarisForm) {
        await dispatch(
          ubahInventaris({
            id: inventarisForm.id,
            data: muatanInventaris,
          }),
        ).unwrap();

        notify(`Inventaris ${nilaiForm.nama} berhasil diperbarui.`);
      } else {
        await dispatch(tambahInventaris(muatanInventaris)).unwrap();

        notify(`Inventaris ${nilaiForm.nama} berhasil ditambahkan.`);
      }

      await Promise.all([
        dispatch(ambilDataInventaris()).unwrap(),
        dispatch(ambilDataPenyusutanInventaris()).unwrap(),
      ]);

      tutupFormInventaris();
    } catch (error) {
      notify(ambilPesanKesalahan(error));
    }
  };

  const hitungPenyusutanPeriode = async (idPeriodeAkuntansi: string) => {
    try {
      const hasil = await dispatch(
        hitungPenyusutanInventaris({ idPeriodeAkuntansi }),
      ).unwrap();

      await Promise.all([
        dispatch(ambilDataInventaris()).unwrap(),
        dispatch(ambilDataPenyusutanInventaris()).unwrap(),
      ]);

      aturPenyusutanTerbuka(false);
      notify(`${hasil.length} data penyusutan berhasil dihitung.`);
    } catch (error) {
      notify(ambilPesanKesalahan(error));
    }
  };

  const prosesPostingPenyusutan = async (idPenyusutan: string) => {
    try {
      aturSedangMemuatAksiRiwayat(true);

      await dispatch(
        postingPenyusutanInventaris({ idPenyusutan }),
      ).unwrap();

      await Promise.all([
        dispatch(ambilDataInventaris()).unwrap(),
        dispatch(ambilDataPenyusutanInventaris()).unwrap(),
      ]);

      notify("Penyusutan berhasil diposting ke jurnal.");
    } catch (error) {
      notify(ambilPesanKesalahan(error));
    } finally {
      aturSedangMemuatAksiRiwayat(false);
    }
  };

  const prosesPembatalanPenyusutan = async (idPenyusutan: string) => {
    try {
      aturSedangMemuatAksiRiwayat(true);

      await dispatch(batalkanPenyusutanInventaris(idPenyusutan)).unwrap();

      await Promise.all([
        dispatch(ambilDataInventaris()).unwrap(),
        dispatch(ambilDataPenyusutanInventaris()).unwrap(),
      ]);

      notify("Draf penyusutan berhasil dibatalkan.");
    } catch (error) {
      notify(ambilPesanKesalahan(error));
    } finally {
      aturSedangMemuatAksiRiwayat(false);
    }
  };

  if (stateInventaris.memuatSemuaAset && dataInventarisMentah.length === 0) {
    return <InventoryManagementSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventaris Kantor"
        description="Kelola aset tetap kantor dan pantau nilai buku serta penyusutannya."
        actions={
          <div className="flex flex-wrap gap-2">
            {dapatMengubah && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => aturPenyusutanTerbuka(true)}
                  className="flex items-center gap-1.5"
                >
                  ⚡ Proses Penyusutan
                </Button>

                <Button
                  size="sm"
                  onClick={bukaFormInventarisBaru}
                  className="flex items-center gap-1.5"
                >
                  <IconPlus size={16} />
                  Tambah Aset
                </Button>
              </>
            )}
          </div>
        }
      />

      {notice}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Jumlah Nilai Perolehan"
          value={rp(ringkasan.nilaiPerolehan)}
        />

        <StatCard
          label="Jumlah Nilai Buku Saat Ini"
          value={rp(ringkasan.nilaiBuku)}
          variant="highlight"
        />

        <StatCard
          label={`Beban Susut Tahun ${tahunBerjalan}`}
          value={rp(ringkasan.bebanPenyusutanTahunBerjalan)}
        />

        <StatCard
          label="Jumlah Unit Aset Aktif"
          value={`${ringkasan.jumlahUnitAktif} Unit`}
        />
      </div>

      <Card>
        <TabelAset
          daftarInventaris={daftarInventaris}
          daftarPenyusutan={daftarPenyusutan}
          sedangMemuat={stateInventaris.memuatSemuaAset}
          dapatMengubah={dapatMengubah}
          saatLihatRincian={(inventaris) => aturIdRincianInventaris(inventaris.id)}
          saatUbah={bukaFormUbahInventaris}
          saatUbahStatus={bukaFormUbahInventaris}
          saatSegarkan={async () => {
            await Promise.all([
              dispatch(ambilDataInventaris()),
              dispatch(ambilDataPenyusutanInventaris()),
            ]);
          }}
        />
      </Card>

      <ModalFormulirAset
        terbuka={formTerbuka}
        inventaris={inventarisForm}
        kodeBerikutnya={buatKodeInventarisBerikutnya(daftarInventaris)}
        sedangMenyimpan={stateInventaris.memuatTambahAset || stateInventaris.memuatUbahAset}
        saatTutup={tutupFormInventaris}
        saatSimpan={simpanInventaris}
      />

      <ModalRincianAset
        inventaris={inventarisTerpilih}
        daftarPenyusutan={daftarPenyusutan}
        dapatMengelola={dapatMengubah}
        sedangMemproses={sedangMemuatAksiRiwayat}
        saatTutup={() => aturIdRincianInventaris(null)}
        saatPosting={prosesPostingPenyusutan}
        saatBatalkan={prosesPembatalanPenyusutan}
      />

      <ModalPenyusutan
        terbuka={penyusutanTerbuka}
        daftarInventaris={daftarInventaris}
        daftarPenyusutan={daftarPenyusutan}
        daftarPeriode={daftarPeriode}
        sedangMenyimpan={stateInventaris.memuatPerhitunganPenyusutan}
        saatTutup={() => aturPenyusutanTerbuka(false)}
        saatHitung={hitungPenyusutanPeriode}
      />
    </div>
  );
}
