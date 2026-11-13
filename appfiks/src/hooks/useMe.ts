import { useAppSelector } from "@/store/hooks";

/** Profil anggota/calon yang sedang login + ringkasan simpanan & pinjaman miliknya. */
export function useMe() {
  const currentPengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const anggotaState = useAppSelector((state) => state.anggota);
  const simpanan = useAppSelector((state) => state.simpanan.allItems);
  const pinjamanSaya = useAppSelector((state) => state.pinjaman.myItems);

  const anggotaList = anggotaState.allItems;
  const me =
    anggotaState.detailMember ||
    anggotaList.find(
      (m) =>
        String(m.id) === String(currentPengguna.memberId) ||
        String(m.userId) === String(currentPengguna.id) ||
        String(m.id_pengguna) === String(currentPengguna.id),
    );

  const mySavings = me
    ? simpanan
        .filter((s) => String(s.memberId) === String(me.id))
        .slice()
        .sort((a, b) => b.transactionDate?.localeCompare(a.transactionDate))
    : [];

  const summary = me
    ? (() => {
        const entries = simpanan.filter((item) => String(item.memberId) === String(me.id));
        const pokok = entries
          .filter((item) => item.type === "POKOK")
          .reduce((sum, item) => sum + item.amount, 0);
        const wajib = entries
          .filter((item) => item.type === "WAJIB")
          .reduce((sum, item) => sum + item.amount, 0);
        return { pokok, wajib, total: pokok + wajib };
      })()
    : { pokok: 0, wajib: 0, total: 0 };

  return {
    user: currentPengguna,
    pengguna: currentPengguna,
    me,
    summary,
    mySimpanan: mySavings,
    myPinjaman: pinjamanSaya,
    mySavings,
    myLoans: pinjamanSaya,
  };
}
