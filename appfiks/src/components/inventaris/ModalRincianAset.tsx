import { Badge } from "@/components/ui/Badge";
import {
  hitungEstimasiPenyusutanTahunan,
  ambilRiwayatPenyusutan,
  type DataInventaris,
  type DataPenyusutanInventaris,
} from "@/services/operasional/inventaris";
import { fmtDate, rp } from "@/utils/format";

interface Props {
  inventaris: DataInventaris | null;
  daftarPenyusutan: DataPenyusutanInventaris[];
  dapatMengelola: boolean;
  sedangMemproses: boolean;
  saatTutup: () => void;
  saatPosting: (id: string) => void;
  saatBatalkan: (id: string) => void;
}

function labelStatusPenyusutan(status: string) {
  const daftarLabel: Record<string, string> = {
    draft: "Draf",
    posted: "Diposting",
    cancelled: "Dibatalkan",
    dibatalkan: "Dibatalkan",
  };

  return daftarLabel[status] ?? status ?? "-";
}

export default function ModalRincianAset({
  inventaris,
  daftarPenyusutan,
  dapatMengelola,
  sedangMemproses,
  saatTutup,
  saatPosting,
  saatBatalkan,
}: Props) {
  if (!inventaris) return null;

  const riwayat = ambilRiwayatPenyusutan(inventaris, daftarPenyusutan);
  const tahunBerjalan = new Date().getFullYear();
  const estimasiTahunan = hitungEstimasiPenyusutanTahunan(
    inventaris,
    daftarPenyusutan,
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b px-6 py-4">
          <div>
            <div className="font-mono text-xs font-semibold text-[#09A46E]">
              {inventaris.kode}
            </div>
            <h2 className="text-lg font-bold text-[#17211C]">
              {inventaris.nama}
            </h2>
            <p className="text-xs text-gray-500">
              Rincian aset dan riwayat penyusutan.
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

        <div className="space-y-6 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-4">
              <p className="text-xs text-gray-500">Nilai Perolehan</p>
              <p className="mt-1 font-bold">{rp(inventaris.nilaiPerolehan)}</p>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-xs text-gray-500">Umur Manfaat</p>
              <p className="mt-1 font-bold">
                {inventaris.umurManfaatTahun} Tahun
              </p>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-xs text-gray-500">
                Estimasi Susut per Tahun
              </p>
              <p className="mt-1 font-bold">
                {rp(estimasiTahunan)}
              </p>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-xs text-gray-500">Status</p>
              <div className="mt-2">
                <Badge
                  variant={
                    inventaris.status === "aktif" || inventaris.status === "active"
                      ? "success"
                      : "neutral"
                  }
                  size="sm"
                >
                  {inventaris.status}
                </Badge>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold text-[#17211C]">
              Informasi Aset
            </h3>

            <div className="grid grid-cols-1 gap-4 rounded-lg bg-gray-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">Tanggal Perolehan</p>
                <p className="mt-1 font-medium">
                  {fmtDate(inventaris.tanggalPerolehan)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Jumlah Unit</p>
                <p className="mt-1 font-medium">{inventaris.jumlah} Unit</p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Harga Satuan</p>
                <p className="mt-1 font-medium">{rp(inventaris.hargaSatuan)}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500">
                  Akumulasi Penyusutan Awal
                </p>
                <p className="mt-1 font-medium">
                  {rp(inventaris.akumulasiPenyusutanAwal)}
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[#17211C]">
                  Riwayat Penyusutan
                </h3>
                <p className="text-xs text-gray-500">
                  Riwayat berdasarkan tahun buku.
                </p>
              </div>
              <span className="text-xs text-gray-500">
                {riwayat.length} data
              </span>
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[650px] text-sm">
                <thead className="bg-gray-50 text-left text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Tahun Buku</th>
                    <th className="px-4 py-3 text-right">
                      Beban Penyusutan
                    </th>
                    <th className="px-4 py-3 text-right">
                      Akumulasi Akhir
                    </th>
                    <th className="px-4 py-3 text-right">
                      Nilai Buku Akhir
                    </th>
                    <th className="px-4 py-3">Status</th>
                    {dapatMengelola && <th className="px-4 py-3">Aksi</th>}
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {riwayat.map((penyusutan) => {
                    const tahunIni = penyusutan.tahun === tahunBerjalan;
                    const berstatusDraf = penyusutan.status === "draft";

                    return (
                      <tr
                        key={penyusutan.id || `${penyusutan.tahun}-${penyusutan.bebanPenyusutan}`}
                        className={tahunIni ? "bg-green-50" : "bg-white"}
                      >
                        <td className="px-4 py-3 font-semibold">
                          {penyusutan.tahun}
                          {tahunIni && (
                            <span className="ml-2 text-xs text-green-700">
                              Tahun ini
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {rp(penyusutan.bebanPenyusutan)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {rp(penyusutan.akumulasiPenyusutanAkhir)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {penyusutan.nilaiBukuAkhir === null
                            ? "-"
                            : rp(penyusutan.nilaiBukuAkhir)}
                        </td>
                        <td className="px-4 py-3">
                          {penyusutan.status
                            ? labelStatusPenyusutan(penyusutan.status)
                            : "-"}
                        </td>

                        {dapatMengelola && (
                          <td className="px-4 py-3">
                            {berstatusDraf && penyusutan.id && (
                              <div className="flex gap-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={sedangMemproses}
                                  onClick={() => saatPosting(penyusutan.id)}
                                  className="font-semibold text-[#09A46E] hover:underline disabled:opacity-50"
                                >
                                  Posting
                                </button>
                                <button
                                  type="button"
                                  disabled={sedangMemproses}
                                  onClick={() => saatBatalkan(penyusutan.id)}
                                  className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                                >
                                  Batalkan
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}

                  {riwayat.length === 0 && (
                    <tr>
                      <td
                        colSpan={dapatMengelola ? 6 : 5}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        Belum ada riwayat penyusutan untuk aset ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t px-6 py-4">
          <button
            type="button"
            onClick={saatTutup}
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
