import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { IconShield } from "@/components/ui/Icons";

import type { PinjamanTableRow } from "./PinjamanTable";

interface PinjamanDetailModalProps {
  isOpen: boolean;
  pinjaman: PinjamanTableRow | null;
  onClose: () => void;

  canReview: boolean;
  canApprove: boolean;
  canDisburse: boolean;
  canExtend: boolean;

  onReview: () => void;
  onApprove: () => void;
  onDisburse: () => void;
  onExtend: () => void;

  processing?: boolean;
}

type DetailTab =
  | "overview"
  | "angsuran"
  | "pembayaran"
  | "persetujuan";

function formatCurrency(value: string | number | null | undefined) {
  return (Number(value) || 0).toLocaleString("id-ID");
}

function formatDate(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatLabel(value?: string | null) {
  if (!value) return "-";

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function normalizeStatus(value?: string | null) {
  return (value ?? "").trim().toLowerCase();
}

function getStatusVariant(
  status: string,
): "success" | "warning" | "neutral" | "info" {
  const value = normalizeStatus(status);

  if (["aktif", "dicairkan", "active"].includes(value)) {
    return "success";
  }

  if (
    ["diperpanjang", "extended", "diajukan", "diproses"].includes(
      value,
    )
  ) {
    return "warning";
  }

  if (["lunas", "ditolak", "paid_off", "rejected"].includes(value)) {
    return "neutral";
  }

  return "info";
}

function isPaid(status: string) {
  return ["lunas", "paid", "terbayar", "terverifikasi"].includes(
    normalizeStatus(status),
  );
}

export function PinjamanDetailModal({
  isOpen,
  pinjaman,
  onClose,

  canReview,
  canApprove,
  canDisburse,
  canExtend,

  onReview,
  onApprove,
  onDisburse,
  onExtend,

  processing = false,
}: PinjamanDetailModalProps) {
  const [activeTab, setActiveTab] =
    useState<DetailTab>("overview");

  if (!pinjaman) return null;

  const periods = pinjaman.periode ?? [];

  /**
   * Pembayaran bisa tersedia langsung pada pinjaman
   * atau melalui relasi angsuran di setiap periode.
   */
  const payments =
    pinjaman.pembayaran ??
    periods.flatMap((period) =>
      (period.angsuran ?? []).flatMap(
        (installment) => installment.pembayaran ?? [],
      ),
    );

  const totalKewajiban =
    Number(pinjaman.total_kewajiban) || 0;

  const sisaPinjaman =
    Number(pinjaman.sisa_pinjaman) || 0;

  const totalDibayar =
    payments.length > 0
      ? payments
          .filter(
            (payment) =>
              normalizeStatus(payment.status) === "terverifikasi",
          )
          .reduce(
            (sum, payment) =>
              sum + Number(payment.nominal_diterima || 0),
            0,
          )
      : Math.max(totalKewajiban - sisaPinjaman, 0);

  const progress =
    totalKewajiban > 0
      ? Math.min((totalDibayar / totalKewajiban) * 100, 100)
      : 0;

  const currentPeriod =
    periods.find((period) =>
      ["aktif", "active", "diperpanjang"].includes(
        normalizeStatus(period.status),
      ),
    ) ?? periods[periods.length - 1];

  const isCapitalizationSP =
    pinjaman.is_kapitalisasi_sp === true ||
    /kapitalisasi.*sp|simpanan pokok|bayar sp/i.test(
      pinjaman.tujuan ?? "",
    );

  const status = normalizeStatus(pinjaman.status);

  const showReview =
    ["diajukan", "submitted"].includes(status) &&
    canReview &&
    !pinjaman.id_penyetuju_satu;

  const showApprove =
    ["diajukan", "submitted", "diproses", "under_review"].includes(status) &&
    canApprove &&
    !pinjaman.id_penyetuju_dua;

  const showDisburse =
    ["disetujui", "approved"].includes(status) && canDisburse;

  const showExtend =
    ["aktif", "dicairkan", "diperpanjang", "active", "extended"].includes(
      status,
    ) && canExtend;

  const tabs: { id: DetailTab; label: string }[] = [
    { id: "overview", label: "Ringkasan" },
    { id: "angsuran", label: "Jadwal Angsuran" },
    { id: "pembayaran", label: "Riwayat Pembayaran" },
    { id: "persetujuan", label: "Jejak Persetujuan" },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Detail Pinjaman: ${pinjaman.nomor_pengajuan}`}
      subtitle={`${pinjaman.anggota?.nama_lengkap ?? "-"} (${pinjaman.anggota?.nomor_anggota ?? "-"})`}
      maxWidth="lg"
    >
      <div className="space-y-4 text-xs">
        {/* HEADER MODAL */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge
              variant={getStatusVariant(pinjaman.status)}
              size="sm"
            >
              {formatLabel(pinjaman.status)}
            </Badge>

            {isCapitalizationSP && (
              <Badge variant="warning" size="sm">
                Pinjaman Kapitalisasi SP
              </Badge>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-4">
            <span className="text-[#7A857F]">
              Plafon Pinjaman
            </span>

            <div className="text-2xl font-bold text-[#09A46E] mt-1 tabular-nums">
              Rp
              {formatCurrency(
                pinjaman.jumlah_pokok_disetujui ??
                  pinjaman.jumlah_pokok_pengajuan,
              )}
            </div>

            <div className="text-[11px] text-[#526158] mt-2">
              Jenis Pinjaman:{" "}
              <strong>{pinjaman.jenis_pinjaman?.nama ?? "-"}</strong>
              {" · "}
              Skema:{" "}
              <strong>{formatLabel(pinjaman.skema_pembayaran)}</strong>
            </div>
          </div>
        </div>

        {/* TAB NAVIGATION */}
        <div className="flex gap-1 overflow-x-auto border-b border-[#DCE3DE]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold ${
                activeTab === tab.id
                  ? "border-[#09A46E] text-[#09A46E]"
                  : "border-transparent text-[#7A857F] hover:text-[#17211C]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: RINGKASAN */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            <section>
              <h3 className="font-bold text-sm text-[#17211C] mb-3">
                Informasi Pengajuan
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#DCE3DE] p-3">
                  <span className="text-[#7A857F]">
                    Tanggal Pengajuan
                  </span>
                  <p className="font-semibold text-[#17211C] mt-1">
                    {formatDateTime(
                      pinjaman.diajukan_pada ??
                        pinjaman.tanggal_pengajuan,
                    )}
                  </p>
                </div>

                <div className="rounded-lg border border-[#DCE3DE] p-3">
                  <span className="text-[#7A857F]">
                    Tenor Pengajuan
                  </span>
                  <p className="font-semibold text-[#17211C] mt-1">
                    {pinjaman.tenor_bulan_diajukan} Bulan
                  </p>
                </div>

                <div className="rounded-lg border border-[#DCE3DE] p-3 col-span-2">
                  <span className="text-[#7A857F]">
                    Tujuan Pinjaman
                  </span>
                  <p className="font-medium text-[#17211C] mt-1">
                    {pinjaman.tujuan}
                  </p>
                </div>
              </div>
            </section>

            {/* PROGRES PEMBAYARAN */}
            <section className="rounded-xl border border-[#DCE3DE] p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm text-[#17211C]">
                  Progres Pembayaran
                </h3>

                <strong className="text-[#09A46E]">
                  {progress.toFixed(1)}%
                </strong>
              </div>

              <div className="h-2.5 rounded-full bg-[#E8EEE9] overflow-hidden">
                <div
                  className="h-full bg-[#09A46E] rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[#7A857F]">
                    Kewajiban
                  </span>
                  <p className="font-bold text-[#17211C] mt-1">
                    Rp{formatCurrency(totalKewajiban)}
                  </p>
                </div>

                <div>
                  <span className="text-[#7A857F]">
                    Dibayar
                  </span>
                  <p className="font-bold text-emerald-700 mt-1">
                    Rp{formatCurrency(totalDibayar)}
                  </p>
                </div>

                <div>
                  <span className="text-[#7A857F]">
                    Sisa Pinjaman
                  </span>
                  <p className="font-bold text-[#09A46E] mt-1">
                    Rp{formatCurrency(sisaPinjaman)}
                  </p>
                </div>
              </div>

              {payments.length === 0 && (
                <p className="text-[10px] text-[#7A857F]">
                  Total dibayar dihitung dari total kewajiban
                  dikurangi sisa pinjaman karena riwayat pembayaran
                  belum tersedia.
                </p>
              )}
            </section>

            {/* PERIODE SAAT INI */}
            <section className="rounded-xl border border-[#DCE3DE] p-4">
              <h3 className="font-bold text-sm text-[#17211C] mb-2 flex items-center gap-2">
                <IconShield size={16} className="text-[#09A46E]" />
                Periode Pinjaman
              </h3>

              {currentPeriod ? (
                <>
                  <p className="font-semibold text-[#17211C]">
                    Periode #{currentPeriod.nomor_periode}
                  </p>

                  <p className="text-[#526158] mt-1">
                    {formatDate(currentPeriod.tanggal_mulai)}
                    {" - "}
                    {formatDate(currentPeriod.tanggal_selesai)}
                  </p>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <span className="text-[#7A857F]">
                        Saldo Awal
                      </span>
                      <p className="font-semibold mt-1">
                        Rp{formatCurrency(currentPeriod.saldo_awal)}
                      </p>
                    </div>

                    <div>
                      <span className="text-[#7A857F]">
                        Saldo Akhir
                      </span>
                      <p className="font-semibold mt-1">
                        Rp{formatCurrency(currentPeriod.saldo_akhir)}
                      </p>
                    </div>

                    <div>
                      <span className="text-[#7A857F]">
                        Biaya Administrasi
                      </span>
                      <p className="font-semibold mt-1">
                        Rp
                        {formatCurrency(
                          currentPeriod.biaya_administrasi,
                        )}
                      </p>
                    </div>

                    <div>
                      <span className="text-[#7A857F]">
                        Status Biaya
                      </span>
                      <p className="font-semibold mt-1">
                        {formatLabel(currentPeriod.status_biaya)}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-[#7A857F]">
                  Belum ada periode pinjaman.
                </p>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: JADWAL ANGSURAN */}
        {activeTab === "angsuran" && (
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-[#17211C]">
              Jadwal Angsuran per Periode
            </h3>

            {periods.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#DCE3DE] p-6 text-center text-[#7A857F]">
                Belum ada data periode pinjaman.
              </p>
            ) : (
              periods.map((period) => (
                <section
                  key={period.id_periode_pinjaman}
                  className="rounded-xl border border-[#DCE3DE] overflow-hidden"
                >
                  <div className="bg-[#F8FAF7] p-3 flex justify-between items-center gap-2">
                    <div>
                      <p className="font-bold text-[#17211C]">
                        Periode {period.nomor_periode}
                      </p>
                      <p className="text-[10px] text-[#7A857F] mt-1">
                        {formatDate(period.tanggal_mulai)}
                        {" - "}
                        {formatDate(period.tanggal_selesai)}
                      </p>
                    </div>

                    <div className="text-right">
                      <Badge
                        size="sm"
                        variant={getStatusVariant(period.status)}
                      >
                        {formatLabel(period.status)}
                      </Badge>
                      <p className="text-[10px] text-[#526158] mt-1">
                        Admin Rp
                        {formatCurrency(period.biaya_administrasi)}
                      </p>
                    </div>
                  </div>

                  {(period.angsuran ?? []).length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white text-[#7A857F]">
                          <tr>
                            <th className="p-3">Angsuran</th>
                            <th className="p-3">Jatuh Tempo</th>
                            <th className="p-3 text-right">Nominal</th>
                            <th className="p-3">Status</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-[#F0F3EF]">
                          {period.angsuran?.map((item) => (
                            <tr key={item.id_angsuran_pinjaman}>
                              <td className="p-3 font-semibold">
                                Bulan ke-
                                {item.bulan_ke ??
                                  item.nomor_angsuran ??
                                  "-"}
                              </td>

                              <td className="p-3 text-[#526158]">
                                {formatDate(item.tanggal_jatuh_tempo)}
                              </td>

                              <td className="p-3 text-right font-semibold whitespace-nowrap">
                                Rp
                                {formatCurrency(
                                  item.nominal_angsuran ??
                                    item.jumlah_pokok ??
                                    item.nominal,
                                )}
                              </td>

                              <td className="p-3">
                                <Badge
                                  size="sm"
                                  variant={
                                    isPaid(item.status)
                                      ? "success"
                                      : "warning"
                                  }
                                >
                                  {formatLabel(item.status)}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="p-3 text-[11px] text-[#7A857F]">
                      Data angsuran belum tersedia.
                    </p>
                  )}
                </section>
              ))
            )}
          </div>
        )}

        {/* TAB 3: RIWAYAT PEMBAYARAN */}
        {activeTab === "pembayaran" && (
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-[#17211C]">
              Riwayat Pembayaran
            </h3>

            {payments.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#DCE3DE] p-6 text-center text-[#7A857F]">
                Belum ada data pembayaran.
              </p>
            ) : (
              payments.map((payment) => (
                <details
                  key={payment.id_pembayaran_pinjaman}
                  className="border border-[#DCE3DE] rounded-xl overflow-hidden group"
                >
                  <summary className="cursor-pointer list-none p-3 flex flex-col sm:flex-row sm:justify-between gap-2 hover:bg-[#F8FAF7]">
                    <div>
                      <p className="font-semibold text-[#17211C]">
                        {formatDateTime(payment.tanggal_pembayaran)}
                      </p>
                      <p className="text-[11px] text-[#7A857F] mt-1">
                        {formatLabel(payment.metode_pembayaran)}
                        {" · "}
                        Petugas:{" "}
                        {payment.dicatat_oleh
                          ? `ID #${payment.dicatat_oleh}`
                          : "-"}
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <p className="font-bold text-[#09A46E]">
                        Rp
                        {formatCurrency(payment.nominal_diterima)}
                      </p>

                      <Badge
                        size="sm"
                        variant={
                          normalizeStatus(payment.status) ===
                          "terverifikasi"
                            ? "success"
                            : "warning"
                        }
                      >
                        {formatLabel(payment.status)}
                      </Badge>
                    </div>
                  </summary>

                  <div className="border-t border-[#DCE3DE] bg-[#F8FAF7] p-3">
                    <p className="font-semibold text-[#17211C] mb-2">
                      Rincian Alokasi
                    </p>

                    {payment.detail_pembayaran?.length ? (
                      payment.detail_pembayaran.map(
                        (detail: any, index: number) => (
                          <div
                            key={
                              detail.id_detail_pembayaran_pinjaman ??
                              index
                            }
                            className="flex justify-between gap-3 py-1"
                          >
                            <span className="text-[#526158]">
                              {formatLabel(detail.jenis_alokasi)}
                              {detail.keterangan
                                ? ` - ${detail.keterangan}`
                                : ""}
                            </span>

                            <strong className="tabular-nums">
                              Rp{formatCurrency(detail.nominal)}
                            </strong>
                          </div>
                        ),
                      )
                    ) : (
                      <p className="text-[11px] text-[#7A857F]">
                        Rincian alokasi pembayaran belum tersedia.
                      </p>
                    )}
                  </div>
                </details>
              ))
            )}
          </div>
        )}

        {/* TAB 4: JEJAK PERSETUJUAN */}
        {activeTab === "persetujuan" && (
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-[#17211C]">
              Jejak Persetujuan
            </h3>

            <div className="space-y-4">
              {/* Pengajuan */}
              <div className="flex gap-3">
                <div className="w-8 h-8 shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  ✓
                </div>

                <div>
                  <p className="font-bold text-[#17211C]">
                    Tahap 1: Pengajuan
                  </p>
                  <p className="text-[#526158] mt-1">
                    Pengajuan oleh{" "}
                    {pinjaman.anggota?.nama_lengkap ?? "Anggota"}
                  </p>
                  <p className="text-[11px] text-[#7A857F] mt-1">
                    {formatDateTime(
                      pinjaman.diajukan_pada ??
                        pinjaman.tanggal_pengajuan,
                    )}
                  </p>
                </div>
              </div>

              {/* Persetujuan pertama */}
              <div className="flex gap-3">
                <div className="w-8 h-8 shrink-0 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                  2
                </div>

                <div>
                  <p className="font-bold text-[#17211C]">
                    Tahap 2: Verifikasi Pertama
                  </p>
                  <p className="text-[#526158] mt-1">
                    {pinjaman.id_penyetuju_satu
                      ? `Penyetuju ID #${pinjaman.id_penyetuju_satu}`
                      : "Belum ada data penyetuju pertama"}
                  </p>
                  <p className="text-[11px] text-[#7A857F] mt-1">
                    {formatDateTime(
                      pinjaman.waktu_penyetujuan_satu,
                    )}
                  </p>
                </div>
              </div>

              {/* Persetujuan kedua */}
              <div className="flex gap-3">
                <div className="w-8 h-8 shrink-0 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                  3
                </div>

                <div>
                  <p className="font-bold text-[#17211C]">
                    Tahap 3: Verifikasi Final
                  </p>
                  <p className="text-[#526158] mt-1">
                    {pinjaman.id_penyetuju_dua
                      ? `Penyetuju ID #${pinjaman.id_penyetuju_dua}`
                      : "Belum ada data penyetuju kedua"}
                  </p>
                  <p className="text-[11px] text-[#7A857F] mt-1">
                    {formatDateTime(
                      pinjaman.waktu_penyetujuan_dua,
                    )}
                  </p>
                  <p className="text-[11px] text-[#7A857F] mt-1">
                    Tanggal persetujuan:{" "}
                    {formatDateTime(pinjaman.disetujui_pada)}
                  </p>
                </div>
              </div>

              {/* Pencairan */}
              <div className="flex gap-3">
                <div className="w-8 h-8 shrink-0 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
                  4
                </div>

                <div>
                  <p className="font-bold text-[#17211C]">
                    Tahap 4: Pencairan Dana
                  </p>
                  <p className="text-[#526158] mt-1">
                    {pinjaman.dicairkan_pada
                      ? "Dana telah dicairkan"
                      : "Belum dicairkan"}
                  </p>
                  <p className="text-[11px] text-[#7A857F] mt-1">
                    {formatDateTime(pinjaman.dicairkan_pada)}
                  </p>
                </div>
              </div>

              {/* Pelunasan */}
              {pinjaman.dilunasi_pada && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                  <p className="font-bold text-emerald-800">
                    Pinjaman Telah Dilunasi
                  </p>
                  <p className="text-emerald-700 mt-1">
                    {formatDateTime(pinjaman.dilunasi_pada)}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* FOOTER */}
        <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 border-t border-[#DCE3DE] pt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
          >
            Tutup
          </Button>

          <div className="flex flex-wrap justify-end gap-2">
            {showReview && (
              <Button
                variant="secondary"
                size="sm"
                disabled={processing}
                onClick={onReview}
              >
                Review
              </Button>
            )}

            {showApprove && (
              <Button
                variant="primary"
                size="sm"
                disabled={processing}
                onClick={onApprove}
              >
                {processing ? "Memproses..." : "Setujui Pinjaman"}
              </Button>
            )}

            {showDisburse && (
              <Button
                variant="primary"
                size="sm"
                disabled={processing}
                onClick={onDisburse}
              >
                {processing ? "Memproses..." : "Cairkan Dana"}
              </Button>
            )}

            {showExtend && (
              <Button
                variant="secondary"
                size="sm"
                disabled={processing}
                onClick={onExtend}
                className="border-amber-300 bg-amber-50 text-amber-800"
              >
                {processing
                  ? "Memproses..."
                  : "Perpanjang (+Rp30.000)"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}