import React from "react";
import { Card } from "@/components/common/PageHeader";
import { rp } from "@/utils/format";
import type { KeuanganTransaksi } from "@/types/cooperative-modules";
import type { KeuanganCategory } from "@/types/cooperative-extra";

interface Props {
  transactions: KeuanganTransaksi[];
  categories: KeuanganCategory[];
  startDate?: string;
  endDate?: string;
}

export const PendapatanBebanSummaryTable: React.FC<Props> = ({
  transactions,
  categories,
  startDate,
  endDate,
}) => {
  const postedTransactions = transactions.filter(
    (t) =>
      t.status === "POSTED" &&
      (!startDate || t.date >= startDate) &&
      (!endDate || t.date <= endDate),
  );

  const pendapatanCats = categories.filter((c) =>
    c.reportGroup.toUpperCase().includes("PENDAPATAN"),
  );
  const bebanCats = categories.filter((c) =>
    c.reportGroup.toUpperCase().includes("BEBAN"),
  );

  const getSumForCategory = (categoryId: string) => {
    return postedTransactions
      .filter((t) => t.categoryId === categoryId)
      .reduce((sum, t) => sum + t.amount, 0);
  };

  const totalPendapatan = pendapatanCats.reduce(
    (sum, c) => sum + getSumForCategory(c.id),
    0,
  );
  const totalBeban = bebanCats.reduce(
    (sum, c) => sum + getSumForCategory(c.id),
    0,
  );
  const sisaHasilUsaha = totalPendapatan - totalBeban;

  return (
    <Card
      title="Rincian Pendapatan & Beban Berjalan (PHU)"
      description="Akumulasi pendapatan operasional dan beban usaha berdasarkan transaksi yang telah dibukukan."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        {/* Kolom Pendapatan */}
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
            <span className="font-bold text-emerald-900 uppercase tracking-wide">
              Pos Pendapatan Koperasi
            </span>
            <span className="font-bold text-emerald-800 tabular-nums">
              {rp(totalPendapatan)}
            </span>
          </div>
          <table className="w-full text-left">
            <tbody className="divide-y divide-[#E8EEE9]">
              {pendapatanCats.map((c) => {
                const nominal = getSumForCategory(c.id);
                return (
                  <tr key={c.id} className="py-2 hover:bg-[#F8FAF7]">
                    <td className="py-2 text-[#17211C]">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-[10px] text-[#7A857F] font-mono">{c.code}</div>
                    </td>
                    <td className="py-2 text-right font-semibold tabular-nums text-emerald-700">
                      {rp(nominal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Kolom Beban */}
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-rose-200">
            <span className="font-bold text-rose-900 uppercase tracking-wide">
              Pos Beban Usaha & Operasional
            </span>
            <span className="font-bold text-rose-800 tabular-nums">
              {rp(totalBeban)}
            </span>
          </div>
          <table className="w-full text-left">
            <tbody className="divide-y divide-[#E8EEE9]">
              {bebanCats.map((c) => {
                const nominal = getSumForCategory(c.id);
                return (
                  <tr key={c.id} className="py-2 hover:bg-[#F8FAF7]">
                    <td className="py-2 text-[#17211C]">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-[10px] text-[#7A857F] font-mono">{c.code}</div>
                    </td>
                    <td className="py-2 text-right font-semibold tabular-nums text-rose-700">
                      {rp(nominal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Baris Total Net / Estimasi SHU */}
      <div className="mt-6 pt-4 border-t border-[#DCE3DE] flex items-center justify-between bg-[#F8FAF7] -mx-5 -mb-5 p-5 rounded-b-2xl">
        <div>
          <span className="text-sm font-bold text-[#17211C]">
            Estimasi Surplus Hasil Usaha Berjalan:
          </span>
          <span className="text-xs text-[#526158] block mt-0.5">
            Total Pendapatan dikurangi Total Beban Usaha
          </span>
        </div>
        <span
          className={`text-base font-extrabold tabular-nums ${
            sisaHasilUsaha >= 0 ? "text-emerald-800" : "text-rose-800"
          }`}
        >
          {rp(sisaHasilUsaha)}
        </span>
      </div>
    </Card>
  );
};
export default PendapatanBebanSummaryTable;

