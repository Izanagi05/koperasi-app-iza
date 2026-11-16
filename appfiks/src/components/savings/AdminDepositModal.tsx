import React, { useState, useMemo, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createSimpananTransaksi, fetchSimpanan } from "@/store/slices/simpananSlice";
import { fetchAnggota } from "@/store/slices/anggotaSlice";

const formatCurrency = (amount: number | string): string =>
  `Rp${Number(amount || 0).toLocaleString("id-ID")}`;

export interface MemberOption {
  id?: number | string;
  id_anggota?: number | string;
  status?: string;
  status_keanggotaan?: string;
  fullName?: string;
  nama_lengkap?: string;
  memberNumber?: string;
  nomor_anggota?: string;
  total_simpanan_pokok?: number | string;
  basicSavingsPaid?: number | string;
}

export interface SavingsTypeOption {
  id: string;
  code: string;
  name: string;
  standardAmount: number;
}

export interface AdminDepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  anggotaList: MemberOption[];
  savingsTypes: SavingsTypeOption[];
  activeCashAccounts: any[];
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}

export const AdminDepositModal: React.FC<AdminDepositModalProps> = ({
  isOpen,
  onClose,
  anggotaList,
  savingsTypes,
  activeCashAccounts,
  onSuccess,
  onError,
}) => {
  const dispatch = useAppDispatch();
  const savingsTransactions = useAppSelector((state) => state.simpanan.allItems);

  const [transactionKind, setTransactionKind] = useState<"setor" | "tarik">("setor");
  const [depositKind, setDepositKind] = useState<string>("WAJIB");
  const [selectedAnggotaId, setSelectedAnggotaId] = useState("");
  const [depositMonths, setDepositMonths] = useState(1);
  const [customAmount, setCustomAmount] = useState<number>(100_000);
  const [depositMethod, setDepositMethod] = useState<"TUNAI" | "TRANSFER" | "QRIS">("TUNAI");
  const [selectedCashAccountId, setSelectedCashAccountId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Ambil target Simpanan Pokok
  const targetSp = useMemo(() => {
    return (
      savingsTypes.find((type) => type.code.toUpperCase() === "POKOK")?.standardAmount ||
      1_000_000
    );
  }, [savingsTypes]);

  // Nominal Simpanan Wajib per bulan
  const monthlySavingsAmount = useMemo(() => {
    return (
      savingsTypes.find((type) => type.code.toUpperCase() === "WAJIB")?.standardAmount ||
      50_000
    );
  }, [savingsTypes]);

  // Helper kalkulasi Simpanan Pokok terbayar dari transaksi store secara reaktif
  const getMemberPaidPokok = (memberId: string | number) => {
    const fromMember = Number(
      anggotaList.find((m) => String(m.id ?? m.id_anggota ?? "") === String(memberId))
        ?.total_simpanan_pokok ??
      anggotaList.find((m) => String(m.id ?? m.id_anggota ?? "") === String(memberId))
        ?.basicSavingsPaid ??
      0
    );

    const fromTransactions = savingsTransactions
      .filter((s: any) => {
        const matchesMember =
          String(s.memberId ?? s.id_anggota ?? "") === String(memberId);
        if (!matchesMember) return false;

        const isDiterima = s.status === "diterima" || s.status === "CONFIRMED";
        if (!isDiterima) return false;

        const typeCode = String(
          s.simpanan?.jenis_simpanan?.kode ||
          s.simpanan?.jenisSimpanan?.kode ||
          s.tipe ||
          s.type ||
          s.jenis_simpanan ||
          ""
        ).toUpperCase();
        return typeCode === "POKOK" || Number(s.id_jenis_simpanan) === 1;
      })
      .reduce((sum: number, s: any) => {
        const amt = Number(s.amount || s.nominal || 0);
        return s.jenis_transaksi === "tarik" ? sum - amt : sum + amt;
      }, 0);

    return Math.max(fromMember, fromTransactions);
  };

  // Helper kalkulasi Simpanan Pokok yang sedang dalam antrean verifikasi (menunggu)
  const getMemberPendingPokok = (memberId: string | number) => {
    return savingsTransactions
      .filter((s: any) => {
        const matchesMember =
          String(s.memberId ?? s.id_anggota ?? "") === String(memberId);
        if (!matchesMember) return false;

        const isPending = s.status === "menunggu" || s.status === "PENDING";
        if (!isPending) return false;

        const typeCode = String(
          s.simpanan?.jenis_simpanan?.kode ||
          s.simpanan?.jenisSimpanan?.kode ||
          s.tipe ||
          s.type ||
          s.jenis_simpanan ||
          ""
        ).toUpperCase();
        return typeCode === "POKOK" || Number(s.id_jenis_simpanan) === 1;
      })
      .reduce((sum: number, s: any) => {
        const amt = Number(s.amount || s.nominal || 0);
        return sum + amt;
      }, 0);
  };

  // Filter anggota yang memenuhi syarat
  const eligibleAnggota = useMemo(() => {
    if (depositKind.toUpperCase() === "POKOK" && transactionKind === "setor") {
      return anggotaList.filter((member) => {
        const mId = String(member.id ?? member.id_anggota ?? "");
        const status = String(
          member.status_keanggotaan ?? member.status ?? ""
        ).toLowerCase();
        const isWaitingSp = status === "menunggu_sp" || member.status === "PAYMENT_PENDING";
        const isActive = status === "aktif" || member.status === "ACTIVE";
        if (!isWaitingSp && !isActive) return false;

        const paidSp = getMemberPaidPokok(mId);
        const pendingSp = getMemberPendingPokok(mId);
        return (paidSp + pendingSp) < targetSp;
      });
    }
    return anggotaList.filter((member) => {
      const status = String(
        member.status_keanggotaan ?? member.status ?? ""
      ).toLowerCase();
      return status === "aktif" || member.status === "ACTIVE";
    });
  }, [anggotaList, depositKind, transactionKind, targetSp, savingsTransactions]);

  // ID Anggota terpilih
  const currentAnggotaId = useMemo(() => {
    if (selectedAnggotaId) return selectedAnggotaId;
    return String(eligibleAnggota[0]?.id ?? eligibleAnggota[0]?.id_anggota ?? "");
  }, [selectedAnggotaId, eligibleAnggota]);

  // Perhitungan Sisa Simpanan Pokok untuk anggota terpilih secara reaktif
  const paidPokok = useMemo(() => {
    if (!currentAnggotaId) return 0;
    return getMemberPaidPokok(currentAnggotaId);
  }, [currentAnggotaId, anggotaList, savingsTransactions]);

  const pendingPokok = useMemo(() => {
    if (!currentAnggotaId) return 0;
    return getMemberPendingPokok(currentAnggotaId);
  }, [currentAnggotaId, savingsTransactions]);

  const maxAllowedPokok = Math.max(0, targetSp - (paidPokok + pendingPokok));
  const remainingPokok = Math.max(0, targetSp - paidPokok);

  const isPokokSetor = depositKind.toUpperCase() === "POKOK" && transactionKind === "setor";

  // Saldo bersih yang tersedia untuk ditarik bagi anggota & jenis simpanan terpilih
  const selectedMemberAvailableBalance = useMemo(() => {
    if (!currentAnggotaId || !depositKind) return 0;
    const targetMid = String(currentAnggotaId);
    let totalSetor = 0;
    let totalTarik = 0;
    savingsTransactions.forEach((s: any) => {
      const sMid = String(s.memberId ?? s.id_anggota ?? "");
      if (sMid !== targetMid) return;
      const typeCode = String(
        s.simpanan?.jenis_simpanan?.kode ||
        s.simpanan?.jenisSimpanan?.kode ||
        s.tipe ||
        s.type ||
        s.jenis_simpanan ||
        ""
      ).toUpperCase();
      if (typeCode !== depositKind.toUpperCase()) return;
      const status = String(s.status || "").toLowerCase();
      const amt = Number(s.amount || s.nominal || 0);
      const isTarik = String(s.jenis_transaksi || s.transactionType || "setor").toLowerCase() === "tarik";
      if (status === "diterima" || status === "confirmed") {
        if (isTarik) totalTarik += amt;
        else totalSetor += amt;
      } else if ((status === "menunggu" || status === "pending") && isTarik) {
        totalTarik += amt;
      }
    });
    return Math.max(0, totalSetor - totalTarik);
  }, [currentAnggotaId, depositKind, savingsTransactions]);

  // Auto-adjust customAmount saat jenis simpanan atau anggota berubah
  useEffect(() => {
    if (isOpen) {
      if (isPokokSetor) {
        if (maxAllowedPokok > 0) {
          setCustomAmount(Math.min(100_000, maxAllowedPokok));
        } else {
          setCustomAmount(0);
        }
      } else if (depositKind.toUpperCase() === "WAJIB") {
        setCustomAmount(monthlySavingsAmount);
      }
    }
  }, [isOpen, depositKind, transactionKind, currentAnggotaId, isPokokSetor, maxAllowedPokok, monthlySavingsAmount]);

  const selectedTypeObj = useMemo(
    () =>
      savingsTypes.find(
        (t) =>
          t.code.toUpperCase() === depositKind.toUpperCase() ||
          t.id === depositKind
      ),
    [savingsTypes, depositKind]
  );

  const handleSubmit = async () => {
    if (!currentAnggotaId) {
      onError?.("Mohon pilih anggota terlebih dahulu.");
      return;
    }

    const isWajibSetor =
      depositKind.toUpperCase() === "WAJIB" && transactionKind === "setor";

    if (
      isWajibSetor &&
      (!Number.isInteger(depositMonths) || depositMonths < 1 || depositMonths > 24)
    ) {
      onError?.("Jumlah bulan setoran harus antara 1 dan 24.");
      return;
    }

    const amount = isWajibSetor
      ? depositMonths * monthlySavingsAmount
      : Number(customAmount || 0);

    if (amount <= 0) {
      onError?.("Nominal transaksi harus lebih dari Rp0.");
      return;
    }

    // Validasi khusus Simpanan Pokok: maksimal = sisa simpanan pokok yang harus dibayar (memperhitungkan antrean verifikasi)
    if (isPokokSetor) {
      if (maxAllowedPokok <= 0) {
        onError?.("Kewajiban Simpanan Pokok anggota ini sudah terpenuhi atau sedang dalam antrean verifikasi.");
        return;
      }
      const minSpRequired = paidPokok === 0
        ? Math.min(100_000, maxAllowedPokok)
        : Math.min(5_000, maxAllowedPokok);

      if (amount < minSpRequired) {
        onError?.(`Minimal setoran Simpanan Pokok adalah Rp${formatCurrency(minSpRequired)}.`);
        return;
      }
      if (amount > maxAllowedPokok) {
        onError?.(`Nominal setoran Simpanan Pokok melebihi batas maksimal sisa (Maksimal Rp${formatCurrency(maxAllowedPokok)}).`);
        return;
      }
    }

    // Validasi penarikan simpanan: saldo mencukupi
    if (transactionKind === "tarik" && amount > selectedMemberAvailableBalance) {
      onError?.(
        `Nominal penarikan (Rp${formatCurrency(amount)}) melebihi saldo yang tersedia untuk ditarik (Rp${formatCurrency(selectedMemberAvailableBalance)}).`
      );
      return;
    }

    // Pembulatan ke kelipatan Rp 500 perak jika ada pecahan
    const roundedAmount = Math.round(amount / 500) * 500;

    setIsSubmitting(true);
    try {
      await dispatch(
        createSimpananTransaksi({
          memberId: currentAnggotaId,
          type: depositKind,
          id_jenis_simpanan: selectedTypeObj?.id
            ? Number(selectedTypeObj.id)
            : undefined,
          jenis_transaksi: transactionKind,
          amount: roundedAmount,
          transactionDate: new Date().toISOString().slice(0, 10),
          method: depositMethod,
          id_akun_kas_bank: selectedCashAccountId
            ? Number(selectedCashAccountId)
            : undefined,
          cashAccountId: selectedCashAccountId
            ? Number(selectedCashAccountId)
            : undefined,
          status: "diterima",
          notes: `${transactionKind === "tarik" ? "Penarikan" : "Setoran"
            } manual pengurus (${selectedTypeObj?.name || depositKind}) via ${depositMethod}`,
        })
      ).unwrap();

      void dispatch(fetchSimpanan());
      void dispatch(fetchAnggota());

      onClose();

      onSuccess?.(
        isPokokSetor
          ? "Simpanan Pokok berhasil dicatat (Otomatis Diterima) & status keanggotaan diperbarui."
          : `${transactionKind === "tarik" ? "Penarikan" : "Setoran"
          } ${selectedTypeObj?.name || depositKind} berhasil dicatat dan langsung diterima.`
      );
    } catch (error: unknown) {
      onError?.(
        error instanceof Error ? error.message : "Transaksi simpanan gagal dicatat."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Transaksi Simpanan Manual (Offline)"
      subtitle="Oleh Pengurus Koperasi — Otomatis Diterima & Dibukukan ke Kas/Bank"
    >
      <div className="space-y-4 text-xs">
        {/* Arah Transaksi */}
        <div>
          <label className="block font-semibold text-[#17211C] mb-1">
            Arah Transaksi:
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTransactionKind("setor")}
              className={`py-2 px-3 rounded-xl font-bold border cursor-pointer transition-all ${transactionKind === "setor"
                ? "border-[#09A46E] bg-emerald-50 text-[#09A46E]"
                : "border-[#DCE3DE] text-[#526158] hover:bg-stone-50"
                }`}
            >
              + Setoran (Uang Masuk)
            </button>
            <button
              type="button"
              onClick={() => {
                setTransactionKind("tarik");
                if (depositKind.toUpperCase() === "POKOK" || depositKind.toUpperCase() === "WAJIB") {
                  const fallbackType = savingsTypes.find(
                    (t) => t.code.toUpperCase() !== "POKOK" && t.code.toUpperCase() !== "WAJIB"
                  );
                  if (fallbackType) {
                    setDepositKind(fallbackType.code);
                  }
                }
              }}
              className={`py-2 px-3 rounded-xl font-bold border cursor-pointer transition-all ${transactionKind === "tarik"
                ? "border-rose-600 bg-rose-50 text-rose-700"
                : "border-[#DCE3DE] text-[#526158] hover:bg-stone-50"
                }`}
            >
              - Penarikan (Uang Keluar)
            </button>
          </div>
        </div>

        {/* Pilih Jenis Simpanan */}
        <div>
          <label className="block font-semibold text-[#17211C] mb-1">
            Jenis Simpanan:
          </label>
          <select
            value={depositKind}
            onChange={(event) => {
              const code = event.target.value;
              setDepositKind(code);
              setSelectedAnggotaId("");
              const matched = savingsTypes.find(
                (t) => t.code.toUpperCase() === code.toUpperCase()
              );
              if (code.toUpperCase() === "POKOK") {
                setCustomAmount(100_000);
              } else if (matched && matched.standardAmount > 0) {
                setCustomAmount(matched.standardAmount);
              }
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] text-sm font-medium focus:outline-none focus:border-[#09A46E] bg-[#F8FAF7]"
          >
            {(transactionKind === "tarik"
              ? savingsTypes.filter((t) => t.code.toUpperCase() !== "POKOK" && t.code.toUpperCase() !== "WAJIB")
              : savingsTypes
            ).map((type) => (
              <option key={type.id} value={type.code}>
                {type.name} ({type.code})
                {type.standardAmount > 0
                  ? ` — Rp${formatCurrency(type.standardAmount)}`
                  : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Khusus Penarikan: Informasi Saldo Tersedia untuk Ditarik */}
        {transactionKind === "tarik" && (
          <div className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200 text-xs text-[#17211C] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-rose-900">Saldo Bersih Tersedia untuk Ditarik:</span>
              <span className="font-extrabold text-sm font-mono text-rose-800">
                Rp{formatCurrency(selectedMemberAvailableBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-rose-700">
              <span>(Setelah dikurangi antrean verifikasi tarik)</span>
              {selectedMemberAvailableBalance > 0 && (
                <button
                  type="button"
                  onClick={() => setCustomAmount(selectedMemberAvailableBalance)}
                  className="font-bold underline cursor-pointer hover:text-rose-900"
                >
                  Set Maksimal Saldo
                </button>
              )}
            </div>
          </div>
        )}

        {/* Pilih Anggota */}
        <div>
          <label className="block font-semibold text-[#17211C] mb-1">
            Pilih Anggota:
          </label>
          <select
            value={currentAnggotaId}
            onChange={(event) => setSelectedAnggotaId(event.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] text-sm font-medium focus:outline-none focus:border-[#09A46E] bg-[#F8FAF7]"
          >
            {eligibleAnggota.length === 0 && (
              <option value="">Tidak ada anggota yang memenuhi syarat</option>
            )}
            {eligibleAnggota.map((member) => {
              const memberId = String(member.id ?? member.id_anggota ?? "");
              const memberName =
                member.fullName ?? member.nama_lengkap ?? `Anggota #${memberId}`;
              const memberNumber =
                member.memberNumber ?? member.nomor_anggota ?? "";
              const rawStatus = String(
                member.status_keanggotaan ?? member.status ?? ""
              ).toLowerCase();
              const isWaitingSp =
                rawStatus === "menunggu_sp" || member.status === "PAYMENT_PENDING";

              return (
                <option key={memberId} value={memberId}>
                  {memberName}
                  {memberNumber ? ` (${memberNumber})` : ""}
                  {isWaitingSp ? " — Menunggu SP Awal" : ""}
                </option>
              );
            })}
          </select>
        </div>

        {/* Khusus Penarikan: Informasi Saldo Tersedia untuk Ditarik */}
        {transactionKind === "tarik" && (
          <div className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200 text-xs text-[#17211C] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-rose-900">Saldo Bersih Tersedia untuk Ditarik:</span>
              <span className="font-extrabold text-sm font-mono text-rose-800">
                Rp{formatCurrency(selectedMemberAvailableBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-rose-700">
              <span>(Setelah dikurangi antrean verifikasi tarik)</span>
              {selectedMemberAvailableBalance > 0 && (
                <button
                  type="button"
                  onClick={() => setCustomAmount(selectedMemberAvailableBalance)}
                  className="font-bold underline cursor-pointer hover:text-rose-900"
                >
                  Set Maksimal Saldo
                </button>
              )}
            </div>
          </div>
        )}

        {/* Khusus Simpanan Pokok: Informasi & Pembatasan Maksimal Sisa Kewajiban */}
        {isPokokSetor && (
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs text-[#17211C] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#064E3B]">Kewajiban Simpanan Pokok:</span>
              <span className="font-bold text-xs text-stone-700">
                Terbayar Rp{formatCurrency(paidPokok)} / Rp{formatCurrency(targetSp)}
              </span>
            </div>

            {pendingPokok > 0 && (
              <div className="flex items-center justify-between text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                <span>Sedang dalam antrean verifikasi:</span>
                <span className="font-bold font-mono">Rp{formatCurrency(pendingPokok)}</span>
              </div>
            )}

            {maxAllowedPokok <= 0 ? (
              <div className="p-2.5 rounded-lg bg-emerald-100 text-[#064E3B] font-bold text-center border border-emerald-300">
                {remainingPokok <= 0
                  ? `✓ Simpanan Pokok anggota ini sudah lunas penuh (Rp${formatCurrency(targetSp)}).`
                  : `✓ Simpanan Pokok sebesar Rp${formatCurrency(targetSp)} sudah terpenuhi termasuk antrean verifikasi.`}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-semibold text-[#17211C]">
                    Nominal Setoran Pokok (Maksimal Rp{formatCurrency(maxAllowedPokok)}):
                  </label>
                  <button
                    type="button"
                    onClick={() => setCustomAmount(maxAllowedPokok)}
                    className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
                  >
                    Set Maksimal Sisa (Rp{formatCurrency(maxAllowedPokok)})
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-sm font-bold text-[#7A857F]">
                    Rp
                  </span>
                  <input
                    type="number"
                    min={paidPokok === 0 ? Math.min(100_000, maxAllowedPokok) : Math.min(5_000, maxAllowedPokok)}
                    max={maxAllowedPokok}
                    step={500}
                    value={customAmount || ""}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCustomAmount(Math.min(maxAllowedPokok, Math.max(0, val)));
                    }}
                    className="w-full pl-10 pr-3 py-2 rounded-xl border border-emerald-300 bg-white text-sm font-bold tabular-nums text-[#064E3B] focus:outline-none focus:border-[#09A46E]"
                    required
                  />
                </div>
                <div className="flex justify-between text-[11px] text-[#526158] mt-1">
                  <span>Sisa simpanan yang dapat disetor sekarang:</span>
                  <strong className="text-emerald-800 font-mono">
                    Rp{formatCurrency(maxAllowedPokok)}
                  </strong>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Jumlah Bulan (Khusus WAJIB Setor) */}
        {depositKind.toUpperCase() === "WAJIB" && transactionKind === "setor" && (
          <>
            <div>
              <label className="block font-semibold text-[#17211C] mb-1">
                Jumlah Bulan Setoran:
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 3, 6, 12].map((month) => (
                  <button
                    key={month}
                    type="button"
                    onClick={() => setDepositMonths(month)}
                    className={`py-2 px-3 rounded-xl font-medium border cursor-pointer transition-all ${depositMonths === month
                      ? "border-[#09A46E] bg-emerald-50 text-[#09A46E] font-bold shadow-xs"
                      : "border-[#DCE3DE] text-[#526158] hover:bg-stone-50"
                      }`}
                  >
                    {month} Bulan
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1">
              <div className="flex justify-between">
                <span>Nominal per bulan:</span>
                <span className="tabular-nums">
                  Rp{formatCurrency(monthlySavingsAmount)}
                </span>
              </div>
              <div className="border-t border-[#DCE3DE] pt-1.5 flex justify-between font-bold text-sm text-[#17211C]">
                <span>Total Setoran:</span>
                <span className="text-[#09A46E] tabular-nums">
                  Rp{formatCurrency(depositMonths * monthlySavingsAmount)}
                </span>
              </div>
            </div>
          </>
        )}

        {/* Nominal Bebas untuk jenis selain Pokok Setor dan Wajib Setor */}
        {!isPokokSetor &&
          !(depositKind.toUpperCase() === "WAJIB" && transactionKind === "setor") && (
            <div>
              <label className="block font-semibold text-[#17211C] mb-1">
                Nominal {transactionKind === "tarik" ? "Penarikan" : "Setoran"} (Rp):
              </label>
              <input
                type="number"
                min={10000}
                step={10000}
                value={customAmount}
                onChange={(e) => setCustomAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] text-sm font-medium focus:outline-none focus:border-[#09A46E] bg-[#F8FAF7]"
              />
            </div>
          )}

        {/* Metode & Akun Kas/Bank */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#17211C] mb-1">
              Metode Pembayaran:
            </label>
            <select
              value={depositMethod}
              onChange={(e) =>
                setDepositMethod(e.target.value as "TUNAI" | "TRANSFER" | "QRIS")
              }
              className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] text-sm font-medium focus:outline-none focus:border-[#09A46E] bg-[#F8FAF7]"
            >
              <option value="TUNAI">Tunai (Kas Kantor)</option>
              <option value="TRANSFER">Transfer Bank</option>
              <option value="QRIS">QRIS</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#17211C] mb-1">
              {transactionKind === "tarik"
                ? "Akun Kas/Bank Asal:"
                : "Akun Kas/Bank Tujuan:"}
            </label>
            <select
              value={selectedCashAccountId}
              onChange={(e) => setSelectedCashAccountId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] text-sm font-medium focus:outline-none focus:border-[#09A46E] bg-[#F8FAF7]"
            >
              <option value="">Otomatis (Sesuai Metode)</option>
              {activeCashAccounts.map((acc: any) => (
                <option
                  key={acc.id_akun_kas_bank}
                  value={String(acc.id_akun_kas_bank)}
                >
                  {acc.nama_akun || acc.nama || acc.kode} ({acc.jenis})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F3EF]">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </Button>

          <Button
            variant="primary"
            size="sm"
            disabled={
              !currentAnggotaId ||
              isSubmitting ||
              (isPokokSetor && remainingPokok <= 0)
            }
            loading={isSubmitting}
            loadingText="Menyimpan..."
            onClick={() => void handleSubmit()}
          >
            Simpan & Terima Langsung
          </Button>
        </div>
      </div>
    </Modal>
  );
};
