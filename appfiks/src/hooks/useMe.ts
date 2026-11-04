import { useApp } from "@/context/AppContext";
import { useAppSelector } from "@/store/hooks";

/** Profil anggota/calon yang sedang login + ringkasan simpanan & pinjaman miliknya. */
export function useMe() {
  const { currentPengguna, anggota, simpanan, getAnggotaSimpananSummary } = useApp();
  const pinjamanSaya = useAppSelector((state) => state.pinjaman.myItems);
  const me = anggota.find((m) => m.id === currentPengguna.memberId || m.userId === currentPengguna.id);
  const mySavings = me ? simpanan.filter((s) => s.memberId === me.id).slice().sort((a, b) => b.transactionDate.localeCompare(a.transactionDate)) : [];
  const myLoans = pinjamanSaya;
  return {
    user: currentPengguna,
    pengguna: currentPengguna,
    me,
    summary: me ? getAnggotaSimpananSummary(me.id) : { pokok: 0, wajib: 0, total: 0 },
    mySimpanan: mySavings,
    myPinjaman: myLoans,
    mySavings,
    myLoans,
  };
}
