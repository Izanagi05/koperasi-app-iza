import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  Coins,
  CornerDownLeft,
  FileSpreadsheet,
  Globe,
  LayoutGrid,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { ADMIN_MENU } from "@/config/navigation";
import { canAccess } from "@/config/access";
import { ROUTES } from "@/config/routes";

export interface GlobalSearchMenuItem {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  path: string;
  badgeCount?: number;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenProfile?: () => void;
}

type ResultCategory = "modules" | "members" | "loans" | "savings" | "cash";
type FilterKey = "all" | ResultCategory;

interface ResultItem {
  key: string;
  category: ResultCategory;
  title: string;
  subtitle: React.ReactNode;
  icon: React.ReactNode;
  iconClass: string;
  trailing?: React.ReactNode;
  target: string;
}

const CATEGORY_META: Record<
  ResultCategory,
  { label: string; icon: React.ReactNode }
> = {
  modules: { label: "Modul Navigasi", icon: <LayoutGrid size={13} /> },
  members: { label: "Data Anggota", icon: <Users size={13} /> },
  loans: { label: "Pinjaman & Pembiayaan", icon: <Coins size={13} /> },
  savings: { label: "Simpanan Anggota", icon: <Wallet size={13} /> },
  cash: { label: "Buku Kas & Jurnal", icon: <BookOpen size={13} /> },
};

const formatRupiah = (n: number) =>
  `Rp ${Number(n || 0).toLocaleString("id-ID")}`;

const Highlight: React.FC<{ text: string; query: string }> = ({
  text,
  query,
}) => {
  if (!query) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-[#E8F7F1] text-[#09A46E] font-bold px-0.5 rounded">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
};

const getModuleIcon = (to: string) => {
  if (to.includes("dashboard")) return <LayoutGrid size={15} />;
  if (to.includes("keanggotaan") || to.includes("pengguna")) {
    return <Users size={15} />;
  }
  if (to.includes("simpanan")) return <Wallet size={15} />;
  if (to.includes("pinjaman")) return <Coins size={15} />;
  if (to.includes("keuangan")) return <BookOpen size={15} />;
  if (to.includes("persediaan")) return <Boxes size={15} />;
  if (to.includes("inventaris")) return <Building2 size={15} />;
  if (to.includes("akuntansi")) return <FileSpreadsheet size={15} />;
  if (to.includes("laporan") || to.includes("shu")) {
    return <Briefcase size={15} />;
  }
  if (to.includes("konten")) return <Globe size={15} />;
  if (
    to.includes("audit") ||
    to.includes("hak-akses") ||
    to.includes("peran")
  ) {
    return <ShieldCheck size={15} />;
  }
  return <Settings size={15} />;
};

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onOpenProfile,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useAppSelector((state) => state.autentikasi.currentUser);
  const members = useAppSelector((state) => state.anggota.allItems);
  const loans = useAppSelector((state) => state.pinjaman.allItems);
  const savings = useAppSelector((state) => state.simpanan.allItems);
  const keuanganTxs = useAppSelector((state) => state.keuangan.transactions);
  const legacyCashTxs = useAppSelector(
    (state) => state.keuangan.cashTransactions,
  );

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setFilter("all");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const menuItems: GlobalSearchMenuItem[] = useMemo(() => {
    const safeMembers = Array.isArray(members) ? members : [];
    const safeLoans = Array.isArray(loans) ? loans : [];
    const safeSavings = Array.isArray(savings) ? savings : [];

    const pendingMembers = safeMembers.filter((m: any) =>
      [
        "menunggu_verifikasi",
        "menunggu_sp",
        "pending_verification",
        "payment_pending",
      ].includes(String(m.status_keanggotaan ?? m.status ?? "").toLowerCase()),
    ).length;

    const pendingSavings = safeSavings.filter((s: any) =>
      ["menunggu", "pending", "pending_verifikasi"].includes(
        String(s.status ?? "").toLowerCase(),
      ),
    ).length;

    const pendingLoans = safeLoans.filter((l: any) =>
      [
        "diajukan",
        "disetujui",
        "submitted",
        "under_review",
        "verified_bendahara",
        "approved_ketua",
      ].includes(String(l.status ?? "").toLowerCase()),
    ).length;

    return ADMIN_MENU.filter(
      (item) => !currentUser || canAccess(item.to, currentUser.role),
    ).map((item) => {
      let badgeCount: number | undefined;
      if (item.to === ROUTES.admin.keanggotaan.root && pendingMembers > 0) {
        badgeCount = pendingMembers;
      } else if (item.to === ROUTES.admin.simpanan.root && pendingSavings > 0) {
        badgeCount = pendingSavings;
      } else if (item.to === ROUTES.admin.pinjaman.root && pendingLoans > 0) {
        badgeCount = pendingLoans;
      }

      return {
        id: item.to,
        label: item.label,
        shortLabel: item.label,
        icon: getModuleIcon(item.to),
        path: item.to,
        badgeCount,
      };
    });
  }, [currentUser, members, loans, savings]);

  const grouped = useMemo<Record<ResultCategory, ResultItem[]>>(() => {
    const empty: Record<ResultCategory, ResultItem[]> = {
      modules: [],
      members: [],
      loans: [],
      savings: [],
      cash: [],
    };
    if (!q) return empty;

    const has = (v?: string | number | null) =>
      v !== undefined && v !== null && String(v).toLowerCase().includes(q);

    // 1. Modul Navigasi
    empty.modules = menuItems
      .filter((m) => has(m.label) || has(m.path))
      .map((m) => ({
        key: `mod-${m.id}`,
        category: "modules",
        title: m.label,
        subtitle: `Buka halaman modul ${m.shortLabel}`,
        icon: m.icon,
        iconClass: "bg-[#E8F7F1] text-[#09A46E]",
        target: m.path,
      }));

    // 2. Data Anggota
    const safeMembers = Array.isArray(members) ? members : [];
    empty.members = safeMembers
      .filter(
        (m: any) =>
          has(m.nama_lengkap ?? m.fullName) ||
          has(m.nomor_anggota ?? m.memberNumber) ||
          has(m.nomor_register) ||
          has(m.nik) ||
          has(m.nomor_telepon ?? m.phone),
      )
      .slice(0, 6)
      .map((m: any) => {
        const name = m.nama_lengkap || m.fullName || "Anggota";
        const num = m.nomor_anggota || m.nomor_register || m.memberNumber || "No-ID";
        const st = String(m.status_keanggotaan ?? m.status ?? "calon").toLowerCase();
        const isActive = st === "aktif" || st === "active";
        return {
          key: `mem-${m.id_anggota ?? m.id}`,
          category: "members",
          title: name,
          subtitle: (
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <span className="text-[#09A46E] font-bold">{num}</span>
              <span className="text-[#D1D5DB]">•</span>
              <span className="text-[#6B7280]">NIK: {m.nik || "-"}</span>
            </span>
          ),
          icon: (
            <span className="text-xs font-bold">
              {String(name).charAt(0).toUpperCase()}
            </span>
          ),
          iconClass: "bg-[#E8F7F1] text-[#09A46E] rounded-full",
          trailing: (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                isActive
                  ? "bg-[#E8F7F1] text-[#09A46E]"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {isActive ? "Aktif" : st.replaceAll("_", " ")}
            </span>
          ),
          target: ROUTES.admin.keanggotaan.root,
        };
      });

    // 3. Pinjaman & Pembiayaan
    const safeLoans = Array.isArray(loans) ? loans : [];
    empty.loans = safeLoans
      .filter(
        (l: any) =>
          has(l.loanNumber ?? l.nomor_pengajuan) ||
          has(l.memberName ?? l.nama_anggota),
      )
      .slice(0, 6)
      .map((l: any) => {
        const loanNo = l.loanNumber || l.nomor_pengajuan || `PINJ-${l.id ?? l.id_pinjaman}`;
        const name = l.memberName || l.nama_anggota || "Anggota";
        const amount = Number(
          l.principalAmount ?? l.jumlah_pokok_disetujui ?? l.jumlah_pokok_pengajuan ?? 0,
        );
        return {
          key: `loan-${l.id ?? l.id_pinjaman}`,
          category: "loans",
          title: name,
          subtitle: (
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <span className="text-[#09A46E] font-bold">{loanNo}</span>
              <span className="text-[#D1D5DB]">•</span>
              <span className="text-[#6B7280]">{formatRupiah(amount)}</span>
            </span>
          ),
          icon: <Coins size={16} />,
          iconClass: "bg-blue-50 text-blue-600",
          trailing: (
            <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-[#F2F6F4] text-[#526158] uppercase">
              {String(l.status || "-").replaceAll("_", " ")}
            </span>
          ),
          target: ROUTES.admin.pinjaman.root,
        };
      });

    // 4. Simpanan Anggota
    const safeSavings = Array.isArray(savings) ? savings : [];
    empty.savings = safeSavings
      .filter(
        (s: any) =>
          has(s.referenceNumber ?? s.nomor_referensi) ||
          has(s.memberName ?? s.nama_anggota) ||
          has(s.memberNumber) ||
          has(s.type ?? s.jenis_simpanan),
      )
      .slice(0, 6)
      .map((s: any) => {
        const name = s.memberName || s.nama_anggota || "Anggota";
        const tipe = s.type || s.jenis_simpanan || "SIMPANAN";
        const ref = s.referenceNumber || s.nomor_referensi || `SIMP-${s.id ?? s.id_transaksi_simpanan}`;
        const nominal = Number(s.amount ?? s.nominal ?? 0);
        return {
          key: `sav-${s.id ?? s.id_transaksi_simpanan}`,
          category: "savings",
          title: `${name} · ${tipe}`,
          subtitle: (
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <span className="text-[#09A46E] font-bold">{ref}</span>
              <span className="text-[#D1D5DB]">•</span>
              <span className="text-[#6B7280]">{formatRupiah(nominal)}</span>
            </span>
          ),
          icon: <Wallet size={16} />,
          iconClass: "bg-[#E8F7F1] text-[#09A46E]",
          trailing: (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F7F1] text-[#09A46E] uppercase">
              {s.status || "DITERIMA"}
            </span>
          ),
          target: ROUTES.admin.simpanan.root,
        };
      });

    // 5. Buku Kas & Jurnal
    const cashList =
      Array.isArray(keuanganTxs) && keuanganTxs.length > 0
        ? keuanganTxs
        : Array.isArray(legacyCashTxs)
          ? legacyCashTxs
          : [];

    empty.cash = cashList
      .filter(
        (c: any) =>
          has(c.referenceNumber ?? c.nomor_transaksi) ||
          has(c.description ?? c.deskripsi) ||
          has(c.recipientOrVendor),
      )
      .slice(0, 6)
      .map((c: any) => {
        const dir = String(c.direction ?? c.type ?? c.arah_transaksi ?? "").toUpperCase();
        const isIncome = dir === "INCOME" || dir === "MASUK";
        const ref = c.referenceNumber || c.nomor_transaksi || `TRX-${c.id}`;
        const desc = c.description || c.deskripsi || "Transaksi Kas Koperasi";
        const amt = Number(c.amount ?? c.nominal ?? 0);
        return {
          key: `cash-${c.id ?? c.id_transaksi_keuangan}`,
          category: "cash",
          title: desc,
          subtitle: (
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <span className="font-bold text-[#17211C]">{ref}</span>
              {c.date && (
                <>
                  <span className="text-[#D1D5DB]">•</span>
                  <span className="text-[#6B7280]">{c.date}</span>
                </>
              )}
            </span>
          ),
          icon: isIncome ? (
            <ArrowDownLeft size={16} />
          ) : (
            <ArrowUpRight size={16} />
          ),
          iconClass: isIncome
            ? "bg-[#E8F7F1] text-[#09A46E]"
            : "bg-red-50 text-red-600",
          trailing: (
            <span
              className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-lg ${
                isIncome
                  ? "bg-[#E8F7F1] text-[#09A46E]"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {isIncome ? "+" : "−"}
              {formatRupiah(amt)}
            </span>
          ),
          target: ROUTES.admin.keuangan.root,
        };
      });

    return empty;
  }, [q, menuItems, members, loans, savings, keuanganTxs, legacyCashTxs]);

  const categoryOrder: ResultCategory[] = [
    "modules",
    "members",
    "loans",
    "savings",
    "cash",
  ];
  const visibleCategories = categoryOrder.filter(
    (c) => grouped[c].length > 0 && (filter === "all" || filter === c),
  );
  const flatResults = visibleCategories.flatMap((c) => grouped[c]);
  const totalCount = categoryOrder.reduce(
    (sum, c) => sum + grouped[c].length,
    0,
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [q, filter]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const openItem = (item: ResultItem) => {
    navigate(item.target);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [isOpen, onClose]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!flatResults.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % flatResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = flatResults[activeIndex];
      if (item) openItem(item);
    }
  };

  if (!isOpen) return null;

  const filterChips: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "Semua", count: totalCount },
    ...categoryOrder.map((c) => ({
      key: c as FilterKey,
      label: CATEGORY_META[c].label,
      count: grouped[c].length,
    })),
  ];

  let runningIndex = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Terpadu Koperasi"
      className="fixed inset-0 z-[999] flex items-start justify-center pt-10 sm:pt-16 p-3 sm:p-4"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-[#DCE3DE] flex flex-col overflow-hidden max-h-[86vh] z-10 outline-none"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* ─── 1. Modal Top Bar ─── */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#DCE3DE] bg-[#F8FAF7] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#E8F7F1] text-[#09A46E] flex items-center justify-center shrink-0 border border-[#09A46E]/20">
              <Search size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#17211C] leading-snug truncate">
                Pencarian Terpadu Koperasi
              </h3>
              <p className="text-[11px] text-[#526158] leading-tight truncate">
                Akses instan modul, anggota, pinjaman, simpanan &amp; kas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl text-[#7A857F] hover:text-[#17211C] hover:bg-stone-200/60 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Tutup (ESC)"
            aria-label="Tutup pencarian"
          >
            <X size={16} />
          </button>
        </div>

        {/* ─── 2. Search Input Bar ─── */}
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-[#E4EDE8] flex items-center gap-3 shrink-0">
          <Search size={18} className="text-[#09A46E] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik nama anggota, NIK, nomor pinjaman, atau referensi kas..."
            className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] font-semibold text-[#17211C] placeholder:text-[#9CA3AF] placeholder:font-normal focus:outline-hidden py-1"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="w-6 h-6 rounded-full bg-[#F2F6F4] hover:bg-[#E4EDE8] text-[#526158] flex items-center justify-center cursor-pointer transition-colors shrink-0"
              title="Hapus ketikan"
            >
              <X size={12} />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-[#F8FAF7] border border-[#DCE3DE] text-[10px] font-mono font-bold text-[#6B7280] shrink-0">
              ESC
            </kbd>
          )}
        </div>

        {/* ─── 3. Filter Chips ─── */}
        {q && (
          <div className="px-4 sm:px-6 py-2.5 bg-[#F8FAF7] border-b border-[#E4EDE8] flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
            {filterChips.map((chip) => {
              const active = filter === chip.key;
              const disabled = chip.key !== "all" && chip.count === 0;
              return (
                <button
                  key={chip.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => setFilter(chip.key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? "bg-[#09A46E] text-white font-bold shadow-xs shadow-[#09A46E]/20"
                      : disabled
                        ? "text-[#9CA3AF] opacity-50 cursor-not-allowed"
                        : "bg-white text-[#526158] hover:text-[#17211C] hover:bg-[#E8F7F1] border border-[#DCE3DE]"
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`min-w-4 h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center ${
                      active
                        ? "bg-white text-[#09A46E]"
                        : "bg-[#F2F6F4] text-[#6B7280]"
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* ─── 4. Modal Body ─── */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 bg-white"
        >
          {!q ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2.5 px-0.5">
                  <div className="flex items-center gap-2">
                    <span className="w-1 h-3.5 rounded-full bg-[#09A46E]" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#526158]">
                      Akses Cepat Modul Utama
                    </h4>
                  </div>
                  <span className="text-[11px] font-bold text-[#09A46E] bg-[#E8F7F1] px-2 py-0.5 rounded-full border border-[#09A46E]/20">
                    {menuItems.length} Modul
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {menuItems.map((item) => {
                    const active =
                      location.pathname === item.path ||
                      location.pathname.startsWith(`${item.path}/`);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          onClose();
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 min-w-0 ${
                          active
                            ? "bg-[#E8F7F1] border-[#09A46E] text-[#09A46E] font-bold shadow-xs"
                            : "bg-white border-[#E4EDE8] hover:border-[#09A46E]/40 hover:bg-[#F8FAF7] text-[#17211C]"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            active
                              ? "bg-[#09A46E] text-white"
                              : "bg-[#F2F6F4] text-[#09A46E]"
                          }`}
                        >
                          {item.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-bold truncate ${
                              active ? "text-[#09A46E]" : "text-[#17211C]"
                            }`}
                          >
                            {item.shortLabel}
                          </div>
                          <div className="text-[10px] text-[#6B7280] truncate">
                            Modul {item.shortLabel}
                          </div>
                        </div>
                        {item.badgeCount ? (
                          <span className="min-w-4 h-4 px-1 rounded-full bg-[#09A46E] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                            {item.badgeCount}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Bawah: Pengaturan Profil & Tips Pencarian */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProfile();
                      onClose();
                    }}
                    className="bg-white rounded-xl border border-[#E4EDE8] p-3 flex items-center gap-3 text-left hover:border-[#09A46E]/40 hover:bg-[#F8FAF7] transition-all cursor-pointer group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#E8F7F1] text-[#09A46E] flex items-center justify-center shrink-0 group-hover:bg-[#09A46E] group-hover:text-white transition-colors">
                      <Settings size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#17211C]">
                        Pengaturan Profil &amp; Akun
                      </div>
                      <div className="text-[10px] text-[#6B7280]">
                        Kata sandi, foto &amp; kontak
                      </div>
                    </div>
                    <ArrowRight
                      size={14}
                      className="text-[#9CA3AF] group-hover:text-[#09A46E] group-hover:translate-x-0.5 transition-all"
                    />
                  </button>
                )}

                <div
                  className={`bg-[#E8F7F1]/70 rounded-xl border border-[#09A46E]/20 p-3 flex items-start gap-2.5 ${
                    !onOpenProfile ? "sm:col-span-2" : ""
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-white text-[#09A46E] flex items-center justify-center shrink-0 border border-[#09A46E]/20">
                    <Sparkles size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#09A46E]">
                      Tips Pencarian Cepat
                    </div>
                    <p className="text-[10px] text-[#526158] leading-relaxed mt-0.5">
                      Ketik nama anggota, NIK, atau kode unik seperti{" "}
                      <code className="bg-white px-1 py-0.5 rounded text-[10px] font-mono font-bold text-[#09A46E] border border-[#09A46E]/20">
                        PINJ-
                      </code>{" "}
                      atau{" "}
                      <code className="bg-white px-1 py-0.5 rounded text-[10px] font-mono font-bold text-[#09A46E] border border-[#09A46E]/20">
                        AGT-
                      </code>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : flatResults.length === 0 ? (
            <div className="py-12 text-center text-[#6B7280]">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#F2F6F4] text-[#9CA3AF] flex items-center justify-center mb-3">
                <Search size={22} />
              </div>
              <p className="text-sm font-bold text-[#17211C]">
                Tidak ditemukan hasil
              </p>
              <p className="text-xs mt-1 text-[#6B7280]">
                Tidak ada data yang cocok dengan “
                <span className="font-semibold text-[#17211C]">{query}</span>”.
                Coba kata kunci lain.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleCategories.map((cat) => (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className="w-1 h-3.5 rounded-full bg-[#09A46E]" />
                      <span className="text-[#09A46E]">
                        {CATEGORY_META[cat].icon}
                      </span>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#526158]">
                        {CATEGORY_META[cat].label}
                      </h4>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F7F1] text-[#09A46E]">
                      {grouped[cat].length}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {grouped[cat].map((item) => {
                      runningIndex += 1;
                      const idx = runningIndex;
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          data-index={idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => openItem(item)}
                          className={`w-full p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            active
                              ? "bg-[#E8F7F1]/80 border-[#09A46E] shadow-2xs"
                              : "bg-white border-[#E4EDE8] hover:border-[#09A46E]/40 hover:bg-[#F8FAF7]"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconClass}`}
                            >
                              {item.icon}
                            </div>
                            <div className="min-w-0">
                              <div
                                className={`text-xs sm:text-sm font-bold truncate ${
                                  active ? "text-[#09A46E]" : "text-[#17211C]"
                                }`}
                              >
                                <Highlight text={item.title} query={q} />
                              </div>
                              <div className="text-[11px] text-[#6B7280] flex items-center gap-2 truncate mt-0.5">
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {item.trailing}
                            {active ? (
                              <span className="w-5 h-5 rounded-md bg-[#09A46E] text-white flex items-center justify-center">
                                <CornerDownLeft size={12} />
                              </span>
                            ) : (
                              <ArrowRight
                                size={14}
                                className="text-[#9CA3AF]"
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ─── 5. Modal Footer ─── */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#F8FAF7] border-t border-[#DCE3DE] flex items-center justify-between text-xs text-[#526158] shrink-0">
          <div className="text-[11px] truncate">
            {q ? (
              <span>
                Ditemukan{" "}
                <strong className="text-[#09A46E] font-bold">
                  {totalCount}
                </strong>{" "}
                hasil
              </span>
            ) : (
              <span>Pencarian cepat terintegrasi seluruh data koperasi</span>
            )}
          </div>
          <div className="hidden sm:flex items-center gap-3 text-[10px] text-[#6B7280]">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#DCE3DE] font-mono font-bold text-[#17211C]">
                ↑
              </kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#DCE3DE] font-mono font-bold text-[#17211C]">
                ↓
              </kbd>
              <span>pilih</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#DCE3DE] font-mono font-bold text-[#17211C]">
                Enter
              </kbd>
              <span>buka</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#DCE3DE] font-mono font-bold text-[#17211C]">
                ESC
              </kbd>
              <span>tutup</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearchModal;
