import { useAppDispatch } from "@/store/hooks";
import { disbursePinjaman } from "@/store/slices/pinjamanSlice";
import {
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "@/store/slices/keuanganSlice";
import PinjamanQueueView from "@/components/loans/LoanQueueView";

export default function AdminPinjamanPencairanPage() {
  const dispatch = useAppDispatch();
  const runDisbursement = async (pinjamanId: string) => {
    const pinjaman = await dispatch(
      disbursePinjaman({
        loanId: pinjamanId,
        tanggal_pencairan: new Date().toISOString().slice(0, 10),
        metode_pencairan: "TUNAI",
      } as any),
    ).unwrap();
    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());
    return pinjaman;
  };
  return <PinjamanQueueView title="Pencairan Pinjaman" description="Bendahara mencairkan dana: kas berkurang, piutang bertambah, jadwal angsuran aktif. Pencairan bukan beban usaha." statuses={["APPROVED"]} action={{ label: "Cairkan", permission: "loans.disburse", confirm: "Kas koperasi berkurang sebesar pokok pinjaman.", run: runDisbursement }} />;
}
