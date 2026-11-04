import { useApp } from "@/context/AppContext";

/** Profil anggota/calon yang sedang login + ringkasan simpanan & pinjaman miliknya. */
export function useMe() {
  const { currentUser, members, savings, loans, getMemberSavingsSummary } = useApp();
  const me = members.find((m) => m.id === currentUser.memberId || m.userId === currentUser.id);
  return {
    user: currentUser,
    me,
    summary: me ? getMemberSavingsSummary(me.id) : { pokok: 0, wajib: 0, total: 0 },
    mySavings: me ? savings.filter((s) => s.memberId === me.id).slice().sort((a, b) => b.transactionDate.localeCompare(a.transactionDate)) : [],
    myLoans: me ? loans.filter((l) => l.memberId === me.id) : [],
  };
}
