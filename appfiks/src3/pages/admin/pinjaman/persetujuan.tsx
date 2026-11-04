import { useApp } from "@/context/AppContext";
import LoanQueueView from "@/components/loans/LoanQueueView";

export default function AdminPinjamanPersetujuanPage() {
  const { approveLoan } = useApp();
  return <LoanQueueView title="Persetujuan Pinjaman" description="Pinjaman yang sudah ditinjau menunggu keputusan pihak berwenang. Kewenangan akhir mengikuti keputusan koperasi (masih perlu dikonfirmasi)." statuses={["UNDER_REVIEW"]} action={{ label: "Setujui", permission: "loans.approve", confirm: "Pinjaman disetujui dan masuk antrean pencairan.", run: approveLoan }} />;
}
