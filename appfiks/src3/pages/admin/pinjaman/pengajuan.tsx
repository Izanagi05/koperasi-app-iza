import { useApp } from "@/context/AppContext";
import LoanQueueView from "@/components/loans/LoanQueueView";

export default function AdminPinjamanPengajuanPage() {
  const { reviewLoan } = useApp();
  return <LoanQueueView title="Pengajuan Pinjaman" description="Sekretaris memeriksa kelengkapan administrasi dan kelayakan pengajuan, lalu meneruskannya ke persetujuan." statuses={["SUBMITTED"]} action={{ label: "Tinjau", permission: "loans.review", confirm: "Pengajuan dilanjutkan ke tahap persetujuan.", run: reviewLoan }} />;
}
