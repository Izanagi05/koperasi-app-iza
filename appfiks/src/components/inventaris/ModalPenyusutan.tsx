import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  hitungEstimasiPenyusutanPeriode,
  type PeriodeAkuntansiInventaris,
  type DataInventaris,
  type DataPenyusutanInventaris,
} from "@/services/operasional/inventaris";
import { rp } from "@/utils/format";

interface Props {
  terbuka: boolean;
  daftarInventaris: DataInventaris[];
  daftarPenyusutan: DataPenyusutanInventaris[];
  daftarPeriode: PeriodeAkuntansiInventaris[];
  sedangMenyimpan: boolean;
  saatTutup: () => void;
  saatHitung: (idPeriodeAkuntansi: string) => Promise<void>;
}

export default function ModalPenyusutan({
  terbuka,
  daftarInventaris,
  daftarPenyusutan,
  daftarPeriode,
  sedangMenyimpan,
  saatTutup,
  saatHitung,
}: Props) {
  const periodeTerbuka = useMemo(
    () => daftarPeriode.filter((periode) => periode.status === "open"),
    [daftarPeriode],
  );

  const [idPeriodeTerpilih, aturIdPeriodeTerpilih] = useState("");

  useEffect(() => {
    if (!terbuka) return;

    const tahunBerjalan = new Date().getFullYear();
    const periodeTahunBerjalan = periodeTerbuka.find(
      (periode) =>
        periode.tanggalMulai.slice(0, 4) === String(tahunBerjalan) ||
        periode.tanggalSelesai.slice(0, 4) === String(tahunBerjalan),
    );

    aturIdPeriodeTerpilih(
      periodeTahunBerjalan?.id ?? periodeTerbuka[0]?.id ?? "",
    );
  }, [terbuka, periodeTerbuka]);

  if (!terbuka) return null;

  const periodeTerpilih = periodeTerbuka.find(
    (periode) => periode.id === idPeriodeTerpilih,
  );

  const inventarisAktif = daftarInventaris.filter(
    (inventaris) =>
      inventaris.status === "aktif" || inventaris.status === "active",
  );

  const pratinjau = periodeTerpilih
    ? inventarisAktif.map((inventaris) => ({
        inventaris,
        bebanPenyusutan: hitungEstimasiPenyusutanPeriode(
          inventaris,
          daftarPenyusutan,
          periodeTerpilih,
        ),
      }))
    : [];

  const totalEstimasiPenyusutan = pratinjau.reduce(
    (jumlah, item) => jumlah + item.bebanPenyusutan,
    0,
  );

  const jalankanPerhitungan = async () => {
    if (!idPeriodeTerpilih || sedangMenyimpan) return;
    await saatHitung(idPeriodeTerpilih);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#17211C]">
              Proses Penyusutan Aset
            </h2>
            <p className="text-xs text-gray-500">
              Pratinjau beban penyusutan sebelum dihitung oleh sistem.
            </p>
          </div>

          <button
            type="button"
            onClick={saatTutup}
            className="text-xl text-gray-400 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        <div className="space-y-5 p-6">
          <label className="block max-w-md space-y-1 text-sm">
            <span className="font-medium">Periode Akuntansi</span>
            <select
              value={idPeriodeTerpilih}
              onChange={(peristiwa) => aturIdPeriodeTerpilih(peristiwa.target.value)}
              className="w-full rounded-lg border bg-white px-3 py-2 outline-none focus:border-[#09A46E]"
            >
              <option value="">Pilih periode buku</option>
              {periodeTerbuka.map((periode) => (
                <option key={periode.id} value={periode.id}>
                  {periode.nama} ({periode.tanggalMulai.slice(0, 4)})
                </option>
              ))}
            </select>
          </label>

          {!periodeTerpilih && (
            <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              Tidak ada periode akuntansi berstatus terbuka. Periode harus
              tersedia terlebih dahulu agar penyusutan dapat dihitung.
            </div>
          )}

          {periodeTerpilih && (
            <>
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[550px] text-sm">
                  <thead className="bg-gray-50 text-left text-xs text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Aset</th>
                      <th className="px-4 py-3 text-right">
                        Nilai Perolehan
                      </th>
                      <th className="px-4 py-3 text-right">
                        Estimasi Beban Susut
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {pratinjau.map(({ inventaris, bebanPenyusutan }) => (
                      <tr key={inventaris.id}>
                        <td className="px-4 py-3">
                          <div className="font-semibold">{inventaris.nama}</div>
                          <div className="font-mono text-xs text-gray-500">
                            {inventaris.kode}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {rp(inventaris.nilaiPerolehan)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {rp(bebanPenyusutan)}
                        </td>
                      </tr>
                    ))}

                    {pratinjau.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-4 py-8 text-center text-gray-500"
                        >
                          Tidak ada aset aktif.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rounded-lg bg-[#F0F7F2] p-4">
                <p className="text-sm text-gray-600">
                  Jumlah Estimasi Beban Penyusutan
                </p>
                <p className="mt-1 text-xl font-bold text-[#09A46E]">
                  {rp(totalEstimasiPenyusutan)}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {periodeTerpilih.nama}
                </p>
              </div>

              <p className="text-xs text-gray-500">
                Angka pratinjau merupakan estimasi. Nilai penyusutan final
                dihitung kembali oleh sistem saat proses dijalankan.
              </p>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={saatTutup}
            disabled={sedangMenyimpan}
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={jalankanPerhitungan}
            disabled={!idPeriodeTerpilih || sedangMenyimpan || inventarisAktif.length === 0}
            loading={sedangMenyimpan}
            loadingText="Memproses..."
          >
            Hitung & Simpan Draf
          </Button>
        </div>
      </div>
    </div>
  );
}
