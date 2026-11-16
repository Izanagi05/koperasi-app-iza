import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useShuCalc } from "@/hooks/useShuCalc";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import CalcSelect from "@/components/shu/CalcSelect";
import { FinancialReportsSkeleton } from "@/components/ui/Skeleton";
import { rp } from "@/utils/format";

export default function AdminShuIndexPage() {
  const { shu, calc, period, scheme, recipients, setId } = useShuCalc();
  const safeCalculations = Array.isArray(shu.calculations) ? shu.calculations : [];
  const safePeriods = Array.isArray(shu.periods) ? shu.periods : [];
  const safeAllocations = Array.isArray(shu.allocations) ? shu.allocations : [];
  const safeSchemeComponents = Array.isArray(shu.schemeComponents) ? shu.schemeComponents : [];
  const safeRecipients = Array.isArray(recipients) ? recipients : [];

  if ((shu.loadingCalculations || shu.loadingPeriods) && safeCalculations.length === 0) {
    return <FinancialReportsSkeleton />;
  }
  const anggota = safeRecipients.filter((r) => r.recipientType === "MEMBER");
  const anggotaGross = anggota.reduce((s, r) => s + (r.grossShu ?? 0), 0);
  const topAlloc = calc
    ? safeAllocations
        .filter((a) => String(a.calculationId) === String(calc.id))
        .filter((a) => {
          const c = safeSchemeComponents.find((x) => String(x.id) === String(a.schemeComponentId));
          return c && !c.parentComponentId;
        })
    : [];
  const steps = [
    { to: ROUTES.admin.shu.periode, t: "1. Periode SHU", d: "Buka periode dari tahun buku" },
    { to: ROUTES.admin.shu.skema.root, t: "2. Skema", d: "Persentase & komponen pembagian" },
    { to: ROUTES.admin.shu.perhitungan.root, t: "3. Perhitungan", d: "Hitung, tinjau, setujui" },
    { to: ROUTES.admin.shu.penerima, t: "4. Penerima", d: "Hak bruto per penerima" },
    { to: ROUTES.admin.shu.potongan, t: "5. Potongan", d: "Pajak 10% atas SHU anggota" },
    { to: ROUTES.admin.shu.pembayaran, t: "6. Pembayaran", d: "Bayar penuh / bertahap" },
  ];
  const paidCount = safeRecipients.filter((r) => r.recipientType !== "FUND" && r.paymentStatus === "PAID").length;
  const payable = safeRecipients.filter((r) => r.recipientType !== "FUND").length;

  return (
    <div className="space-y-6">
      <PageHeader title="Sisa Hasil Usaha (SHU)" description="SHU dihitung dari PHU yang bersumber dari jurnal; pembagian mengikuti skema yang disetujui untuk tahun buku tersebut."
        actions={safeCalculations.length > 0 && <CalcSelect calculations={safeCalculations} periods={safePeriods} value={calc?.id} onChange={setId} />} />
      {!calc ? (
        <Card><p className="text-sm text-[#526158]">Belum ada perhitungan SHU. Mulai dari <Link className="text-[#09A46E] font-semibold" to={ROUTES.admin.shu.perhitungan.root}>menu Perhitungan</Link>.</p></Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="SHU Sebelum Pajak" value={rp(calc.operatingSurplusBeforeTax ?? 0)} />
            <StatCard label="Dasar Pembagian" value={rp(calc.distributionBasis ?? 0)} subValue={`pajak/penyesuaian ${rp(calc.taxesAndAdjustments ?? 0)}`} variant="highlight" />
            <StatCard label="Hak Anggota (Bruto)" value={rp(anggotaGross)} subValue={`${anggota.length} anggota`} />
            <StatCard label="Status" value={calc.status ?? "DRAFT"} subValue={`${paidCount}/${payable} penerima lunas`} />
          </div>
          <Card title={`Alokasi SHU ${period?.fiscalYear ?? ""}`} description={`Skema: ${scheme?.name ?? "-"} • selisih alokasi ${rp(calc.allocationDifference ?? 0)}`} actions={<StatusBadge status={calc.status} />}>
            <div className="space-y-3">
              {topAlloc.map((a) => {
                const c = safeSchemeComponents.find((x) => String(x.id) === String(a.schemeComponentId));
                const cName = c?.name ?? "Komponen Alokasi";
                const cPct = c?.percentage ?? a.percentageSnapshot ?? 0;
                const allocAmount = a.allocatedAmount ?? 0;
                const pct = calc.distributionBasis ? (allocAmount / calc.distributionBasis) * 100 : 0;
                return (
                  <div key={a.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-[#17211C]">{cName} <span className="text-[#7A857F] font-normal">({cPct}%)</span></span>
                      <span className="tabular-nums font-bold">{rp(allocAmount)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F0F3EF] overflow-hidden">
                      <div className="h-full bg-[#09A46E] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {steps.map((s) => (<Link key={s.to} to={s.to} className="bg-white rounded-2xl p-5 border border-[#DCE3DE] shadow-xs hover:border-[#09A46E]/50 hover:shadow-md transition-all"><div className="font-bold text-sm text-[#17211C]">{s.t}</div><div className="text-xs text-[#526158] mt-1">{s.d}</div></Link>))}
      </div>
    </div>
  );
}
