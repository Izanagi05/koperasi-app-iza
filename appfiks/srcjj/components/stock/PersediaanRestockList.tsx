import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import type { PersediaanItemView } from "@/services/ops/persediaanOps";

interface Props {
  items: PersediaanItemView[];
}

export default function PersediaanRestockList({ items }: Props) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#DCE3DE] bg-white">
      <div className="flex items-center justify-between border-b border-[#F0F3EF] px-5 py-4">
        <div>
          <h3 className="font-bold text-sm text-[#17211C]">
            Perlu Restok
          </h3>
          <p className="mt-1 text-xs text-[#7A857F]">
            Barang yang stoknya mencapai batas minimum.
          </p>
        </div>

        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          {items.length} Barang
        </span>
      </div>

      {items.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-[#526158]">
          Tidak ada barang yang mencapai batas minimum stok.
        </div>
      ) : (
        <div className="divide-y divide-[#F0F3EF]">
          {items.map((item) => (
            <Link
              key={item.id}
              to={ROUTES.admin.persediaan.barang.detail.replace(
                ":id",
                item.id,
              )}
              className="flex flex-col justify-between gap-2 px-5 py-3 transition hover:bg-[#F8FAF7] sm:flex-row sm:items-center"
            >
              <div>
                <div className="font-mono text-xs font-semibold text-[#09A46E]">
                  {item.code}
                </div>
                <div className="mt-0.5 text-sm font-semibold text-[#17211C]">
                  {item.name}
                </div>
              </div>

              <div className="text-sm font-semibold text-amber-700">
                {item.currentStock} {item.unit}
                <span className="ml-1 text-xs font-normal text-[#7A857F]">
                  (Minimum {item.minimumStock})
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}