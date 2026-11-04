import { Link, useLocation } from "react-router-dom";
import { SECTION_NAV } from "@/config/navigation";

/** Tab sub-menu untuk bagian admin yang sedang dibuka (mis. Akuntansi → Akun, Periode, Jurnal ...). */
export default function SectionNav() {
  const { pathname } = useLocation();
  const section = SECTION_NAV.find((s) => pathname === s.prefix || pathname.startsWith(`${s.prefix}/`));
  if (!section || section.items.length < 2) return null;

  // Tab aktif = kecocokan terpanjang (agar "Ringkasan" tidak aktif di semua anak halaman).
  const active = section.items
    .filter((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];

  return (
    <nav aria-label="Sub-menu" className="mb-5 flex items-center gap-1 overflow-x-auto rounded-xl border border-[#DCE3DE] bg-white p-1 text-xs shadow-xs print:hidden">
      {section.items.map((i) => (
        <Link
          key={i.to}
          to={i.to}
          className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium transition-colors ${
            active?.to === i.to ? "bg-[#0B6B4F] font-semibold text-white" : "text-[#526158] hover:bg-[#F8FAF7] hover:text-[#17211C]"
          }`}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
