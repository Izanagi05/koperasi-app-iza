import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { buildTrialBalance } from "@/services/accountingEngine";
import { FinancialReportsSkeleton } from "@/components/ui/Skeleton";
import { rp, fmtDate } from "@/utils/format";

export default function AdminAkuntansiIndexPage() {
  const { akuntansi } = useModules();
  const isLoading =
    akuntansi.loadingPeriods ||
    akuntansi.loadingAccounts ||
    akuntansi.loadingJournals;

  if (
    isLoading &&
    akuntansi.accounts.length === 0 &&
    akuntansi.journals.length === 0
  ) {
    return <FinancialReportsSkeleton />;
  }

  const safePeriods = Array.isArray(akuntansi.periods) ? akuntansi.periods : [];
  const safeJournals = Array.isArray(akuntansi.journals) ? akuntansi.journals : [];
  const safeAccounts = Array.isArray(akuntansi.accounts) ? akuntansi.accounts : [];

  const open = safePeriods.find((p) => p.status === "OPEN");
  const posted = safeJournals.filter((j) => j.status === "POSTED");
  const drafts = safeJournals.filter((j) => j.status === "DRAFT");
  const tb = buildTrialBalance(safeAccounts, safeJournals, open?.endDate ?? new Date().toISOString().slice(0, 10));
  const recent = posted.slice(-6).reverse();

  const links = [
    { to: ROUTES.admin.akuntansi.akun, title: "Bagan Akun", desc: `${safeAccounts.length} akun terdaftar` },
    { to: ROUTES.admin.akuntansi.periode, title: "Periode Akuntansi", desc: "Buka, tutup, dan kunci tahun buku" },
    { to: ROUTES.admin.akuntansi.saldoAwal, title: "Saldo Awal", desc: "Posisi awal tahun buku" },
    { to: ROUTES.admin.akuntansi.jurnal.root, title: "Jurnal Umum", desc: `${posted.length} diposting • ${drafts.length} draf` },
    { to: ROUTES.admin.akuntansi.neracaSaldo, title: "Neraca Saldo", desc: "Cek keseimbangan debit-kredit" },
    { to: ROUTES.admin.laporan.root, title: "Laporan Keuangan", desc: "PHU, Neraca, Arus Kas" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Akuntansi" description="Buku besar koperasi. Semua laporan (PHU, neraca, arus kas, SHU) dihitung dari jurnal yang sudah diposting." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Periode Terbuka" value={open?.name ?? "-"} subValue={open ? `${fmtDate(open.startDate)} – ${fmtDate(open.endDate)}` : "Belum ada periode terbuka"} />
        <StatCard label="Jurnal Diposting" value={posted.length} subValue={`${drafts.length} draf menunggu`} />
        <StatCard label="Total Debit" value={rp(tb.totalDebit)} />
        <StatCard label="Keseimbangan" value={tb.totalDebit === tb.totalCredit ? "Seimbang" : "Selisih"} subValue={rp(tb.totalDebit - tb.totalCredit)} variant={tb.totalDebit === tb.totalCredit ? "highlight" : "default"} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="bg-white rounded-2xl p-5 border border-[#DCE3DE] shadow-xs hover:border-[#09A46E]/50 hover:shadow-md transition-all">
            <div className="font-bold text-sm text-[#17211C]">{l.title}</div>
            <div className="text-xs text-[#526158] mt-1">{l.desc}</div>
          </Link>
        ))}
      </div>

      <Card title="Jurnal Terakhir Diposting">
        <div className="divide-y divide-[#F0F3EF]">
          {recent.map((j) => (
            <Link key={j.id} to={ROUTES.admin.akuntansi.jurnal.detail.replace(":id", j.id)} className="flex items-center justify-between py-2.5 text-xs hover:bg-[#F8FAF7] px-1 rounded-lg">
              <div>
                <span className="font-mono font-semibold text-[#09A46E]">{j.number}</span>
                <span className="ml-2 text-[#17211C]">{j.description}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular-nums font-semibold">{rp(j.totalDebit)}</span>
                <StatusBadge status={j.status} />
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
