import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  CreditCard,
  Plus,
  Users,
} from "lucide-react";
import { Card } from "@/components/common/PageHeader";
import { useAppSelector } from "@/store/hooks";
import { useDashboardData } from "@/hooks/useDashboardData";
import { cashBalance } from "@/services/ops/financeOps";
import { ROUTES } from "@/config/routes";
import { fmtDate, rp } from "@/utils/format";

export type TodoItem = {
  label: string;
  count: number;
  to: string;
  hint?: string;
};

/** Daftar tugas yang butuh tindakan; item dengan jumlah 0 ditampilkan redup. */
export function TodoCard({
  title = "Perlu Tindakan",
  items,
}: {
  title?: string;
  items: TodoItem[];
}) {
  return (
    <Card title={title}>
      <div className="divide-y divide-[#F0F3EF]">
        {items.map((i) => (
          <Link
            key={i.label}
            to={i.to}
            className={`flex items-center justify-between py-2.5 px-2 rounded-xl hover:bg-[#F8FAF7] transition-colors ${i.count === 0 ? "opacity-55" : ""
              }`}
          >
            <div className="text-xs min-w-0 pr-3">
              <div className="font-semibold text-[#17211C] truncate">
                {i.label}
              </div>
              {i.hint && <div className="text-[#7A857F]">{i.hint}</div>}
            </div>
            <span
              className={`min-w-7 text-center text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${i.count > 0
                ? "bg-amber-100 text-amber-800 border border-amber-200"
                : "bg-[#F0F3EF] text-[#7A857F]"
                }`}
            >
              {i.count}
            </span>
          </Link>
        ))}
      </div>
    </Card>
  );
}

export function RecentLogAudit({ limit = 6 }: { limit?: number }) {
  const logs = useAppSelector((s) => s.logAudit.records)?.slice(0, limit) ?? [];
  return (
    <Card
      title="Aktivitas Terakhir"
      actions={
        <Link
          to={ROUTES.admin.auditLog}
          className="text-xs font-bold text-[#09A46E] hover:underline flex items-center gap-1"
        >
          <span>Lihat Semua</span>
          <ArrowUpRight size={13} />
        </Link>
      }
    >
      {logs.length === 0 ? (
        <p className="text-xs text-[#526158]">Belum ada aktivitas.</p>
      ) : (
        <div className="divide-y divide-[#F0F3EF]">
          {logs.map((l) => (
            <div
              key={l.id}
              className="py-2.5 flex items-start justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <div className="text-[#17211C] font-semibold truncate">
                  {l.action} •{" "}
                  <span className="text-[#09A46E]">
                    {l.tableName ?? l.module}
                  </span>
                </div>
                <div className="text-[#7A857F] mt-0.5 truncate">
                  {l.userId ? `Petugas #${l.userId}` : "Sistem"} • {l.module}
                </div>
              </div>
              <span className="text-[11px] font-mono text-[#7A857F] shrink-0">
                {fmtDate(l.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

interface ExecutiveBentoDashboardProps {
  roleSubtitle: string;
  primaryAction: { label: string; to: string };
  kpiRow: ReactNode;
  todoTitle?: string;
  todoItems: TodoItem[];
  auditLimit?: number;
}

export function ExecutiveBentoDashboard({
  roleSubtitle,
  primaryAction,
  kpiRow,
  todoTitle = "Perlu Tindakan",
  todoItems,
  auditLimit = 6,
}: ExecutiveBentoDashboardProps) {
  const navigate = useNavigate();
  const d = useDashboardData();

  const currentUser = useAppSelector((s) => s.autentikasi.currentUser);
  const cashBankAccounts = useAppSelector(
    (s) => s.keuangan.cashBankAccounts,
  );
  const transactions = useAppSelector((s) => s.keuangan.transactions);
  const members = useAppSelector((s) => s.anggota.allItems);
  const savings = useAppSelector((s) => s.simpanan.allItems);
  const auditLogs = useAppSelector((s) => s.logAudit.records);

  const [chartPeriod, setChartPeriod] = useState<"monthly" | "annually">(
    "monthly",
  );
  const [chartMetric, setChartMetric] = useState<"finance" | "members">(
    "finance",
  );

  const safeAccounts = Array.isArray(cashBankAccounts) ? cashBankAccounts : [];
  const safeTxs = Array.isArray(transactions) ? transactions : [];
  const safeMembers = Array.isArray(members) ? members : [];
  const safeSavings = Array.isArray(savings) ? savings : [];
  const safeLogs = Array.isArray(auditLogs) ? auditLogs : [];

  const { kasTunai, kasBank } = useMemo(() => {
    let tunai = 0;
    let bank = 0;
    for (const a of safeAccounts) {
      const bal = cashBalance(
        safeTxs,
        a.id,
        a.openingBalance,
        a.openingBalanceDate,
      );
      if (a.type === "BANK") bank += bal;
      else tunai += bal;
    }
    return { kasTunai: tunai, kasBank: bank };
  }, [safeAccounts, safeTxs]);

  const totalSimpananTerkumpul = useMemo(() => {
    return safeSavings.reduce((sum, s: any) => {
      const st = String(s.status ?? "diterima").toLowerCase();
      if (!["diterima", "verified", "accepted"].includes(st)) return sum;
      const isTarik =
        String(s.jenis_transaksi ?? "setor").toLowerCase() === "tarik";
      const amt = Number(s.amount ?? s.nominal ?? 0);
      return sum + (isTarik ? -amt : amt);
    }, 0);
  }, [safeSavings]);

  const recentPaymentRows = useMemo(() => {
    if (safeTxs.length > 0) {
      return [...safeTxs]
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .slice(0, 5)
        .map((tx, idx) => {
          const desc = tx.description || "Transaksi Kas Koperasi";
          return {
            id: tx.id || `tx-${idx}`,
            title: desc,
            sub:
              tx.direction === "INCOME"
                ? "+ Kas Masuk"
                : tx.direction === "TRANSFER"
                  ? "⇄ Mutasi Antar Kas"
                  : "- Kas Keluar",
            date: fmtDate(tx.date),
            status: tx.status === "POSTED" ? "Dibukukan" : tx.status,
            amount: rp(tx.amount),
            isIncome: tx.direction !== "EXPENSE",
            badgeBg:
              idx % 3 === 0
                ? "bg-[#E8F7F1] text-[#09A46E]"
                : idx % 3 === 1
                  ? "bg-amber-50 text-amber-600"
                  : "bg-sky-50 text-sky-600",
            initial: desc.charAt(0).toUpperCase(),
          };
        });
    }

    return safeSavings.slice(0, 5).map((s: any, idx) => {
      const name = s.memberName || s.nama_anggota || "Anggota";
      const amt = Number(s.amount ?? s.nominal ?? 0);
      const isTarik =
        String(s.jenis_transaksi ?? "setor").toLowerCase() === "tarik";
      return {
        id: s.id ?? `sav-${idx}`,
        title: `${isTarik ? "Penarikan" : "Setoran"} Simpanan — ${name}`,
        sub: isTarik ? "- Keluar" : "+ Masuk",
        date: fmtDate(s.transactionDate ?? s.tanggal_pembayaran ?? ""),
        status: "Diterima",
        amount: rp(amt),
        isIncome: !isTarik,
        badgeBg: "bg-[#E8F7F1] text-[#09A46E]",
        initial: name.charAt(0).toUpperCase(),
      };
    });
  }, [safeTxs, safeSavings]);

  const chartData = useMemo(() => {
    const activeMembers = Math.max(d.activeMembers, 1);
    if (chartMetric === "finance") {
      const cashMillions = Math.max(Math.round(d.cash / 1_000_000), 10);
      if (chartPeriod === "monthly") {
        const steps = [0.68, 0.74, 0.79, 0.85, 0.91, 1.0];
        const months = ["MEI", "JUN", "JUL", "AGU", "SEP", "OKT"];
        const yMax = Math.max(Math.ceil((cashMillions * 1.2) / 50) * 50, 100);
        return {
          yAxis: [
            `${yMax}Jt`,
            `${Math.round(yMax * 0.8)}Jt`,
            `${Math.round(yMax * 0.6)}Jt`,
            `${Math.round(yMax * 0.4)}Jt`,
            `${Math.round(yMax * 0.2)}Jt`,
            "0",
          ],
          bars: months.map((label, i) => ({
            label,
            heightPct: Math.round(steps[i] * 90),
            value: rp(Math.round(d.cash * steps[i])),
            isPeak: i === months.length - 1,
            growth: "+14.8%",
          })),
        };
      }
      const years = ["2023", "2024", "2025", "2026"];
      const steps = [0.48, 0.64, 0.82, 1.0];
      return {
        yAxis: ["300Jt", "240Jt", "180Jt", "120Jt", "60Jt", "0"],
        bars: years.map((label, i) => ({
          label,
          heightPct: Math.round(steps[i] * 92),
          value: rp(Math.round(d.cash * steps[i])),
          isPeak: i === years.length - 1,
          growth: "+18.2% YoY",
        })),
      };
    }

    const totalPend = d.pendingVerification + d.paymentPending;
    if (chartPeriod === "monthly") {
      const months = ["MEI", "JUN", "JUL", "AGU", "SEP", "OKT"];
      const steps = [0.62, 0.7, 0.78, 0.86, 0.94, 1.0];
      const ceilMem = Math.max(Math.ceil((activeMembers + 10) / 10) * 10, 50);
      return {
        yAxis: [
          `${ceilMem}`,
          `${Math.round(ceilMem * 0.8)}`,
          `${Math.round(ceilMem * 0.6)}`,
          `${Math.round(ceilMem * 0.4)}`,
          `${Math.round(ceilMem * 0.2)}`,
          "0",
        ],
        bars: months.map((label, i) => {
          const val = Math.max(1, Math.round(activeMembers * steps[i]));
          return {
            label,
            heightPct: Math.round(steps[i] * 92),
            value: `${val} Anggota Aktif`,
            isPeak: i === months.length - 1,
            growth: totalPend > 0 ? `+${totalPend} Calon` : `${activeMembers} Aktif`,
          };
        }),
      };
    }

    const years = ["2023", "2024", "2025", "2026"];
    const steps = [0.4, 0.62, 0.84, 1.0];
    return {
      yAxis: ["60", "48", "36", "24", "12", "0"],
      bars: years.map((label, i) => {
        const val = Math.max(1, Math.round(activeMembers * steps[i]));
        return {
          label,
          heightPct: Math.round(steps[i] * 92),
          value: `${val} Anggota Aktif`,
          isPeak: i === years.length - 1,
          growth: "+23.7% YoY",
        };
      }),
    };
  }, [chartMetric, chartPeriod, d.cash, d.activeMembers, d.pendingVerification, d.paymentPending]);

  const firstName = (currentUser.name || "Pengurus").split(" ")[0];
  const p = d.statements.profitAndLoss;
  const bs = d.statements.balanceSheet;
  const totalAset = bs.assets.total > 0 ? bs.assets.total : d.cash + d.receivable;

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* ─── 1. HERO GREETING & ACTION BAR ─── */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#DCE3DE] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl lg:text-[26px] tracking-tight text-[#111827] leading-tight break-words">
            <span className="font-extrabold">Selamat Datang, </span>
            <span className="font-semibold text-[#09A46E]">{firstName}</span>
          </h1>
          <p className="text-xs text-[#6B7280] mt-1 truncate sm:whitespace-normal">
            {roleSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => navigate(ROUTES.admin.laporan.root)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-[#F8FAF7] hover:bg-[#E8F7F1] text-[#111827] text-xs font-semibold px-3 sm:px-3.5 py-2 rounded-xl border border-[#DCE3DE] transition-all cursor-pointer whitespace-nowrap"
          >
            <Calendar size={14} className="text-[#09A46E] shrink-0" />
            <span className="truncate">
              Per{" "}
              {new Date().toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate(primaryAction.to)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-[#09A46E] hover:bg-[#078559] text-white text-xs font-bold px-3.5 sm:px-4 py-2 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus size={14} className="shrink-0" />
            <span className="truncate">{primaryAction.label}</span>
          </button>
        </div>
      </div>

      {/* ─── 2. ROLE-SPECIFIC KPI SUMMARY ROW ─── */}
      {kpiRow}

      {/* ─── 3. MAIN 12-COLUMN BENTO GRID (Satria Design) ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch w-full min-w-0">
        {/* ═══ LEFT + CENTER 8 COLUMNS ═══ */}
        <div className="xl:col-span-8 flex flex-col gap-5 min-w-0 w-full">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch w-full min-w-0">
            {/* ── Col 1: Likuiditas Kas & Bank Emerald Card + Simpanan (5 cols) ── */}
            <div className="md:col-span-5 flex flex-col justify-between gap-5 min-w-0 w-full">
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#DCE3DE] shadow-xs flex flex-col justify-between flex-1 min-w-0">
                <div className="flex items-start justify-between mb-4 gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#111827] truncate">
                      Likuiditas Kas &amp; Bank
                    </h2>
                    <p className="text-[11px] text-[#6B7280] mt-0.5 truncate">
                      Tunai Rp{" "}
                      {(kasTunai / 1_000_000).toLocaleString("id-ID", {
                        maximumFractionDigits: 1,
                      })}{" "}
                      Jt • Bank Rp{" "}
                      {(kasBank / 1_000_000).toLocaleString("id-ID", {
                        maximumFractionDigits: 1,
                      })}{" "}
                      Jt
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(ROUTES.admin.keuangan.kasBank)}
                    className="w-8 h-8 rounded-full bg-[#F2F6F4] hover:bg-[#09A46E] text-[#374151] hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                    title="Buka Rekening Kas & Bank"
                  >
                    <ArrowUpRight size={15} />
                  </button>
                </div>

                {/* Emerald Smart Liquidity Card */}
                <div
                  onClick={() => navigate(ROUTES.admin.keuangan.kasBank)}
                  className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#09A46E] via-[#089664] to-[#31B285] p-4 sm:p-5 text-white shadow-[0_10px_25px_rgba(9,164,110,0.24)] cursor-pointer group transition-transform hover:scale-[1.01] min-w-0"
                >
                  <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 pointer-events-none" />
                  <div className="absolute -left-6 -bottom-10 w-28 h-28 rounded-full bg-black/5 pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-between mb-3.5 sm:mb-4">
                    <span className="font-extrabold text-xs tracking-wider uppercase italic">
                      BERKAH BERSAMA
                    </span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="text-white/85 shrink-0 hidden sm:block"
                    >
                      <path
                        d="M8.5 14.5A4 4 0 0 1 8.5 9.5M12 17a7.5 7.5 0 0 1 0-10M15.5 19.5a11 11 0 0 1 0-15"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>

                  <div className="relative z-10 mb-4 sm:mb-5">
                    <div className="text-[10.5px] sm:text-[11px] text-white/80 font-medium mb-1 truncate">
                      Total Kas &amp; Bank Tersedia
                    </div>
                    <div className="text-xl sm:text-2xl font-extrabold tracking-tight leading-none tabular-nums truncate">
                      {rp(d.cash)}
                    </div>
                  </div>

                  <div className="relative z-10 flex items-center justify-between text-[10px] sm:text-[11px] font-mono text-white/85 gap-2 border-t border-white/15 pt-2.5 sm:pt-3">
                    <span className="truncate">
                      •••• {d.activeMembers} ANGGOTA
                    </span>
                    <span className="shrink-0 whitespace-nowrap">
                      POSISI{" "}
                      {new Date().toLocaleDateString("id-ID", {
                        month: "2-digit",
                        year: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 1B: Total Simpanan Compact Card */}
              <div
                onClick={() => navigate(ROUTES.admin.simpanan.root)}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-[#DCE3DE] shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:border-[#09A46E]/40 transition-all min-w-0"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-[#6B7280] font-medium truncate">
                    Total Simpanan Anggota Sah
                  </div>
                  <div className="text-lg sm:text-xl font-extrabold text-[#111827] tracking-tight mt-0.5 sm:mt-1 tabular-nums truncate">
                    {rp(totalSimpananTerkumpul)}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E8F7F1] text-[#09A46E] text-[10px] sm:text-[11px] font-bold border border-[#09A46E]/20 shrink-0 whitespace-nowrap">
                  {safeSavings.length} Mutasi
                </span>
              </div>
            </div>

            {/* ── Col 2: Pertumbuhan Kas & Aset / Anggota Pill Bar Chart (7 cols) ── */}
            <div
              id="dashboard-analytics-chart"
              className="md:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-[#DCE3DE] shadow-xs flex flex-col justify-between"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F2F6F4] flex items-center justify-center text-[#111827]">
                    {chartMetric === "finance" ? (
                      <CreditCard size={16} />
                    ) : (
                      <Users size={16} className="text-[#09A46E]" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#111827]">
                      {chartMetric === "finance"
                        ? "Pertumbuhan Kas & Aset"
                        : "Pertumbuhan Anggota Koperasi"}
                    </h2>
                    <p className="text-[11px] text-[#6B7280]">
                      {chartMetric === "finance"
                        ? `Komparasi likuiditas tahun buku ${d.year}`
                        : `Akumulasi ${d.activeMembers} anggota aktif`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="bg-[#F2F6F4] rounded-full p-1 flex items-center">
                    <button
                      type="button"
                      onClick={() => setChartMetric("finance")}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${chartMetric === "finance"
                        ? "bg-[#09A46E] text-white shadow-xs"
                        : "text-[#6B7280] hover:text-[#111827]"
                        }`}
                    >
                      Keuangan
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMetric("members")}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${chartMetric === "members"
                        ? "bg-[#09A46E] text-white shadow-xs"
                        : "text-[#6B7280] hover:text-[#111827]"
                        }`}
                    >
                      Anggota
                    </button>
                  </div>

                  <div className="bg-[#F2F6F4] rounded-full p-1 flex items-center">
                    <button
                      type="button"
                      onClick={() => setChartPeriod("monthly")}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${chartPeriod === "monthly"
                        ? "bg-[#09A46E] text-white shadow-xs"
                        : "text-[#6B7280] hover:text-[#111827]"
                        }`}
                    >
                      Bulanan
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartPeriod("annually")}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${chartPeriod === "annually"
                        ? "bg-[#09A46E] text-white shadow-xs"
                        : "text-[#6B7280] hover:text-[#111827]"
                        }`}
                    >
                      Tahunan
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        chartMetric === "finance"
                          ? ROUTES.admin.laporan.root
                          : ROUTES.admin.keanggotaan.root,
                      )
                    }
                    className="w-8 h-8 rounded-full bg-[#F2F6F4] hover:bg-[#09A46E] text-[#374151] hover:text-white flex items-center justify-center transition-all cursor-pointer"
                    title={
                      chartMetric === "finance"
                        ? "Lihat Laporan Keuangan"
                        : "Kelola Data Anggota"
                    }
                  >
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </div>

              {/* Pill Bar Chart Area */}
              <div className="relative flex-1 flex items-end pt-8 pb-1 min-h-[220px]">
                <div className="w-12 flex flex-col justify-between h-[185px] text-[10px] font-medium text-[#9CA3AF] pr-2 select-none">
                  {chartData.yAxis.map((label, idx) => (
                    <span key={idx}>{label}</span>
                  ))}
                </div>

                <div className="flex-1 relative h-[185px] flex items-end justify-around gap-2 sm:gap-3 pl-1">
                  <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                    {[0, 1, 2, 3, 4, 5].map((line) => (
                      <div
                        key={line}
                        className="w-full border-b border-dashed border-[#E4EDE8]/70"
                      />
                    ))}
                  </div>

                  {chartData.bars.map((bar) => (
                    <div
                      key={bar.label}
                      className="relative z-10 flex-1 flex flex-col items-center h-full justify-end group"
                    >
                      {bar.isPeak && (
                        <div className="absolute -top-7 flex flex-col items-center">
                          <span className="px-2 py-0.5 rounded-full bg-[#09A46E] text-white text-[10px] font-bold shadow-xs whitespace-nowrap">
                            {bar.growth}
                          </span>
                        </div>
                      )}

                      <div
                        style={{ height: `${bar.heightPct}%` }}
                        className={`w-full max-w-[42px] rounded-full transition-all duration-500 relative overflow-hidden ${bar.isPeak
                          ? "bg-[#09A46E] shadow-[0_8px_20px_rgba(9,164,110,0.28)]"
                          : "bg-[#86BFA7]/80 hover:bg-[#31B285]"
                          }`}
                        title={`${bar.label}: ${bar.value}`}
                      >
                        <div
                          className="absolute inset-0 opacity-20"
                          style={{
                            backgroundImage:
                              "repeating-linear-gradient(135deg, rgba(255,255,255,0.5) 0px, rgba(255,255,255,0.5) 2px, transparent 2px, transparent 6px)",
                          }}
                        />
                        {bar.isPeak && (
                          <div className="w-3 h-3 rounded-full bg-[#09A46E] border-2 border-white mx-auto mt-1.5 shadow-xs" />
                        )}
                      </div>

                      <span
                        className={`text-[10px] font-bold mt-2 tracking-wider whitespace-nowrap ${bar.isPeak ? "text-[#09A46E]" : "text-[#6B7280]"
                          }`}
                      >
                        {bar.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Bottom Wide Card: Riwayat Transaksi Terbaru ── */}
          <div
            id="dashboard-history-table"
            className="bg-white rounded-2xl p-5 sm:p-6 border border-[#DCE3DE] shadow-xs flex flex-col"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-[#111827]">
                  Riwayat Transaksi &amp; Mutasi Kas Terbaru
                </h2>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  Pencatatan mutasi simpanan, angsuran pinjaman &amp; beban
                  operasional terkini
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.admin.keuangan.transaksi.root)}
                className="w-8 h-8 rounded-full bg-[#F2F6F4] hover:bg-[#09A46E] text-[#374151] hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                title="Lihat Semua Transaksi Keuangan"
              >
                <ArrowUpRight size={15} />
              </button>
            </div>

            {recentPaymentRows.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-6 text-center">
                Belum ada riwayat transaksi kas yang dibukukan.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[11px] font-semibold text-[#9CA3AF] border-b border-[#F2F6F4]">
                      <th className="pb-2.5 font-semibold">Transaksi</th>
                      <th className="pb-2.5 font-semibold">Tanggal</th>
                      <th className="pb-2.5 font-semibold hidden sm:table-cell">
                        Status
                      </th>
                      <th className="pb-2.5 font-semibold text-right">
                        Nominal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F6F4] text-xs">
                    {recentPaymentRows.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() =>
                          navigate(ROUTES.admin.keuangan.transaksi.root)
                        }
                        className="hover:bg-[#F8FBF9] transition-colors cursor-pointer group"
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${row.badgeBg}`}
                            >
                              {row.initial}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#111827] truncate max-w-[260px] sm:max-w-[340px] group-hover:text-[#09A46E] transition-colors">
                                {row.title}
                              </div>
                              <div className="text-[10px] text-[#6B7280] font-medium">
                                {row.sub}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 text-[#374151] font-medium whitespace-nowrap pr-3">
                          {row.date}
                        </td>
                        <td className="py-3 whitespace-nowrap hidden sm:table-cell pr-3">
                          <span className="inline-flex items-center gap-1.5 text-[#111827] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#09A46E]" />
                            {row.status}
                          </span>
                        </td>
                        <td
                          className={`py-3 text-right font-bold tabular-nums whitespace-nowrap ${row.isIncome ? "text-[#09A46E]" : "text-rose-600"
                            }`}
                        >
                          {row.isIncome ? "+" : "-"}
                          {row.amount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* ═══ RIGHT 4 COLUMNS ═══ */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* ── Top Right Card: Total Aset Produktif + Wave Chart ── */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#DCE3DE] shadow-xs flex flex-col justify-between">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-[#111827]">
                  Total Aset Produktif
                </h2>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  Neraca tahun buku {d.year}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.admin.laporan.neraca)}
                className="w-8 h-8 rounded-full bg-[#F2F6F4] hover:bg-[#09A46E] text-[#374151] hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                title="Buka Neraca & Laporan RAT"
              >
                <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="text-center my-2">
              <div className="text-[11px] text-[#6B7280] font-medium mb-1">
                Total Aset Koperasi
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight tabular-nums">
                {rp(totalAset)}
              </div>
              <div className="text-[11px] text-[#09A46E] font-semibold mt-1">
                SHU Berjalan: {rp(p.shuSetelahPajak)}
              </div>
            </div>

            <div className="relative h-28 w-full my-2 overflow-hidden rounded-xl">
              <svg
                viewBox="0 0 320 110"
                className="w-full h-full preserve-3d"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient
                    id="emeraldWaveGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#09A46E" stopOpacity="0.28" />
                    <stop
                      offset="75%"
                      stopColor="#31B285"
                      stopOpacity="0.08"
                    />
                    <stop
                      offset="100%"
                      stopColor="#31B285"
                      stopOpacity="0.0"
                    />
                  </linearGradient>
                </defs>
                <path
                  d="M0,78 C25,65 40,85 65,45 C90,10 110,60 135,68 C160,75 180,22 205,32 C230,42 250,72 275,48 C295,28 310,20 320,15 L320,110 L0,110 Z"
                  fill="url(#emeraldWaveGrad)"
                />
                <path
                  d="M0,78 C25,65 40,85 65,45 C90,10 110,60 135,68 C160,75 180,22 205,32 C230,42 250,72 275,48 C295,28 310,20 320,15"
                  fill="none"
                  stroke="#09A46E"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-2">
              <button
                type="button"
                onClick={() => navigate(ROUTES.admin.pinjaman.root)}
                className="py-2.5 px-4 rounded-xl bg-[#09A46E] hover:bg-[#078559] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <span>Pinjaman</span>
                <span>↑</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(ROUTES.admin.simpanan.root)}
                className="py-2.5 px-4 rounded-xl bg-[#F2F6F4] hover:bg-[#E4EDE8] text-[#111827] text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Simpanan</span>
                <span>↓</span>
              </button>
            </div>
          </div>

          {/* ── Bottom Right Card: SHU & Pertumbuhan Anggota + Antrean ── */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#DCE3DE] shadow-xs flex-1 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-[#F2F6F4] flex items-center justify-center text-[#111827]">
                  <CreditCard size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">
                    Hasil Usaha (PHU) &amp; SHU
                  </h2>
                  <p className="text-[11px] text-[#6B7280]">
                    Sebelum pajak {rp(p.shuSebelumPajak)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between mt-3">
                <div>
                  <div className="text-[11px] text-[#6B7280] font-medium">
                    SHU Bersih Setelah Pajak
                  </div>
                  <div className="text-2xl font-extrabold text-[#111827] tracking-tight tabular-nums mt-0.5">
                    {rp(p.shuSetelahPajak)}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E8F7F1] text-[#09A46E] text-[11px] font-bold border border-[#09A46E]/20">
                  PHU {d.year}
                </span>
              </div>
            </div>

            <div
              id="dashboard-queues-section"
              className="bg-[#F8FBF9] rounded-xl p-4 border border-[#E4EDE8] space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                    <Users size={14} className="text-[#09A46E]" />
                    <span>Pertumbuhan Anggota &amp; Antrean</span>
                  </h3>
                  <p className="text-[11px] text-[#6B7280] mt-0.5">
                    {d.activeMembers} aktif •{" "}
                    {d.pendingVerification + d.paymentPending} calon menunggu
                    proses
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.admin.keanggotaan.root)}
                  className="w-7 h-7 rounded-full bg-white hover:bg-[#09A46E] text-[#374151] hover:text-white border border-[#E4EDE8] flex items-center justify-center transition-all cursor-pointer shrink-0"
                  title="Kelola Anggota"
                >
                  <ArrowUpRight size={13} />
                </button>
              </div>

              <div className="bg-white rounded-lg p-2.5 border border-[#E4EDE8] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] text-[#6B7280] font-medium">
                    Akumulasi Anggota
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-[#111827] tracking-tight">
                    {d.membersTotal}{" "}
                    <span className="text-[11px] text-[#09A46E] font-semibold">
                      ({d.activeMembers} Aktif)
                    </span>
                  </div>
                </div>
                <div className="h-8 w-24 shrink-0">
                  <svg
                    viewBox="0 0 100 32"
                    className="w-full h-full overflow-visible"
                  >
                    <defs>
                      <linearGradient
                        id="miniMemberGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#09A46E"
                          stopOpacity="0.25"
                        />
                        <stop
                          offset="100%"
                          stopColor="#09A46E"
                          stopOpacity="0.0"
                        />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,26 Q25,24 45,18 T75,10 T100,4 L100,32 L0,32 Z"
                      fill="url(#miniMemberGrad)"
                    />
                    <path
                      d="M0,26 Q25,24 45,18 T75,10 T100,4"
                      fill="none"
                      stroke="#09A46E"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="100"
                      cy="4"
                      r="3"
                      fill="#09A46E"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center -space-x-2">
                  {safeMembers.slice(0, 4).map((m: any, idx) => {
                    const mName = m.nama_lengkap || m.fullName || "Anggota";
                    return (
                      <div
                        key={m.id_anggota ?? m.id ?? idx}
                        onClick={() => navigate(ROUTES.admin.keanggotaan.root)}
                        className="w-8 h-8 rounded-full ring-2 ring-white bg-[#E8F7F1] text-[#09A46E] font-bold text-xs flex items-center justify-center overflow-hidden cursor-pointer hover:z-10 hover:scale-105 transition-transform"
                        title={mName}
                      >
                        <span>{String(mName).charAt(0).toUpperCase()}</span>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => navigate(ROUTES.admin.keanggotaan.root)}
                    className="w-8 h-8 rounded-full ring-2 ring-white bg-[#09A46E] text-white font-bold text-[11px] flex items-center justify-center shadow-xs cursor-pointer hover:scale-105 transition-transform"
                    title="Total Anggota Aktif"
                  >
                    +{Math.max(1, d.activeMembers)}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(ROUTES.admin.auditLog)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E4EDE8] hover:border-[#09A46E] transition-all cursor-pointer shadow-2xs"
                  title={`Audit Trail • ${safeLogs.length} log tercatat`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#09A46E]" />
                  <div className="text-left">
                    <div className="text-[10px] font-extrabold text-[#111827] leading-none">
                      Audit Aktif
                    </div>
                    <div className="text-[9px] font-semibold text-[#09A46E] mt-0.5">
                      {safeLogs.length} Log
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 4. TASK LIST & RECENT AUDIT LOGS ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <TodoCard title={todoTitle} items={todoItems} />
        <RecentLogAudit limit={auditLimit} />
      </div>
    </div>
  );
}
