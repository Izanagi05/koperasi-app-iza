import { Link } from "react-router-dom";
import { Card } from "@/components/common/PageHeader";
import { useAppSelector } from "@/store/hooks";
import { fmtDate } from "@/utils/format";

export type TodoItem = { label: string; count: number; to: string; hint?: string };

/** Daftar tugas yang butuh tindakan; item dengan jumlah 0 ditampilkan redup. */
export function TodoCard({ title = "Perlu Tindakan", items }: { title?: string; items: TodoItem[] }) {
  return (
    <Card title={title}>
      <div className="divide-y divide-[#F0F3EF]">
        {items.map((i) => (
          <Link key={i.label} to={i.to} className={`flex items-center justify-between py-2.5 px-1 rounded-lg hover:bg-[#F8FAF7] ${i.count === 0 ? "opacity-50" : ""}`}>
            <div className="text-xs"><div className="font-semibold text-[#17211C]">{i.label}</div>{i.hint && <div className="text-[#7A857F]">{i.hint}</div>}</div>
            <span className={`min-w-7 text-center text-xs font-bold px-2 py-1 rounded-full ${i.count > 0 ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-500"}`}>{i.count}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}

export function RecentLogAudit({ limit = 6 }: { limit?: number }) {
  const logs = useAppSelector((s) => s.logAudit.records)?.slice(0, limit);
  return (
    <Card title="Aktivitas Terakhir">
      {logs?.length === 0 ? <p className="text-xs text-[#526158]">Belum ada aktivitas.</p> : (
        <div className="space-y-2.5">{logs?.map((l) => (<div key={l.id} className="text-xs"><div className="text-[#17211C] font-medium">{l.action} • {l.tableName ?? l.module}</div><div className="text-[#7A857F]">{l.userId ?? "Petugas tidak diketahui"} • {l.module} • {fmtDate(l.createdAt)}</div></div>))}</div>
      )}
    </Card>
  );
}
