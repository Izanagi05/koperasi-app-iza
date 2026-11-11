import { useAppDispatch } from "@/store/hooks";
import { approvePinjamanApplication } from "@/store/slices/pinjamanSlice";
import PinjamanQueueView from "@/components/loans/LoanQueueView";

export default function AdminPinjamanPersetujuanPage() {
  const dispatch = useAppDispatch();
  return <PinjamanQueueView title="Persetujuan Pinjaman" description="Pinjaman yang sudah ditinjau menunggu keputusan pihak berwenang. Kewenangan akhir mengikuti keputusan koperasi (masih perlu dikonfirmasi)." statuses={["UNDER_REVIEW"]} action={{ label: "Setujui", permission: "loans.approve", confirm: "Pinjaman disetujui dan masuk antrean pencairan.", run: (pinjamanId) => dispatch(approvePinjamanApplication({ loanId: pinjamanId })).unwrap() }} />;
}
