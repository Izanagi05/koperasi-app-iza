import { NavLink, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  CalendarCheck,
  CheckCircle2,
  Coins,
  FileSpreadsheet,
  FileText,
  Globe,
  LayoutGrid,
  Layers,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { SECTION_NAV } from "@/config/navigation";

const getSectionIcon = (label: string) => {
  switch (label) {
    case "Ringkasan":
    case "Branding":
      return <LayoutGrid size={17} />;
    case "Calon":
    case "Pengajuan":
      return <UserPlus size={17} />;
    case "Anggota Aktif":
    case "Penerima":
      return <Users size={17} />;
    case "Verifikasi":
    case "Persetujuan":
      return <UserCheck size={17} />;
    case "Rekening":
    case "Kas & Bank":
      return <Wallet size={17} />;
    case "Transaksi":
    case "Pembayaran":
      return <Receipt size={17} />;
    case "Jenis":
    case "Skema":
      return <Boxes size={17} />;
    case "Aturan":
    case "Pengaturan":
      return <Settings size={17} />;
    case "Pencairan":
      return <Coins size={17} />;
    case "Angsuran":
    case "Periode":
      return <CalendarCheck size={17} />;
    case "Perpanjangan":
      return <ArrowUpRight size={17} />;
    case "Pemasukan":
    case "Pengeluaran":
      return <Coins size={17} />;
    case "Barang":
    case "Daftar":
      return <Boxes size={17} />;
    case "Kategori":
      return <Layers size={17} />;
    case "Pembelian":
    case "Penjualan":
      return <ShoppingCart size={17} />;
    case "Mutasi":
      return <ArrowUpRight size={17} />;
    case "Rekap":
    case "PHU":
    case "Neraca":
    case "Arus Kas":
    case "Neraca Saldo":
      return <FileSpreadsheet size={17} />;
    case "Akun":
    case "Saldo Awal":
    case "Jurnal":
      return <BookOpen size={17} />;
    case "Penyusutan":
      return <TrendingUp size={17} />;
    case "Dokumen":
      return <FileText size={17} />;
    case "Cetak":
      return <FileText size={17} />;
    case "Hero":
    case "Tentang & Misi":
    case "Pengurus":
    case "Layanan":
    case "Galeri":
    case "Kontak":
    case "FAQ":
      return <Globe size={17} />;
    case "Potongan":
      return <ShieldCheck size={17} />;
    default:
      return <CheckCircle2 size={17} />;
  }
};

export default function SectionNav() {
  const { pathname } = useLocation();
  const section = SECTION_NAV.find(
    (item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`),
  );

  if (!section || section.items.length < 2) return null;

  const active = section.items
    .filter((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];

  return (
    <>
      <aside
        aria-label="Navigasi sub-menu"
        className="sticky top-[94px] hidden h-[calc(100vh-118px)] w-[72px] shrink-0 flex-col justify-between print:hidden lg:flex"
      >
        <div className="flex flex-col items-center gap-2">
          <span className="max-w-[68px] truncate rounded-full border border-[#09A46E]/20 bg-[#E8F7F1] px-2 py-1 text-center text-[9px] font-extrabold uppercase tracking-wider text-[#09A46E]">
            {section.prefix.split("/").filter(Boolean).pop()?.replaceAll("-", " ") ?? "Modul"}
          </span>

          <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#E4EDE8] bg-white px-2 py-2 shadow-[0_4px_20px_rgba(9,164,110,0.05)]">
            {section.items.map((item) => {
              const isActive = active?.to === item.to;
              return (
                <div key={item.to} className="group relative">
                  <NavLink
                    to={item.to}
                    aria-label={item.label}
                    title={item.label}
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 ${
                      isActive
                        ? "scale-105 bg-[#09A46E] text-white shadow-md shadow-[#09A46E]/30"
                        : "text-[#7A857F] hover:bg-[#E8F7F1] hover:text-[#09A46E]"
                    }`}
                  >
                    {getSectionIcon(item.label)}
                  </NavLink>
                  <span className="pointer-events-none absolute left-[54px] top-1/2 z-50 flex -translate-y-1/2 items-center whitespace-nowrap rounded-xl bg-[#17211C] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      <nav
        aria-label="Sub-menu"
        className="mb-4 flex w-full min-w-0 items-center gap-1 overflow-x-auto rounded-2xl border border-[#E4EDE8] bg-white p-1.5 text-xs shadow-xs print:hidden lg:hidden"
      >
        {section.items.map((item) => {
          const isActive = active?.to === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 font-semibold transition-colors ${
                isActive
                  ? "bg-[#09A46E] text-white shadow-sm"
                  : "text-[#526158] hover:bg-[#E8F7F1] hover:text-[#09A46E]"
              }`}
            >
              {getSectionIcon(item.label)}
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
