import { useModules } from "@/context/ModulesContext";
import { fmtDate } from "@/utils/format";

const LABEL: Record<string, string> = { PENDING_VERIFICATION: "Menunggu verifikasi berkas", PAYMENT_PENDING: "Menunggu simpanan pokok", ACTIVE: "Anggota aktif", INACTIVE: "Nonaktif" };

export default function MemberTimeline({ memberId }: { memberId: string }) {
  const { master } = useModules();
  const items = master.statusHistory.filter((h) => h.memberId === memberId).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (items.length === 0) return <p className="text-xs text-[#526158]">Belum ada riwayat status.</p>;
  return (
    <div className="space-y-4">
      {items.map((h, i) => (
        <div key={h.id} className="flex gap-3">
          <div className="flex flex-col items-center"><span className={`w-2.5 h-2.5 rounded-full mt-1 ${i === 0 ? "bg-[#0B6B4F]" : "bg-stone-300"}`} />{i < items.length - 1 && <span className="flex-1 w-px bg-stone-200" />}</div>
          <div className="text-xs pb-2"><div className="font-semibold text-[#17211C]">{LABEL[h.nextStatus] ?? h.nextStatus}</div><div className="text-[#7A857F]">{fmtDate(h.createdAt)} • {h.changedBy}</div>{h.reason && <div className="text-[#526158] mt-0.5">{h.reason}</div>}</div>
        </div>
      ))}
    </div>
  );
}
