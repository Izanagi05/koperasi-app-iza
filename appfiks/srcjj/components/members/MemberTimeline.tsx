import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAnggotaStatusHistory } from "@/store/slices/anggotaSlice";
import { fmtDate } from "@/utils/format";

const LABEL: Record<string, string> = { PENDING_VERIFICATION: "Menunggu verifikasi berkas", PAYMENT_PENDING: "Menunggu simpanan pokok", ACTIVE: "Anggota aktif", INACTIVE: "Nonaktif" };

export default function AnggotaTimeline({ anggotaId }: { anggotaId: string }) {
  const dispatch = useAppDispatch();
  const items = useAppSelector(
    (state) => state.anggota.statusHistoryByMemberId[anggotaId] ?? [],
  );
  const loading = useAppSelector((state) => state.anggota.loadingStatusHistory);
  const error = useAppSelector((state) => state.anggota.error);

  useEffect(() => {
    void dispatch(fetchAnggotaStatusHistory(anggotaId));
  }, [dispatch, anggotaId]);

  if (loading && items.length === 0) {
    return <p className="text-xs text-[#526158]">Memuat riwayat status...</p>;
  }
  if (error) {
    return <p role="alert" className="text-xs text-rose-700">Gagal memuat riwayat status: {error}</p>;
  }
  if (items.length === 0) return <p className="text-xs text-[#526158]">Belum ada riwayat status.</p>;
  return (
    <div className="space-y-4">
      {items.map((h, i) => (
        <div key={h.id} className="flex gap-3">
          <div className="flex flex-col items-center"><span className={`w-2.5 h-2.5 rounded-full mt-1 ${i === 0 ? "bg-[#09A46E]" : "bg-stone-300"}`} />{i < items.length - 1 && <span className="flex-1 w-px bg-stone-200" />}</div>
          <div className="text-xs pb-2"><div className="font-semibold text-[#17211C]">{LABEL[h.nextStatus] ?? h.nextStatus}</div><div className="text-[#7A857F]">{fmtDate(h.createdAt)} • {h.changedBy}</div>{h.reason && <div className="text-[#526158] mt-0.5">{h.reason}</div>}</div>
        </div>
      ))}
    </div>
  );
}
