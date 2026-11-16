import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { type DataInventaris } from "@/services/operasional/inventaris";
import { rp } from "@/utils/format";

export interface NilaiFormInventaris {
  kode: string;
  nama: string;
  tanggalPerolehan: string;
  jumlah: number;
  hargaSatuan: number;
  umurManfaatTahun: number;
  akumulasiPenyusutanAwal: number;
  status: string;
}

interface Props {
  terbuka: boolean;
  inventaris: DataInventaris | null;
  kodeBerikutnya: string;
  sedangMenyimpan: boolean;
  saatTutup: () => void;
  saatSimpan: (nilai: NilaiFormInventaris) => Promise<void>;
}

const nilaiAwalForm = (kode: string): NilaiFormInventaris => ({
  kode,
  nama: "",
  tanggalPerolehan: new Date().toISOString().slice(0, 10),
  jumlah: 1,
  hargaSatuan: 0,
  umurManfaatTahun: 4,
  akumulasiPenyusutanAwal: 0,
  status: "aktif",
});

export default function ModalFormulirAset({
  terbuka,
  inventaris,
  kodeBerikutnya,
  sedangMenyimpan,
  saatTutup,
  saatSimpan,
}: Props) {
  const [form, aturForm] = useState<NilaiFormInventaris>(nilaiAwalForm(kodeBerikutnya));

  useEffect(() => {
    if (!terbuka) return;

    if (inventaris) {
      aturForm({
        kode: inventaris.kode,
        nama: inventaris.nama,
        tanggalPerolehan: inventaris.tanggalPerolehan.slice(0, 10),
        jumlah: inventaris.jumlah,
        hargaSatuan: inventaris.hargaSatuan,
        umurManfaatTahun: inventaris.umurManfaatTahun,
        akumulasiPenyusutanAwal: inventaris.akumulasiPenyusutanAwal,
        status: inventaris.status,
      });
    } else {
      aturForm(nilaiAwalForm(kodeBerikutnya));
    }
  }, [terbuka, inventaris, kodeBerikutnya]);

  if (!terbuka) return null;

  const nilaiPerolehan = form.jumlah * form.hargaSatuan;

  const aturKolom = <K extends keyof NilaiFormInventaris>(
    kolom: K,
    nilai: NilaiFormInventaris[K],
  ) => {
    aturForm((saatIni) => ({ ...saatIni, [kolom]: nilai }));
  };

  const kirimForm = async (peristiwa: FormEvent<HTMLFormElement>) => {
    peristiwa.preventDefault();
    await saatSimpan(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#17211C]">
              {inventaris ? "Ubah Aset" : "Tambah Aset Baru"}
            </h2>
            <p className="text-xs text-gray-500">
              Lengkapi informasi inventaris kantor.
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

        <form onSubmit={kirimForm} className="space-y-5 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-medium">Kode Aset</span>
              <input
                required
                value={form.kode}
                onChange={(peristiwa) => aturKolom("kode", peristiwa.target.value)}
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#09A46E]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Nama Aset</span>
              <input
                required
                value={form.nama}
                onChange={(peristiwa) => aturKolom("nama", peristiwa.target.value)}
                placeholder="Contoh: Motor Operasional"
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#09A46E]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Tanggal Perolehan</span>
              <input
                required
                type="date"
                value={form.tanggalPerolehan}
                onChange={(peristiwa) =>
                  aturKolom("tanggalPerolehan", peristiwa.target.value)
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#09A46E]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Status</span>
              <select
                value={form.status}
                onChange={(peristiwa) => aturKolom("status", peristiwa.target.value)}
                className="w-full rounded-lg border bg-white px-3 py-2 outline-none focus:border-[#09A46E]"
              >
                <option value="aktif">Aktif</option>
                <option value="rusak">Rusak</option>
                <option value="dijual">Dijual</option>
                <option value="dihapuskan">Dihapuskan</option>
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Jumlah Unit</span>
              <input
                required
                min="1"
                type="number"
                value={form.jumlah}
                onChange={(peristiwa) =>
                  aturKolom("jumlah", Number(peristiwa.target.value))
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#09A46E]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Harga Satuan</span>
              <input
                required
                min="1"
                type="number"
                value={form.hargaSatuan}
                onChange={(peristiwa) =>
                  aturKolom("hargaSatuan", Number(peristiwa.target.value))
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#09A46E]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Umur Manfaat (Tahun)</span>
              <input
                required
                min="1"
                type="number"
                value={form.umurManfaatTahun}
                onChange={(peristiwa) =>
                  aturKolom("umurManfaatTahun", Number(peristiwa.target.value))
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#09A46E]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">
                Akumulasi Penyusutan Awal
              </span>
              <input
                min="0"
                type="number"
                value={form.akumulasiPenyusutanAwal}
                onChange={(peristiwa) =>
                  aturKolom(
                    "akumulasiPenyusutanAwal",
                    Number(peristiwa.target.value),
                  )
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#09A46E]"
              />
            </label>
          </div>

          <div className="rounded-lg bg-[#F4F8F5] p-4">
            <div className="text-xs text-gray-500">
              Nilai Perolehan Otomatis
            </div>
            <div className="mt-1 text-xl font-bold text-[#09A46E]">
              {rp(nilaiPerolehan)}
            </div>
            <div className="mt-1 text-xs text-gray-500">
              {form.jumlah} unit × {rp(form.hargaSatuan)}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={saatTutup}
              disabled={sedangMenyimpan}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={sedangMenyimpan}
              loading={sedangMenyimpan}
              loadingText="Menyimpan..."
            >
              Simpan Aset
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
