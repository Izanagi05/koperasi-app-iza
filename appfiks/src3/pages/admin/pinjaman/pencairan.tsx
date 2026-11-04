import { useApp } from "@/context/AppContext";
import LoanQueueView from "@/components/loans/LoanQueueView";

export default function AdminPinjamanPencairanPage() {
  const { disburseLoan } = useApp();
  return <LoanQueueView title="Pencairan Pinjaman" description="Bendahara mencairkan dana: kas berkurang, piutang bertambah, jadwal angsuran aktif. Pencairan bukan beban usaha." statuses={["APPROVED"]} action={{ label: "Cairkan", permission: "loans.disburse", confirm: "Kas koperasi berkurang sebesar pokok pinjaman.", run: disburseLoan }} />;
}
