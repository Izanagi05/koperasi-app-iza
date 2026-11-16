import React, { useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useAppSelector } from "@/store/hooks";
import type { JenisSimpanan } from "@/services/api/simpananApi";
import type { SimpananAccount } from "@/types/cooperative-modules";

export interface MemberWithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  memberId: string;
  memberName: string;
  savingsHistory?: any[];
  jenisSimpananList: JenisSimpanan[];
  savingsAccounts?: SimpananAccount[];
  onSubmitWithdraw: (data: {
    type: string;
    amount: number;
    paymentMethod: "TUNAI" | "TRANSFER";
    notes?: string;
    id_jenis_simpanan: number | string;
    id_simpanan?: number | string;
  }) => Promise<void>;
}

export const MemberWithdrawModal: React.FC<MemberWithdrawModalProps> = ({
  isOpen,
  onClose,
  memberId,
  memberName,
  savingsHistory,
  jenisSimpananList,
  savingsAccounts = [],
  onSubmitWithdraw,
}) => {
  const redStoreSavings = useAppSelector((state) => state.simpanan.allItems);
  const currentUser = useAppSelector((state) => state.autentikasi.currentUser);

  // Hanya jenis simpanan yang bisa ditarik
  const withdrawableTypes = useMemo(() => {
    return (jenisSimpananList || []).filter(
      (j) => j.status_aktif && Boolean(j.bisa_ditarik)
    );
  }, [jenisSimpananList]);

  const [selectedTypeId, setSelectedTypeId] = useState<string>(() => {
    return withdrawableTypes.length > 0
      ? String(withdrawableTypes[0].id_jenis_simpanan)
      : "";
  });

  const [withdrawAmount, setWithdrawAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<"TUNAI" | "TRANSFER">("TRANSFER");
  const [bankInfo, setBankInfo] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const activeJenis = useMemo(() => {
    return withdrawableTypes.find(
      (j) => String(j.id_jenis_simpanan) === String(selectedTypeId)
    );
  }, [withdrawableTypes, selectedTypeId]);

  // Hitung saldo tersedia riil untuk jenis simpanan terpilih
  const availableBalance = useMemo(() => {
    if (!activeJenis) return 0;
    const list =
      savingsHistory && savingsHistory.length > 0
        ? savingsHistory
        : redStoreSavings;

    const targetMid = String(
      memberId ||
        currentUser.memberId ||
        currentUser.anggota?.id_anggota ||
        ""
    );

    let totalSetorDiterima = 0;
    let totalTarikDiterima = 0;
    let totalTarikMenunggu = 0;

    list.forEach((s: any) => {
      const sMid = String(
        s.memberId || s.id_anggota || s.anggota?.id_anggota || ""
      );
      if (targetMid && sMid && targetMid !== sMid) return;

      const sKode = String(
        s.type ||
          s.jenis_simpanan?.kode ||
          s.simpanan?.jenis_simpanan?.kode ||
          s.simpanan?.jenisSimpanan?.kode ||
          ""
      ).toUpperCase();

      const activeKode = String(activeJenis.kode || "").toUpperCase();
      const sJenisId = String(
        s.id_jenis_simpanan ||
          s.jenis_simpanan?.id_jenis_simpanan ||
          s.simpanan?.id_jenis_simpanan ||
          ""
      );

      const matchesType =
        (sJenisId && sJenisId === String(activeJenis.id_jenis_simpanan)) ||
        (sKode && sKode === activeKode);

      if (!matchesType) return;

      const status = String(s.status || "").toLowerCase();
      const kind = String(
        s.jenis_transaksi || s.transactionType || "setor"
      ).toLowerCase();
      const amt = Number(s.amount || s.nominal || 0);

      if (status === "diterima" || status === "confirmed" || status === "terverifikasi") {
        if (kind === "tarik") {
          totalTarikDiterima += amt;
        } else {
          totalSetorDiterima += amt;
        }
      } else if (status === "menunggu" || status === "pending") {
        if (kind === "tarik") {
          totalTarikMenunggu += amt;
        }
      }
    });

    return Math.max(0, totalSetorDiterima - totalTarikDiterima - totalTarikMenunggu);
  }, [activeJenis, savingsHistory, redStoreSavings, memberId, currentUser]);

  const minSetoran = Number(activeJenis?.minimal_setoran ?? 1000);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!activeJenis) {
      setErrorMsg("Pilih jenis simpanan yang ingin ditarik.");
      return;
    }

    if (withdrawAmount <= 0) {
      setErrorMsg("Nominal penarikan harus lebih dari 0.");
      return;
    }

    if (withdrawAmount > availableBalance) {
      setErrorMsg(
        `Nominal penarikan melebihi saldo yang tersedia (Rp${availableBalance.toLocaleString("id-ID")}).`
      );
      return;
    }

    if (minSetoran > 0 && withdrawAmount < minSetoran) {
      setErrorMsg(
        `Minimal penarikan adalah Rp${minSetoran.toLocaleString("id-ID")}.`
      );
      return;
    }

    const matchedAccount = savingsAccounts.find(
      (acc: any) =>
        String(acc.id_jenis_simpanan || acc.savingsTypeId) ===
        String(activeJenis.id_jenis_simpanan)
    );

    const fullNotes = [
      notes.trim(),
      bankInfo.trim() ? `Rekening Pencairan: ${bankInfo.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      setIsSubmitting(true);
      await onSubmitWithdraw({
        type: activeJenis.kode,
        amount: withdrawAmount,
        paymentMethod,
        notes: fullNotes,
        id_jenis_simpanan: activeJenis.id_jenis_simpanan,
        id_simpanan: matchedAccount ? (matchedAccount.id || (matchedAccount as any).id_simpanan) : undefined,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(
        typeof err === "string"
          ? err
          : err?.message || "Gagal mengajukan penarikan simpanan."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ajukan Penarikan Simpanan"
      subtitle={`Pengajuan pencairan saldo simpanan anggota: ${memberName}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {withdrawableTypes.length === 0 ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-center">
            <p className="font-semibold">Tidak Ada Simpanan yang Dapat Ditarik</p>
            <p className="text-[11px] text-amber-700 mt-1">
              Berdasarkan AD/ART koperasi, saat ini tidak ada jenis simpanan aktif yang diizinkan untuk ditarik sewaktu-waktu.
            </p>
          </div>
        ) : (
          <>
            <div>
              <label className="block font-semibold text-[#17211C] mb-1">
                Pilih Jenis Simpanan yang Boleh Ditarik
              </label>
              <select
                value={selectedTypeId}
                onChange={(e) => {
                  setSelectedTypeId(e.target.value);
                  setWithdrawAmount(0);
                  setErrorMsg("");
                }}
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              >
                {withdrawableTypes.map((t) => (
                  <option key={t.id_jenis_simpanan} value={t.id_jenis_simpanan}>
                    {t.nama} ({t.kode})
                  </option>
                ))}
              </select>
            </div>

            {/* Card Saldo Tersedia */}
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-emerald-800">
                  Saldo Bersih Tersedia untuk Ditarik
                </span>
                <p className="text-base font-bold text-emerald-900 tabular-nums">
                  Rp{availableBalance.toLocaleString("id-ID")}
                </p>
                <span className="text-[10px] text-emerald-700">
                  (Sudah dikurangi antrean penarikan yang menunggu)
                </span>
              </div>
              {availableBalance > 0 && (
                <button
                  type="button"
                  onClick={() => setWithdrawAmount(availableBalance)}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-colors cursor-pointer"
                >
                  Tarik Semua
                </button>
              )}
            </div>

            <div>
              <label className="block font-semibold text-[#17211C] mb-1">
                Nominal Penarikan (Rp)
              </label>
              <input
                type="number"
                min={minSetoran > 0 ? minSetoran : 500}
                max={availableBalance}
                step={500}
                value={withdrawAmount || ""}
                onChange={(e) => {
                  setWithdrawAmount(Number(e.target.value));
                  setErrorMsg("");
                }}
                placeholder="Contoh: 100000"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E] font-mono tabular-nums"
              />
              <div className="flex justify-between text-[11px] text-[#7A857F] mt-1">
                <span>Min: Rp{minSetoran.toLocaleString("id-ID")}</span>
                <span>Maks: Rp{availableBalance.toLocaleString("id-ID")}</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#17211C] mb-1">
                Metode Pencairan
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("TRANSFER")}
                  className={`py-2 px-3 rounded-xl font-semibold border text-center transition-all cursor-pointer ${
                    paymentMethod === "TRANSFER"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm"
                      : "bg-white border-[#DCE3DE] text-[#526158] hover:bg-[#F0F3EF]"
                  }`}
                >
                  Transfer Rekening
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("TUNAI")}
                  className={`py-2 px-3 rounded-xl font-semibold border text-center transition-all cursor-pointer ${
                    paymentMethod === "TUNAI"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm"
                      : "bg-white border-[#DCE3DE] text-[#526158] hover:bg-[#F0F3EF]"
                  }`}
                >
                  Tunai (di Kantor Koperasi)
                </button>
              </div>
            </div>

            {paymentMethod === "TRANSFER" && (
              <div>
                <label className="block font-semibold text-[#17211C] mb-1">
                  Info Rekening Bank Tujuan
                </label>
                <input
                  type="text"
                  value={bankInfo}
                  onChange={(e) => setBankInfo(e.target.value)}
                  placeholder="Contoh: BCA 1234567890 a.n. Nama Anggota"
                  className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
                />
              </div>
            )}

            <div>
              <label className="block font-semibold text-[#17211C] mb-1">
                Keperluan / Catatan Penarikan
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan keperluan penarikan (opsional)..."
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#F0F3EF]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || availableBalance <= 0 || withdrawAmount <= 0}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                {isSubmitting ? "Mengirim Pengajuan..." : "Kirim Pengajuan Penarikan"}
              </Button>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
};
