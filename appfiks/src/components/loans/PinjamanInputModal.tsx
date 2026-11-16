
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { IconSearch } from "@/components/ui/Icons";

export interface PinjamanFormState {
  id_anggota: string;
  id_jenis_pinjaman: string;
  skema_pembayaran: "tetap" | "bebas";
  jumlah_pokok_pengajuan: string;
  tenor_bulan_diajukan: string;
  tujuan: string;
}

export interface PinjamanAnggotaOption {
  id_anggota: number;
  nomor_anggota: string;
  nama_lengkap: string;
  status_keanggotaan: string;
}

export interface PinjamanJenisPinjamanOption {
  id: string;
  nama: string;
  minimal: number;
  maksimal: number;
  biayaAdministrasi: number;
  periodeBiaya: number;
  minimalTenor?: number;
  maksimalTenor?: number;
  persentaseJasa?: number;
  dendaKeterlambatan?: number;
  status?: string;
}

interface PinjamanInputModalProps {
  isOpen: boolean;
  processing: boolean;

  anggotaOptions: PinjamanAnggotaOption[];
  anggotaLoading: boolean;
  anggotaError: string | null;

  jenisPinjamanOptions: PinjamanJenisPinjamanOption[];
  productsCount: number;

  form: PinjamanFormState;
  formError: string;

  onChange: (
    field: keyof PinjamanFormState,
    value: string,
  ) => void;

  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

function formatCurrency(value: number) {
  return value.toLocaleString("id-ID");
}

export function PinjamanInputModal({
  isOpen,
  processing,
  anggotaOptions,
  anggotaLoading,
  anggotaError,
  jenisPinjamanOptions,
  productsCount,
  form,
  formError,
  onChange,
  onSubmit,
  onClose,
}: PinjamanInputModalProps) {
  const [searchAnggota, setSearchAnggota] = useState("");
  const [showAnggotaDropdown, setShowAnggotaDropdown] =
    useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSearchAnggota("");
      setShowAnggotaDropdown(false);
    }
  }, [isOpen]);

  const selectedAnggota = anggotaOptions.find(
    (anggota) =>
      String(anggota.id_anggota) === form.id_anggota,
  );

  const selectedJenisPinjaman = jenisPinjamanOptions.find(
    (jenis) => jenis.id === form.id_jenis_pinjaman,
  );

  const filteredAnggota = useMemo(() => {
    const keyword = searchAnggota.trim().toLowerCase();

    return anggotaOptions
      .filter((anggota) => {
        if (!keyword) return true;

        return (
          anggota.nama_lengkap
            .toLowerCase()
            .includes(keyword) ||
          anggota.nomor_anggota
            .toLowerCase()
            .includes(keyword) ||
          String(anggota.id_anggota).includes(keyword)
        );
      })
      .slice(0, 30);
  }, [anggotaOptions, searchAnggota]);

  const handleSelectAnggota = (
    anggota: PinjamanAnggotaOption,
  ) => {
    onChange("id_anggota", String(anggota.id_anggota));
    setSearchAnggota(anggota.nama_lengkap);
    setShowAnggotaDropdown(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !processing
        ) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pinjaman-form-title"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DCE3DE] bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[#E8EDE9] px-6 py-5">
          <div>
            <h2
              id="pinjaman-form-title"
              className="text-lg font-black text-[#17211C]"
            >
              Input Pengajuan Pinjaman
            </h2>

            <p className="mt-1 text-xs text-[#7A857F]">
              Pilih anggota dan jenis pinjaman sebelum membuat
              pengajuan.
            </p>
          </div>

          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-xl text-[#526158] hover:bg-[#F0F4F1] disabled:opacity-50"
            aria-label="Tutup modal"
          >
            ×
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-6">
          <div>
            <label className="mb-2 block text-xs font-bold text-[#35443B]">
              Pilih Anggota
            </label>

            <div className="relative">
              <div className="relative">
                <IconSearch
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A857F]"
                />

                <input
                  type="text"
                  value={searchAnggota}
                  onFocus={() =>
                    setShowAnggotaDropdown(true)
                  }
                  onChange={(event) => {
                    setSearchAnggota(event.target.value);
                    setShowAnggotaDropdown(true);
                    onChange("id_anggota", "");
                  }}
                  placeholder="Cari nama atau nomor anggota..."
                  autoComplete="off"
                  className="h-11 w-full rounded-xl border border-[#DCE3DE] bg-white pl-10 pr-3 text-sm text-[#17211C] outline-none transition placeholder:text-[#A0AAA3] focus:border-[#075D20] focus:ring-2 focus:ring-[#075D20]/10"
                />
              </div>

              {showAnggotaDropdown && (
                <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-60 overflow-y-auto rounded-xl border border-[#DCE3DE] bg-white shadow-xl">
                  {anggotaLoading ? (
                    <div className="p-4 text-center text-xs text-[#7A857F]">
                      Memuat data anggota...
                    </div>
                  ) : anggotaError ? (
                    <div className="p-4 text-xs text-rose-600">
                      {anggotaError}
                    </div>
                  ) : filteredAnggota.length > 0 ? (
                    filteredAnggota.map((anggota) => (
                      <button
                        key={anggota.id_anggota}
                        type="button"
                        onMouseDown={(event) =>
                          event.preventDefault()
                        }
                        onClick={() =>
                          handleSelectAnggota(anggota)
                        }
                        className="flex w-full items-center justify-between gap-3 border-b border-[#F0F3EF] px-4 py-3 text-left transition last:border-b-0 hover:bg-[#F0F7F4]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#17211C]">
                            {anggota.nama_lengkap}
                          </p>

                          <p className="mt-0.5 text-[11px] text-[#7A857F]">
                            {anggota.nomor_anggota || "Tanpa nomor anggota"}
                            {" · ID "}
                            {anggota.id_anggota}
                          </p>
                        </div>

                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                          Aktif
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 text-center text-xs text-[#7A857F]">
                      {anggotaOptions.length === 0
                        ? "Belum ada anggota aktif."
                        : "Anggota tidak ditemukan."}
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedAnggota && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-900">
                    Anggota Terpilih
                  </p>

                  <p className="mt-1 truncate text-sm font-semibold text-[#17211C]">
                    {selectedAnggota.nama_lengkap}
                  </p>

                  <p className="text-[11px] text-[#526158]">
                    {selectedAnggota.nomor_anggota}
                    {" · ID "}
                    {selectedAnggota.id_anggota}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onChange("id_anggota", "");
                    setSearchAnggota("");
                    setShowAnggotaDropdown(true);
                  }}
                  className="shrink-0 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  Ganti
                </button>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="id_jenis_pinjaman"
              className="mb-2 block text-xs font-bold text-[#35443B]"
            >
              Jenis Pinjaman
            </label>

            <select
              id="id_jenis_pinjaman"
              required
              value={form.id_jenis_pinjaman}
              onChange={(event) =>
                onChange(
                  "id_jenis_pinjaman",
                  event.target.value,
                )
              }
              className="h-11 w-full rounded-xl border border-[#DCE3DE] bg-white px-3 text-sm text-[#17211C] outline-none transition focus:border-[#075D20] focus:ring-2 focus:ring-[#075D20]/10"
            >
              <option value="">
                {productsCount === 0
                  ? "Jenis pinjaman belum tersedia"
                  : "Pilih jenis pinjaman"}
              </option>

              {jenisPinjamanOptions.map((jenis) => (
                <option key={jenis.id} value={jenis.id}>
                  {jenis.nama}
                </option>
              ))}
            </select>

            {selectedJenisPinjaman && (
              <div className="mt-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[#7A857F]">
                      Minimal Pinjaman
                    </p>
                    <p className="mt-1 font-bold text-[#17211C]">
                      Rp{formatCurrency(selectedJenisPinjaman.minimal)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[#7A857F]">
                      Maksimal Pinjaman
                    </p>
                    <p className="mt-1 font-bold text-[#17211C]">
                      Rp{formatCurrency(selectedJenisPinjaman.maksimal)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[#7A857F]">
                      Biaya Administrasi
                    </p>
                    <p className="mt-1 font-bold text-[#17211C]">
                      Rp
                      {formatCurrency(
                        selectedJenisPinjaman.biayaAdministrasi,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-[#7A857F]">
                      Periode Biaya
                    </p>
                    <p className="mt-1 font-bold text-[#17211C]">
                      {selectedJenisPinjaman.periodeBiaya} Bulan
                    </p>
                  </div>
                </div>
              </div>
            )}

            {productsCount === 0 && (
              <p className="mt-1.5 text-[11px] text-amber-700">
                Data jenis pinjaman belum tersedia atau belum
                berhasil dimuat.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="skema_pembayaran"
              className="mb-2 block text-xs font-bold text-[#35443B]"
            >
              Skema Pembayaran
            </label>

            <select
              id="skema_pembayaran"
              required
              value={form.skema_pembayaran}
              onChange={(event) =>
                onChange(
                  "skema_pembayaran",
                  event.target.value as "tetap" | "bebas",
                )
              }
              className="h-10 w-full rounded-xl border border-[#DCE3DE] bg-white px-3 text-sm text-[#17211C] outline-none transition focus:border-[#075D20] focus:ring-2 focus:ring-[#075D20]/10"
            >
              <option value="tetap">
                Tetap — Angsuran Terjadwal
              </option>

              <option value="bebas">
                Bebas — Pembayaran Fleksibel
              </option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="jumlah_pokok_pengajuan"
                  className="block text-xs font-bold text-[#35443B]"
                >
                  Jumlah Pokok Pengajuan (Rp)
                </label>
                {selectedJenisPinjaman && (
                  <span className="text-[11px] text-[#09A46E] font-medium">
                    Plafon: Rp{selectedJenisPinjaman.minimal.toLocaleString("id-ID")} – Rp{selectedJenisPinjaman.maksimal.toLocaleString("id-ID")}
                  </span>
                )}
              </div>

              <input
                id="jumlah_pokok_pengajuan"
                type="number"
                min={selectedJenisPinjaman?.minimal || 0.01}
                max={selectedJenisPinjaman?.maksimal || undefined}
                step="0.01"
                required
                value={form.jumlah_pokok_pengajuan}
                onChange={(event) =>
                  onChange(
                    "jumlah_pokok_pengajuan",
                    event.target.value,
                  )
                }
                placeholder="Contoh: 5000000"
                className="h-10 w-full rounded-xl border border-[#DCE3DE] bg-white px-3 text-sm text-[#17211C] outline-none transition focus:border-[#075D20] focus:ring-2 focus:ring-[#075D20]/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="tenor_bulan_diajukan"
                  className="block text-xs font-bold text-[#35443B]"
                >
                  Tenor Pengajuan (Bulan)
                </label>
                {selectedJenisPinjaman && (
                  <span className="text-[11px] text-[#09A46E] font-medium">
                    Tenor: {selectedJenisPinjaman.minimalTenor ?? 1}–{selectedJenisPinjaman.maksimalTenor ?? 12} Bln
                  </span>
                )}
              </div>

              <input
                id="tenor_bulan_diajukan"
                type="number"
                min={selectedJenisPinjaman?.minimalTenor ?? 1}
                max={selectedJenisPinjaman?.maksimalTenor ?? 65535}
                step="1"
                required
                value={form.tenor_bulan_diajukan}
                onChange={(event) =>
                  onChange(
                    "tenor_bulan_diajukan",
                    event.target.value,
                  )
                }
                placeholder="Contoh: 6"
                className="h-10 w-full rounded-xl border border-[#DCE3DE] bg-white px-3 text-sm text-[#17211C] outline-none transition focus:border-[#075D20] focus:ring-2 focus:ring-[#075D20]/10"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tujuan"
              className="mb-2 block text-xs font-bold text-[#35443B]"
            >
              Tujuan Pinjaman
              <span className="ml-1 font-normal text-[#7A857F]">
                (Opsional)
              </span>
            </label>

            <textarea
              id="tujuan"
              rows={4}
              value={form.tujuan}
              onChange={(event) =>
                onChange("tujuan", event.target.value)
              }
              placeholder="Jelaskan tujuan penggunaan pinjaman..."
              className="w-full resize-y rounded-xl border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm text-[#17211C] outline-none transition focus:border-[#075D20] focus:ring-2 focus:ring-[#075D20]/10"
            />
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
            >
              {formError}
            </p>
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            Pengajuan akan disimpan dengan status{" "}
            <strong>diajukan</strong>. Nominal dan tenor yang
            disetujui ditetapkan melalui proses persetujuan.
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-[#E8EDE9] pt-5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={processing}
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={processing}
              loadingText="Menyimpan..."
              disabled={
                processing ||
                anggotaLoading ||
                !form.id_anggota ||
                !form.id_jenis_pinjaman
              }
            >
              Simpan Pengajuan
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
