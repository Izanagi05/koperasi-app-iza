
import { useEffect, useMemo, useState } from "react";

import ReportShell from "@/components/common/ReportShell";
import { SelectInput } from "@/components/common/Field";

import { useReportYear } from "@/hooks/useReportYear";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  fetchMonthlyPersediaanRecap,
} from "@/store/slices/persediaanSlice";

import { downloadCsv, rp } from "@/utils/format";

import type {
  MonthlyPersediaanRecapRow,
} from "@/services/api/unitUsahaApi";

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

type SumKey =
  | "openingValue"
  | "valueIn"
  | "valueOut"
  | "closingValue";

export default function AdminPersediaanLaporanPage() {
  const dispatch = useAppDispatch();

  const persediaan = useAppSelector(
    (state) => state.persediaan,
  );

  const { years, year, setYear } = useReportYear();

  const [month, setMonth] = useState(
    new Date().getMonth() + 1,
  );

  useEffect(() => {
    void dispatch(
      fetchMonthlyPersediaanRecap({
        year,
        month,
      }),
    );
  }, [dispatch, year, month]);

  const rows: MonthlyPersediaanRecapRow[] = useMemo(
    () => persediaan.monthlyRecap ?? [],
    [persediaan.monthlyRecap],
  );

  const sum = (key: SumKey) =>
    rows.reduce(
      (total, row) => total + Number(row[key] ?? 0),
      0,
    );

  const csv = () => {
    downloadCsv(
      `rekap-persediaan-${year}-${month}.csv`,
      [
        [
          "Kode",
          "Barang",
          "Stok Awal",
          "Masuk",
          "Keluar",
          "Stok Akhir",
          "Nilai Awal",
          "Nilai Masuk",
          "Nilai Keluar",
          "Nilai Akhir",
        ],
        ...rows.map((row) => [
          row.itemCode,
          row.itemName,
          row.openingQuantity,
          row.quantityIn,
          row.quantityOut,
          row.closingQuantity,
          row.openingValue,
          row.valueIn,
          row.valueOut,
          row.closingValue,
        ]),
      ],
    );
  };

  return (
    <ReportShell
      title="Rekap Persediaan Barang Dagangan"
      subtitle={`Bulan ${MONTHS[month - 1]} ${year}`}
      years={years}
      year={year}
      onYear={setYear}
      onCsv={csv}
    >
      <div className="mb-4 print:hidden">
        <SelectInput
          value={month}
          onChange={(event) =>
            setMonth(Number(event.target.value))
          }
          className="!w-auto"
        >
          {MONTHS.map((name, index) => (
            <option key={name} value={index + 1}>
              {name}
            </option>
          ))}
        </SelectInput>
      </div>

      {persediaan.error && (
        <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 print:hidden">
          {persediaan.error}
        </div>
      )}

      {persediaan.loadingMonthlyRecap ? (
        <div className="py-12 text-center text-sm text-gray-500">
          Memuat rekap persediaan...
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#17211C]/40 text-[10px] uppercase tracking-wider text-[#526158]">
                <th className="py-2 text-left">Kode</th>
                <th className="text-left">Barang</th>
                <th className="text-right">Stok Awal</th>
                <th className="text-right">Masuk</th>
                <th className="text-right">Keluar</th>
                <th className="text-right">Stok Akhir</th>
                <th className="text-right">Nilai Awal</th>
                <th className="text-right">Nilai Akhir</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F0F3EF]">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-[#7A857F]"
                  >
                    Tidak ada data persediaan pada periode ini.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.itemId}>
                    <td className="py-2 font-mono font-semibold">
                      {row.itemCode}
                    </td>

                    <td>{row.itemName}</td>

                    <td className="text-right tabular-nums">
                      {row.openingQuantity}
                    </td>

                    <td className="text-right tabular-nums text-emerald-700">
                      {row.quantityIn || "-"}
                    </td>

                    <td className="text-right tabular-nums text-rose-700">
                      {row.quantityOut || "-"}
                    </td>

                    <td className="text-right font-bold tabular-nums">
                      {row.closingQuantity}
                    </td>

                    <td className="text-right tabular-nums">
                      {rp(row.openingValue)}
                    </td>

                    <td className="text-right font-semibold tabular-nums">
                      {rp(row.closingValue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {rows.length > 0 && (
              <tfoot>
                <tr className="border-t border-[#17211C]/40 font-bold">
                  <td colSpan={6} className="pt-3">
                    Jumlah
                  </td>

                  <td className="pt-3 text-right tabular-nums">
                    {rp(sum("openingValue"))}
                  </td>

                  <td className="pt-3 text-right tabular-nums">
                    {rp(sum("closingValue"))}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      <p className="mt-4 text-[11px] text-[#7A857F] print:hidden">
        Pembelian barang bulan ini: {rp(sum("valueIn"))}
        {" • "}
        Barang keluar berdasarkan nilai HPP: {rp(sum("valueOut"))}.
      </p>
    </ReportShell>
  );
}
