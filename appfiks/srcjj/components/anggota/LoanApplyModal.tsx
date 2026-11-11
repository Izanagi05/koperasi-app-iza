import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { applyForPinjaman } from "@/store/slices/pinjamanSlice";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, FormError, MoneyInput, TextArea } from "@/components/common/Field";
import { calculateMonthlyInstallment, calculateTotalAdminFees, calculateTotalPeriods } from "@/services/loanCalculator";
import { rp } from "@/utils/format";

/** Form pengajuan pinjaman anggota (memakai aturan & kalkulator yang sama dengan halaman pinjaman). */
export default function PinjamanApplyModal({ isOpen, onClose, onSubmitted }: { isOpen: boolean; onClose: () => void; onSubmitted?: () => void }) {
  const dispatch = useAppDispatch();
  const currentPengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const [amount, setAmount] = useState(5_000_000);
  const [tenor, setTenor] = useState(6);
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState("");

  const monthly = calculateMonthlyInstallment(amount, tenor);
  const fees = calculateTotalAdminFees(tenor);

  const submit = async () => {
    if (amount < COOPERATIVE_RULES.MIN_LOAN_AMOUNT || amount > COOPERATIVE_RULES.MAX_LOAN_AMOUNT) return setError(`Nominal harus ${rp(COOPERATIVE_RULES.MIN_LOAN_AMOUNT)} – ${rp(COOPERATIVE_RULES.MAX_LOAN_AMOUNT)}.`);
    if (!purpose.trim()) return setError("Keperluan wajib diisi.");
    if (!currentPengguna.memberId) {
      return setError("Profil anggota belum terhubung ke akun yang sedang login.");
    }
    try {
      await dispatch(
        applyForPinjaman({
          principalAmount: amount,
          tenorMonths: tenor,
          purpose,
          memberId: currentPengguna.memberId,
        })
      ).unwrap();
      setPurpose("");
      setError("");
      onSubmitted?.();
      onClose();
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Pengajuan pinjaman gagal dikirim.",
      );
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Ajukan Pinjaman" subtitle="Simulasi dihitung otomatis. Persetujuan mengikuti alur koperasi." maxWidth="md">
      <div className="space-y-4 text-xs">
        <Field label="Nominal Pinjaman" hint={`Batas ${rp(COOPERATIVE_RULES.MIN_LOAN_AMOUNT)} – ${rp(COOPERATIVE_RULES.MAX_LOAN_AMOUNT)}`}><MoneyInput value={amount} onChange={setAmount} /></Field>
        <Field label="Tenor">
          <div className="grid grid-cols-4 gap-2">{COOPERATIVE_RULES.AVAILABLE_TENORS.map((t) => (<button key={t} type="button" onClick={() => setTenor(t)} className={`py-2 rounded-xl text-xs border cursor-pointer ${tenor === t ? "border-[#09A46E] bg-emerald-50 text-[#09A46E] font-bold" : "border-[#DCE3DE] text-[#526158] hover:bg-stone-50"}`}>{t} Bulan</button>))}</div>
        </Field>
        <Field label="Keperluan"><TextArea value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Contoh: modal usaha..." /></Field>
        <div className="p-3.5 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1.5">
          <div className="flex justify-between"><span>Angsuran pokok / bulan</span><b>{rp(monthly)}</b></div>
          <div className="flex justify-between"><span>Periode ({calculateTotalPeriods(tenor)} x {rp(COOPERATIVE_RULES.LOAN_ADMIN_FEE)})</span><b>{rp(fees)}</b></div>
          <div className="flex justify-between border-t border-[#DCE3DE] pt-1.5 text-sm"><span className="font-bold">Total pengembalian</span><b>{rp(amount + fees)}</b></div>
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={onClose}>Batal</Button><Button size="sm" onClick={() => void submit()}>Kirim Pengajuan</Button></div>
      </div>
    </Modal>
  );
}
