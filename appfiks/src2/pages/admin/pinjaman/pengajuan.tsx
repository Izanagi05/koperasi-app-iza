import { useAppDispatch } from "@/store/hooks";
import { reviewPinjamanApplication } from "@/store/slices/pinjamanSlice";
import PinjamanQueueView from "@/components/loans/LoanQueueView";

export default function AdminPinjamanPengajuanPage() {
  const dispatch = useAppDispatch();
  return <PinjamanQueueView title="Pengajuan Pinjaman" description="Sekretaris memeriksa kelengkapan administrasi dan kelayakan pengajuan, lalu meneruskannya ke persetujuan." statuses={["SUBMITTED"]} action={{ label: "Tinjau", permission: "loans.review", confirm: "Pengajuan dilanjutkan ke tahap persetujuan.", run: (pinjamanId) => dispatch(reviewPinjamanApplication({ loanId: pinjamanId })).unwrap() }} />;
}
