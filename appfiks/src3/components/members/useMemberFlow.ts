import { useApp } from "@/context/AppContext";
import { useModules } from "@/context/ModulesContext";

/**
 * Alur keanggotaan: verifikasi berkas fisik (sekretaris) → pembayaran simpanan pokok (bendahara) → aktif.
 * Memakai aksi useApp yang sudah ada dan menambahkan catatan verifikasi + riwayat status.
 */
export function useMemberFlow() {
  const { members, verifyMemberPhysical, paySimpananPokok } = useApp();
  const { master, ops, can } = useModules();

  const docsOf = (memberId: string) => master.memberDocuments.filter((d) => d.memberId === memberId);

  const verify = (memberId: string): string | undefined => {
    const m = members.find((x) => x.id === memberId);
    if (!m) return "Anggota tidak ditemukan.";
    if (m.status !== "PENDING_VERIFICATION") return "Anggota tidak dalam status menunggu verifikasi.";
    const r = ops.master.recordVerification(memberId, "APPROVED");
    if (!r.ok) return r.message;
    verifyMemberPhysical(memberId);
    ops.master.addStatusHistory(memberId, m.status, "PAYMENT_PENDING", "Berkas fisik terverifikasi; menunggu simpanan pokok");
    return undefined;
  };

  const activate = (memberId: string): string | undefined => {
    const m = members.find((x) => x.id === memberId);
    if (!m) return "Anggota tidak ditemukan.";
    if (m.status !== "PAYMENT_PENDING") return "Anggota belum diverifikasi atau sudah aktif.";
    paySimpananPokok(memberId);
    ops.master.addStatusHistory(memberId, m.status, "ACTIVE", "Simpanan pokok dibayar; anggota diaktifkan");
    return undefined;
  };

  return { members, docsOf, verify, activate, canVerify: can("members.verify"), canReceiveCash: can("savings.create"), ops, master };
}
