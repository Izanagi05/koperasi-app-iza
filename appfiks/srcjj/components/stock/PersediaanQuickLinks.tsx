import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";

interface Props {
  itemCount: number;
  categoryCount: number;
  purchaseCount: number;
  saleCount: number;
}

export default function PersediaanQuickLinks({
  itemCount,
  categoryCount,
  purchaseCount,
  saleCount,
}: Props) {
  const links = [
    {
      to: ROUTES.admin.persediaan.barang.root,
      title: "Master Barang",
      description: `${itemCount} jenis barang`,
      icon: "📦",
    },
    {
      to: ROUTES.admin.persediaan.kategori,
      title: "Kategori Barang",
      description: `${categoryCount} kategori`,
      icon: "🏷️",
    },
    {
      to: ROUTES.admin.persediaan.pembelian.root,
      title: "Pembelian Barang",
      description: `${purchaseCount} dokumen pembelian`,
      icon: "🛒",
    },
    {
      to: ROUTES.admin.persediaan.penjualan.root,
      title: "Penjualan / Kasir",
      description: `${saleCount} dokumen penjualan`,
      icon: "🧾",
    },
    {
      to: ROUTES.admin.persediaan.mutasi,
      title: "Mutasi & Penyesuaian Stok",
      description: "Kartu stok dan stock opname",
      icon: "↕️",
    },
    {
      to: ROUTES.admin.persediaan.laporan,
      title: "Laporan Persediaan",
      description: "Rekap stok dan nilai persediaan",
      icon: "📊",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {links.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          className="group rounded-xl border border-[#DCE3DE] bg-white p-5 transition hover:border-[#09A46E]/50 hover:shadow-md"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="font-bold text-sm text-[#17211C]">
                {link.title}
              </div>
              <div className="mt-1 text-xs text-[#526158]">
                {link.description}
              </div>
            </div>

            <span className="text-xl">{link.icon}</span>
          </div>

          <div className="mt-4 text-xs font-semibold text-[#09A46E] group-hover:underline">
            Buka modul →
          </div>
        </Link>
      ))}
    </div>
  );
}