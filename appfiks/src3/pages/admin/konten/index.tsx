import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader from "@/components/common/PageHeader";

export default function AdminKontenIndexPage() {
  const { cms } = useModules();
  const cards = [{ to: ROUTES.admin.konten.halaman.root, t: "Halaman", d: `${cms.pages.length} halaman • ${cms.pages.filter((p) => p.status === "PUBLISHED").length} terbit` }, { to: ROUTES.admin.konten.media, t: "Media", d: `${cms.media.length} berkas` }, { to: ROUTES.admin.pengaturan, t: "Pengaturan", d: "Profil & parameter koperasi" }];
  return (
    <div className="space-y-6">
      <PageHeader title="Konten Website" description="Kelola halaman publik dan media. Halaman baru berstatus draf sampai diterbitkan." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Halaman" value={cms.pages.length} /><StatCard label="Blok Konten" value={cms.blocks.length} /><StatCard label="Media" value={cms.media.length} /></div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{cards.map((c) => (<Link key={c.to} to={c.to} className="bg-white rounded-2xl p-5 border border-[#DCE3DE] shadow-xs hover:border-[#0B6B4F]/50 hover:shadow-md transition-all"><div className="font-bold text-sm text-[#17211C]">{c.t}</div><div className="text-xs text-[#526158] mt-1">{c.d}</div></Link>))}</div>
    </div>
  );
}
