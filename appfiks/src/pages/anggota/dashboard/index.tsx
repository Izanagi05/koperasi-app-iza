
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Calendar, CreditCard, Plus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  createSimpananTransaksi,
  fetchSimpanan,
  fetchJenisSimpanan,
} from "@/store/slices/simpananSlice";
import { fetchPinjamanSaya } from "@/store/slices/pinjamanSlice";
import { fetchMe } from "@/store/slices/autentikasiSlice";
import { fetchCashTransaksi, fetchKeuanganOverview } from "@/store/slices/keuanganSlice";
import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { MemberDashboardSkeleton } from "@/components/ui/Skeleton";
import { DashboardTiket } from "@/components/anggota/DashboardTiket";
import { MemberLevelCard } from "@/components/anggota/MemberLevelCard";
import {
  IconSimpanan,
  IconPinjaman,
  IconCalendar,
  IconArrowRight,
} from "@/components/ui/Icons";
import {
  COOPERATIVE_RULES,
} from "@/config/constants/rules";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { useNotice } from "@/hooks/useNotice";

export default function Dashboard() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // Data pengguna dan profil anggota dari Redux Auth Slice
  const currentUser = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );
  const authLoading = useAppSelector(
    (state) => state.autentikasi.status === "loading",
  );

  // Trigger dispatch saat mount untuk menyegarkan data riil dari backend
  useEffect(() => {
    void dispatch(fetchSimpanan());
    void dispatch(fetchPinjamanSaya());
    void dispatch(fetchJenisSimpanan());
    void dispatch(fetchMe());
  }, [dispatch]);

  // Data operasional dari Redux Slice
  const myPinjaman = useAppSelector((state) => state.pinjaman.myItems);
  const allPinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const safeMyPinjaman = Array.isArray(myPinjaman) ? myPinjaman : [];
  const safeAllPinjaman = Array.isArray(allPinjaman) ? allPinjaman : [];
  const pinjaman = safeMyPinjaman.length > 0 ? safeMyPinjaman : safeAllPinjaman;
  const rawSimpanan = useAppSelector((state) => state.simpanan.allItems);
  const simpanan = Array.isArray(rawSimpanan) ? rawSimpanan : [];
  const rawJenisSimpananItems = useAppSelector(
    (state) => state.simpanan.jenisSimpananItems,
  );
  const jenisSimpananItems = Array.isArray(rawJenisSimpananItems) ? rawJenisSimpananItems : [];

  const jenisWajib = jenisSimpananItems.find(
    (j) => String(j.kode || "").toUpperCase() === "WAJIB",
  );
  const nominalWajib =
    Number(jenisWajib?.nominal_standar) || COOPERATIVE_RULES.MONTHLY_SAVINGS || 50_000;

  const jenisPokok = jenisSimpananItems.find(
    (j) => String(j.kode || "").toUpperCase() === "POKOK",
  );
  const targetPokok =
    Number(jenisPokok?.nominal_standar) || 1_000_000;

  // Normalizer transaksi simpanan untuk menangani camelCase vs snake_case dari backend PostgreSQL
  const normalizeSimpananItem = (item: any) => {
    const memberId = String(item.memberId ?? item.id_anggota ?? "");
    const amount = Number(item.amount ?? item.nominal ?? 0);
    const typeCode = String(
      item.type ??
      item.simpanan?.jenis_simpanan?.kode ??
      item.jenis_simpanan ??
      ""
    ).toUpperCase();
    const status = String(item.status ?? "diterima").toLowerCase();
    const jenisTransaksi = String(item.jenis_transaksi ?? "setor").toLowerCase();
    const isAccepted = status === "diterima" || status === "verified" || status === "accepted";
    const transactionDate = item.transactionDate ?? item.tanggal_pembayaran ?? "";
    const referenceNumber =
      item.referenceNumber ??
      item.nomor_referensi ??
      `TXS-${item.id_transaksi_simpanan ?? item.id ?? ""}`;
    const recordedBy =
      item.recordedBy ??
      (item.dicatat_oleh ? `Petugas #${item.dicatat_oleh}` : "Sistem");

    return {
      ...item,
      id: item.id ?? item.id_transaksi_simpanan,
      memberId,
      amount,
      typeCode,
      status,
      jenisTransaksi,
      isAccepted,
      transactionDate,
      referenceNumber,
      recordedBy,
    };
  };

  const getAnggotaSimpananSummary = (mId: string | number) => {
    const entries = (Array.isArray(simpanan) ? simpanan : [])
      .map(normalizeSimpananItem)
      .filter((item) => {
        if (!item.isAccepted) return false;
        if (mId && item.memberId) {
          return String(item.memberId) === String(mId);
        }
        return true;
      });

    let pokok = 0;
    let wajib = 0;
    let lain = 0;
    let total = 0;

    for (const item of entries) {
      const signedAmount = item.jenisTransaksi === "tarik" ? -item.amount : item.amount;
      if (item.typeCode.includes("POKOK")) {
        pokok += signedAmount;
      } else if (item.typeCode.includes("WAJIB")) {
        wajib += signedAmount;
      } else {
        lain += signedAmount;
      }
      total += signedAmount;
    }

    return {
      pokok: Math.max(0, pokok),
      wajib: Math.max(0, wajib),
      lain: Math.max(0, lain),
      total: Math.max(0, total),
    };
  };

  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositMonths, setDepositMonths] = useState(1);
  const [chartPeriod, setChartPeriod] = useState<"monthly" | "annually">("annually");
  const [notice, notify] = useNotice();

  // Profil anggota langsung dari Auth Slice
  const anggotaProfile = currentUser.anggota;
  const rawStatus = (anggotaProfile?.status_keanggotaan || "").toLowerCase();

  const simpananSummary = getAnggotaSimpananSummary(anggotaProfile?.id_anggota || "");

  const totalSp = Math.max(
    Number(anggotaProfile?.total_simpanan_pokok || 0),
    simpananSummary.pokok
  );

  const levelAkses = anggotaProfile?.level_akses !== undefined && anggotaProfile?.level_akses !== null
    ? Number(anggotaProfile.level_akses)
    : (
      totalSp >= targetPokok ? 3 : totalSp >= (targetPokok * 0.5) ? 2 : totalSp >= 100_000 ? 1 : 0
    );

  const isPendingRegistration =
    currentUser.role === "calon_anggota" ||
    rawStatus === "pending" ||
    rawStatus === "menunggu_verifikasi" ||
    rawStatus === "menunggu_sp" ||
    rawStatus === "menunggu_revisi" ||
    rawStatus === "payment_pending" ||
    (rawStatus !== "aktif" && rawStatus !== "active" && levelAkses === 0);

  const navigateToTab = (
    tab: "savings" | "loans" | "transactions",
  ) => {
    const routes = {
      savings: ROUTES.anggota.simpanan.root,
      loans: ROUTES.anggota.pinjaman.root,
      transactions: ROUTES.anggota.riwayatTransaksi,
    };

    navigate(routes[tab]);
  };

  // Tampilkan Skeleton jika sesi/profil pengguna sedang dimuat
  if (authLoading && !currentUser.id) {
    return <MemberDashboardSkeleton />;
  }

  // --- CALON ANGGOTA / LEVEL 0 VIEW (DASHBOARD TIKET REGISTRASI) ---
  if (isPendingRegistration) {
    const nomorReg =
      anggotaProfile?.nomor_register ||
      anggotaProfile?.nomor_anggota ||
      `REG-${new Date().getFullYear()}${(new Date().getMonth() + 1).toString().padStart(2, '0')}-001`;

    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        {notice}
        <DashboardTiket
          nomorRegistrasi={nomorReg}
          namaLengkap={currentUser.name || anggotaProfile?.nama_lengkap || 'Calon Anggota'}
          email={currentUser.email}
          phone={currentUser.phone || anggotaProfile?.nomor_telepon || ''}
          nik={anggotaProfile?.nik}
          memberId={anggotaProfile?.id_anggota}
          statusKeanggotaan={rawStatus}
        />
      </div>
    );
  }

  // --- ANGGOTA AKTIF VIEW ---

  // Pengecekan profil anggota langsung dari Auth Slice
  const anggotaId = anggotaProfile?.id_anggota;

  if (!anggotaId) return <NoAnggotaProfile />;

  const submitSimpananDeposit = async () => {
    try {
      await dispatch(
        createSimpananTransaksi({
          memberId: String(anggotaId),
          type: "WAJIB",
          amount: depositMonths * nominalWajib,
          transactionDate: new Date().toISOString().slice(0, 10),
          method: "TUNAI",
        }),
      ).unwrap();
      void dispatch(fetchCashTransaksi());
      void dispatch(fetchKeuanganOverview());

      setIsDepositModalOpen(false);
      notify("Setoran simpanan berhasil dicatat.");
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Setoran simpanan gagal dicatat.",
        "error",
      );
    }
  };

  const anggotaActivePinjaman = pinjaman.find((l) => {
    const memberMatches = String(l.memberId ?? (l as any).id_anggota ?? "") === String(anggotaId);
    const st = String(l.status || "").toLowerCase();
    return memberMatches && ["active", "extended", "aktif"].includes(st);
  });

  const activeLoanNumber = anggotaActivePinjaman
    ? anggotaActivePinjaman.loanNumber || (anggotaActivePinjaman as any).nomor_pengajuan || `PINJ-${anggotaActivePinjaman.id ?? (anggotaActivePinjaman as any).id_pinjaman}`
    : "";
  const activeLoanRemaining = anggotaActivePinjaman
    ? Number(anggotaActivePinjaman.remainingBalance ?? (anggotaActivePinjaman as any).sisa_pinjaman ?? 0)
    : 0;
  const activeLoanPrincipal = anggotaActivePinjaman
    ? Number(anggotaActivePinjaman.principalAmount ?? (anggotaActivePinjaman as any).jumlah_pokok_disetujui ?? (anggotaActivePinjaman as any).jumlah_pokok_pengajuan ?? 0)
    : 0;
  const activeLoanPurpose = anggotaActivePinjaman
    ? (anggotaActivePinjaman.purpose || (anggotaActivePinjaman as any).tujuan || "Pinjaman Anggota")
    : "";
  const isActiveLoanExtended = anggotaActivePinjaman
    ? (String(anggotaActivePinjaman.status || "").toUpperCase() === "EXTENDED" || String(anggotaActivePinjaman.status || "").toLowerCase() === "diperpanjang")
    : false;

  const rawInstallments: any[] = (anggotaActivePinjaman?.installments || (anggotaActivePinjaman as any)?.angsuran || []) as any[];
  const nextInstallment = rawInstallments.find((ins) => {
    const st = String(ins.status || "").toUpperCase();
    const isPaid =
      st === "PAID" ||
      st === "LUNAS" ||
      Number(ins.paidAmount ?? ins.jumlah_bayar ?? 0) >= Number(ins.amount ?? ins.jumlah_angsuran ?? 1);
    return !isPaid;
  });
  const nextInstallmentAmount = Number(nextInstallment?.amount ?? nextInstallment?.jumlah_angsuran ?? 0);
  const nextInstallmentDueDate = nextInstallment?.dueDate ?? nextInstallment?.tanggal_jatuh_tempo ?? "";

  const periodsList: any[] = (anggotaActivePinjaman?.periods || (anggotaActivePinjaman as any)?.periode || []) as any[];

  const anggotaSimpananHistory = (Array.isArray(simpanan) ? simpanan : [])
    .map(normalizeSimpananItem)
    .filter((s) => {
      if (anggotaId && s.memberId) {
        return String(s.memberId) === String(anggotaId);
      }
      return true;
    })
    .slice(0, 5);

  const firstName = (currentUser.name || anggotaProfile.nama_lengkap || "Anggota").split(" ")[0];
  const barChartData =
    chartPeriod === "monthly"
      ? [
        { label: "MEI", heightPct: 50, isPeak: false },
        { label: "JUN", heightPct: 64, isPeak: false },
        { label: "JUL", heightPct: 72, isPeak: false },
        { label: "AGU", heightPct: 78, isPeak: false },
        { label: "SEP", heightPct: 86, isPeak: false },
        { label: "OKT", heightPct: 94, isPeak: true, growth: "+17.8%" },
      ]
      : [
        { label: "2021", heightPct: 38, isPeak: false },
        { label: "2022", heightPct: 54, isPeak: false },
        { label: "2023", heightPct: 68, isPeak: false },
        { label: "2024", heightPct: 78, isPeak: false },
        { label: "2025", heightPct: 86, isPeak: false },
        { label: "2026", heightPct: 94, isPeak: true, growth: "+24.2%" },
      ];

  return (
    <div className="space-y-6 sm:space-y-7 w-full min-w-0">
      {notice}

      {/* ─── 1. HERO GREETING & ACTION BAR (Satria Bento Style) ─── */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#DCE3DE] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <Badge variant="success">Anggota Aktif</Badge>
            <span className="text-xs text-[#7A857F] font-mono">
              NIA: {anggotaProfile.nomor_anggota}
            </span>
          </div>
          <h1 className="text-lg sm:text-2xl lg:text-[26px] tracking-tight text-[#111827] leading-tight break-words">
            <span className="font-extrabold">Selamat Datang, </span>
            <span className="font-semibold text-[#09A46E]">{firstName}</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Pantau simpanan, e-KTA digital, jadwal cicilan, dan pertumbuhan dana Anda secara transparan.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => navigateToTab("transactions")}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-[#F8FAF7] hover:bg-[#E8F7F1] text-[#111827] text-xs font-semibold px-3 sm:px-3.5 py-2 rounded-xl border border-[#DCE3DE] transition-all cursor-pointer whitespace-nowrap"
          >
            <Calendar size={14} className="text-[#09A46E] shrink-0" />
            <span className="truncate">
              No. Anggota: {anggotaProfile.nomor_anggota}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsDepositModalOpen(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-[#09A46E] hover:bg-[#078559] text-white text-xs font-bold px-3.5 sm:px-4 py-2 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus size={14} className="shrink-0" />
            <span>Setor Simpanan Wajib</span>
          </button>

          <Button
            variant={levelAkses >= 2 ? "secondary" : "outline"}
            size="sm"
            onClick={() => navigateToTab("loans")}
            className="flex items-center justify-center gap-1.5 w-full sm:w-auto whitespace-nowrap"
            title={
              levelAkses < 2
                ? "Fasilitas pinjaman memerlukan Simpanan Pokok minimal Rp 500.000 (Level 2)"
                : undefined
            }
          >
            <span>
              {levelAkses >= 2 ? "Ajukan Pinjaman" : "Pinjaman (Level 2)"}
            </span>
            <IconArrowRight size={14} />
          </Button>
        </div>
      </div>

      {/* ─── 2. BENTO ROW: e-KTA DIGITAL SMART CARD & PERTUMBUHAN SIMPANAN ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch w-full min-w-0">
        {/* Col 1: Kartu Simpanan Anggota e-KTA + Simpanan Wajib Compact Card (5 cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-5 min-w-0 w-full">
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#DCE3DE] shadow-xs flex flex-col justify-between flex-1 min-w-0">
            <div className="flex items-start justify-between mb-4 gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#111827] truncate">
                  Kartu Simpanan Anggota
                </h2>
                <p className="text-[11px] text-[#6B7280] mt-0.5 truncate">
                  Total akumulasi simpanan aktif
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateToTab("savings")}
                className="w-8 h-8 rounded-full bg-[#F2F6F4] hover:bg-[#09A46E] text-[#374151] hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                title="Rincian Simpanan"
              >
                <ArrowUpRight size={15} />
              </button>
            </div>

            {/* Emerald Digital Member Card */}
            <div
              onClick={() => navigateToTab("savings")}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#09A46E] via-[#089664] to-[#31B285] p-4 sm:p-5 text-white shadow-[0_10px_25px_rgba(9,164,110,0.24)] cursor-pointer group transition-transform hover:scale-[1.01] min-w-0"
            >
              <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 pointer-events-none" />
              <div className="absolute -left-6 -bottom-10 w-28 h-28 rounded-full bg-black/5 pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between gap-2 mb-3.5 sm:mb-4">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-white/95 p-1 shadow-xs flex items-center justify-center shrink-0">
                    <span className="text-[#09A46E] font-black text-xs">BB</span>
                  </div>
                  <div className="min-w-0">
                    <div className="font-extrabold text-[11px] sm:text-xs tracking-wider uppercase text-white leading-tight truncate">
                      BERKAH BERSAMA
                    </div>
                    <div className="text-[8.5px] sm:text-[9px] text-white/85 font-mono whitespace-nowrap">
                      e-KTA DIGITAL
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-white text-[8.5px] sm:text-[9px] font-bold tracking-wide uppercase shrink-0 whitespace-nowrap">
                    Level {levelAkses}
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
              </div>

              <div className="relative z-10 mb-4 sm:mb-5">
                <div className="text-[10.5px] sm:text-[11px] text-white/85 font-medium mb-1 truncate">
                  Total Akumulasi Simpanan
                </div>
                <div className="text-xl sm:text-2xl md:text-[26px] font-extrabold tracking-tight leading-none text-white tabular-nums truncate">
                  Rp {simpananSummary.total.toLocaleString("id-ID")}
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between text-[10px] sm:text-[11px] font-mono text-white/90 pt-2.5 sm:pt-3 border-t border-white/15 gap-2">
                <span className="tracking-wider truncate">
                  {anggotaProfile.nomor_anggota}
                </span>
                <span className="flex items-center gap-1.5 text-[9px] sm:text-[9.5px] font-sans font-bold px-2 sm:px-2.5 py-0.5 rounded-full bg-white/20 text-white shrink-0 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 animate-pulse" />
                  AKTIF
                </span>
              </div>
            </div>
          </div>

          {/* Simpanan Wajib Compact Card */}
          <div
            onClick={() => navigateToTab("savings")}
            className="bg-white rounded-2xl p-4 sm:p-5 border border-[#DCE3DE] shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:border-[#09A46E]/40 transition-all min-w-0"
          >
            <div className="min-w-0">
              <div className="text-[11px] text-[#6B7280] font-medium truncate">
                Simpanan Wajib Terkumpul
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[#111827] tracking-tight mt-0.5 sm:mt-1 tabular-nums truncate">
                +Rp {simpananSummary.wajib.toLocaleString("id-ID")}
              </div>
            </div>
            <span className="px-2.5 sm:px-3 py-1 rounded-full bg-[#E8F7F1] text-[#09A46E] text-[10px] sm:text-[11px] font-bold border border-[#09A46E]/20 shadow-2xs shrink-0 whitespace-nowrap">
              Rutin Bulanan
            </span>
          </div>
        </div>

        {/* Col 2: Pertumbuhan Simpanan Pill Bar Chart (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-[#DCE3DE] shadow-xs flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#F2F6F4] flex items-center justify-center text-[#111827]">
                <CreditCard size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#111827]">
                  Pertumbuhan Simpanan
                </h2>
                <p className="text-[11px] text-[#6B7280]">
                  Akumulasi simpanan pokok, wajib &amp; sukarela
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="bg-[#F2F6F4] rounded-full p-1 flex items-center">
                <button
                  type="button"
                  onClick={() => setChartPeriod("monthly")}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${chartPeriod === "monthly"
                    ? "bg-[#09A46E] text-white shadow-xs"
                    : "text-[#6B7280] hover:text-[#111827]"
                    }`}
                >
                  Bulanan
                </button>
                <button
                  type="button"
                  onClick={() => setChartPeriod("annually")}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${chartPeriod === "annually"
                    ? "bg-[#09A46E] text-white shadow-xs"
                    : "text-[#6B7280] hover:text-[#111827]"
                    }`}
                >
                  Tahunan
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigateToTab("savings")}
                className="w-8 h-8 rounded-full bg-[#F2F6F4] hover:bg-[#09A46E] text-[#374151] hover:text-white flex items-center justify-center transition-all cursor-pointer"
                title="Detail Simpanan"
              >
                <ArrowUpRight size={15} />
              </button>
            </div>
          </div>

          <div className="relative flex-1 flex items-end pt-8 pb-1 min-h-[220px]">
            <div className="w-9 flex flex-col justify-between h-[185px] text-[10px] font-medium text-[#9CA3AF] pr-2 select-none">
              <span>5Jt</span>
              <span>4Jt</span>
              <span>3Jt</span>
              <span>2Jt</span>
              <span>1Jt</span>
              <span>0</span>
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

              {barChartData.map((bar) => (
                <div
                  key={bar.label}
                  className="relative z-10 flex-1 flex flex-col items-center h-full justify-end"
                >
                  {bar.isPeak && (
                    <div className="absolute -top-8 flex flex-col items-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#09A46E] text-white text-[10px] font-bold shadow-sm">
                        {bar.growth}
                      </span>
                    </div>
                  )}

                  <div
                    style={{ height: `${bar.heightPct}%` }}
                    className={`w-full max-w-[44px] rounded-full transition-all duration-500 relative overflow-hidden ${bar.isPeak
                      ? "bg-[#09A46E] shadow-[0_8px_20px_rgba(9,164,110,0.30)]"
                      : "bg-[#86BFA7]/80 hover:bg-[#31B285]"
                      }`}
                  >
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(135deg, rgba(255,255,255,0.5) 0px, rgba(255,255,255,0.5) 2px, transparent 2px, transparent 6px)",
                      }}
                    />
                    {bar.isPeak && (
                      <div className="w-3.5 h-3.5 rounded-full bg-[#09A46E] border-2 border-white mx-auto mt-1.5 shadow-xs" />
                    )}
                  </div>

                  <span
                    className={`text-[10px] font-bold mt-2.5 tracking-wider ${bar.isPeak ? "text-[#09A46E]" : "text-[#6B7280]"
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

      {/* Member Leveling & Simpanan Pokok Progress Card */}
      <MemberLevelCard
        totalSimpananPokok={totalSp}
        levelAkses={levelAkses}
        targetSP={targetPokok}
        onDepositSpClick={() => navigateToTab("savings")}
      />

      {/* KPI Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <StatCard
          label="Total Simpanan Saya"
          value={`Rp${simpananSummary.total.toLocaleString("id-ID")}`}
          subValue={`Pokok: Rp${simpananSummary.pokok.toLocaleString("id-ID")} • Wajib: Rp${simpananSummary.wajib.toLocaleString("id-ID")}${simpananSummary.lain > 0 ? ` • Lainnya: Rp${simpananSummary.lain.toLocaleString("id-ID")}` : ""}`}
          trend={{
            text: "Simpanan bertambah rutin",
            isPositive: true,
          }}
          icon={<IconSimpanan size={22} />}
          variant="highlight"
        />

        <StatCard
          label="Sisa Pinjaman Aktif"
          value={
            anggotaActivePinjaman
              ? `Rp${activeLoanRemaining.toLocaleString("id-ID")}`
              : "Rp0"
          }
          subValue={
            anggotaActivePinjaman
              ? `Dari total pokok Rp${activeLoanPrincipal.toLocaleString("id-ID")} (${isActiveLoanExtended ? "Periode Diperpanjang" : "Periode Normal"})`
              : "Tidak ada pinjaman aktif saat ini"
          }
          icon={<IconPinjaman size={22} />}
        />

        <StatCard
          label="Cicilan Berikutnya"
          value={
            nextInstallment
              ? `Rp${nextInstallmentAmount.toLocaleString("id-ID")}`
              : "Tidak ada tagihan"
          }
          subValue={
            nextInstallment
              ? `Jatuh tempo: ${nextInstallmentDueDate}`
              : "Semua cicilan telah terselesaikan"
          }
          icon={<IconCalendar size={22} />}
        />
      </div>

      {/* Status Pinjaman Berjalan & Timeline */}
      {anggotaActivePinjaman && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#F0F3EF] pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-[#09A46E] font-mono">
                  {activeLoanNumber}
                </span>

                <Badge
                  variant={
                    isActiveLoanExtended
                      ? "warning"
                      : "success"
                  }
                >
                  {isActiveLoanExtended
                    ? "Periode Diperpanjang (Nihil Denda)"
                    : "Pinjaman Aktif"}
                </Badge>
              </div>

              <h2 className="text-lg font-bold text-[#17211C]">
                {activeLoanPurpose}
              </h2>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateToTab("loans")}
              className="flex items-center gap-1.5 w-full sm:w-auto justify-center"
            >
              Lihat Detail & Jadwal
              <IconArrowRight size={14} />
            </Button>
          </div>

          {/* Timeline Periode 3 Bulanan */}
          <div>
            <div className="text-xs font-semibold text-[#7A857F] uppercase tracking-wide mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span>Perjalanan Periode Pinjaman (Siklus 3 Bulan)</span>

              <span className="text-emerald-700 font-semibold normal-case">
                Bebas Denda Keterlambatan
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {periodsList.map((p: any, idx: number) => {
                const periodNumber = p.periodNumber ?? p.nomor_periode ?? idx + 1;
                const pStatus = String(p.status || "").toUpperCase();
                const isActive = pStatus === "ACTIVE" || pStatus === "AKTIF";
                const isExtended = pStatus === "EXTENDED" || pStatus === "DIPERPANJANG";
                const startDate = p.startDate ?? p.tanggal_mulai ?? "-";
                const endDate = p.endDate ?? p.tanggal_selesai ?? "-";
                const adminFee = Number(p.adminFee ?? p.biaya_administrasi ?? 0);
                const notes = p.notes ?? p.catatan ?? (isExtended ? "Periode perpanjangan" : "Periode standar");

                return (
                  <div
                    key={p.id ?? idx}
                    className={`p-4 rounded-xl border text-xs transition-all ${isActive
                      ? "border-[#09A46E] bg-emerald-50/50 ring-1 ring-[#09A46E]/20"
                      : isExtended
                        ? "border-amber-300 bg-amber-50/50"
                        : "border-stone-200 bg-[#F8FAF7]"
                      }`}
                  >
                    <div className="flex items-center justify-between font-bold mb-1">
                      <span className="text-[#17211C]">
                        Periode {periodNumber}
                      </span>

                      <Badge
                        size="sm"
                        variant={isActive ? "success" : isExtended ? "warning" : "neutral"}
                      >
                        {isActive ? "Aktif" : isExtended ? "Diperpanjang" : pStatus || "Selesai"}
                      </Badge>
                    </div>

                    <div className="text-[#526158]">
                      {startDate} s/d {endDate}
                    </div>

                    <div className="mt-2 text-[11px] text-[#09A46E] font-semibold font-mono tabular-nums">
                      Biaya Admin: Rp{adminFee.toLocaleString("id-ID")}
                    </div>

                    {notes && (
                      <div className="text-[10px] text-[#7A857F] mt-1">
                        {notes}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Recent Savings Activity */}
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-base font-bold text-[#17211C]">
              Riwayat Simpanan Terakhir
            </h2>

            <p className="text-xs text-[#526158]">
              5 transaksi simpanan terbaru
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigateToTab("savings")}
            className="text-xs text-[#09A46E] font-bold hover:underline cursor-pointer flex items-center gap-1"
          >
            Lihat Semua
            <IconArrowRight size={12} />
          </button>
        </div>

        {anggotaSimpananHistory.length === 0 ? (
          <EmptyState
            title="Belum Ada Riwayat Simpanan"
            description="Setoran simpanan yang Anda lakukan akan tercatat di sini secara transparan."
          />
        ) : (
          <>
            {/* Desktop / Tablet Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">No. Bukti</th>
                    <th className="py-2.5 font-medium">Jenis</th>
                    <th className="py-2.5 font-medium">Tanggal</th>
                    <th className="py-2.5 font-medium">Petugas</th>
                    <th className="py-2.5 font-medium text-right">
                      Nominal
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {anggotaSimpananHistory.map((s) => {
                    const isPokok = s.typeCode.includes("POKOK");
                    const isWajib = s.typeCode.includes("WAJIB");
                    const typeLabel = isPokok
                      ? "Simpanan Pokok"
                      : isWajib
                        ? "Simpanan Wajib"
                        : s.typeCode || "Simpanan";
                    const isTarik = s.jenisTransaksi === "tarik";

                    return (
                      <tr
                        key={s.id}
                        className="hover:bg-[#F8FAF7] transition-colors"
                      >
                        <td className="py-3 font-mono text-xs text-[#09A46E] font-semibold">
                          {s.referenceNumber}
                        </td>

                        <td className="py-3">
                          <Badge
                            variant={isPokok ? "emerald" : isWajib ? "info" : "neutral"}
                            size="sm"
                          >
                            {typeLabel}
                          </Badge>
                        </td>

                        <td className="py-3 text-xs text-[#526158]">
                          {s.transactionDate}
                        </td>

                        <td className="py-3 text-xs text-[#526158]">
                          {s.recordedBy}
                        </td>

                        <td className={`py-3 text-right font-bold font-mono tabular-nums ${isTarik ? "text-rose-600" : "text-[#17211C]"}`}>
                          {isTarik ? "-" : "+"}Rp{s.amount.toLocaleString("id-ID")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="sm:hidden space-y-2.5">
              {anggotaSimpananHistory.map((s) => {
                const isPokok = s.typeCode.includes("POKOK");
                const isWajib = s.typeCode.includes("WAJIB");
                const typeLabel = isPokok
                  ? "Pokok"
                  : isWajib
                    ? "Wajib"
                    : s.typeCode || "Simpanan";
                const isTarik = s.jenisTransaksi === "tarik";

                return (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]/80 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#09A46E]">
                          {s.referenceNumber}
                        </span>

                        <Badge
                          variant={isPokok ? "emerald" : isWajib ? "info" : "neutral"}
                          size="sm"
                        >
                          {typeLabel}
                        </Badge>
                      </div>

                      <div className="text-[11px] text-[#7A857F]">
                        {s.transactionDate} • {s.recordedBy}
                      </div>
                    </div>

                    <div className={`text-right font-mono font-bold text-sm ${isTarik ? "text-rose-600" : "text-[#09A46E]"}`}>
                      {isTarik ? "-" : "+"}Rp{s.amount.toLocaleString("id-ID")}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Modal Setor Simpanan Wajib */}
      <Modal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        title="Setor Simpanan Wajib"
        subtitle={`Nominal wajib Rp${nominalWajib.toLocaleString("id-ID")} per bulan`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1.5">
              Pilih Jumlah Bulan Setoran:
            </label>

            <div className="grid grid-cols-4 gap-2">
              {[1, 3, 6, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDepositMonths(m)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border cursor-pointer transition-all ${depositMonths === m
                    ? "border-[#09A46E] bg-emerald-50 text-[#09A46E] font-bold shadow-xs"
                    : "border-[#DCE3DE] text-[#526158] hover:bg-stone-50"
                    }`}
                >
                  {m} Bulan
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#526158]">
              <span>Tarif per bulan:</span>

              <span className="font-mono tabular-nums">
                Rp{nominalWajib.toLocaleString("id-ID")}
              </span>
            </div>

            <div className="flex justify-between text-[#526158]">
              <span>Periode dibayar:</span>
              <span>{depositMonths} Bulan</span>
            </div>

            <div className="border-t border-[#DCE3DE] pt-2 flex justify-between font-bold text-sm text-[#17211C]">
              <span>Total Setoran:</span>

              <span className="text-[#09A46E] font-mono tabular-nums">
                Rp
                {(
                  depositMonths * nominalWajib
                ).toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsDepositModalOpen(false)}
            >
              Batal
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => void submitSimpananDeposit()}
            >
              Konfirmasi Pembayaran
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
