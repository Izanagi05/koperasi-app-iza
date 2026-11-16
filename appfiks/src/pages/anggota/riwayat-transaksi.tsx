import { useState } from "react";
import { useAppSelector } from "@/store/hooks";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { MemberTransactionsSkeleton } from "@/components/ui/Skeleton";
import {
  IconSearch,
  IconTransaksi,
  IconArrowDownLeft,
  IconArrowUpRight,
} from "@/components/ui/Icons";

export default function AnggotaRiwayatTransaksiPage() {
  const currentPengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const anggota = useAppSelector((state) => state.anggota.allItems);
  const simpanan = useAppSelector((state) => state.simpanan.allItems);
  const pinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const cashTransaksi = useAppSelector((state) => state.keuangan.cashTransactions);
  const loadingSimpanan = useAppSelector((state) => state.simpanan.loadingAll);
  const loadingPinjaman = useAppSelector((state) => state.pinjaman.loadingAll);

  const anggotaProfile = anggota.find(
    (m) =>
      m.userId === currentPengguna.id ||
      m.id === currentPengguna.memberId,
  );

  const anggotaId = anggotaProfile?.id || "MEM-001";

  const [filterType, setFilterType] = useState<
    "ALL" | "SAVINGS" | "LOANS"
  >("ALL");

  const [searchQuery, setSearchQuery] = useState("");

  if ((loadingSimpanan || loadingPinjaman) && simpanan.length === 0 && pinjaman.length === 0) {
    return <MemberTransactionsSkeleton />;
  }

  const anggotaSimpanan = simpanan.filter(
    (s) => s.memberId === anggotaId,
  );

  const anggotaCash = cashTransaksi.filter((c) => {
    const dataPinjaman = pinjaman.find(
      (l) =>
        l.id === c.relatedId &&
        l.memberId === anggotaId,
    );

    return !!dataPinjaman || c.relatedId === anggotaId;
  });

  interface MergedTx {
    id: string;
    ref: string;
    date: string;
    title: string;
    category: string;
    amount: number;
    type: "IN" | "OUT";
    author: string;
  }

  const mergedList: MergedTx[] = [
    ...anggotaSimpanan.map((s) => ({
      id: s.id,
      ref: s.referenceNumber,
      date: s.transactionDate,
      title:
        s.type === "POKOK"
          ? "Setoran Simpanan Pokok"
          : "Setoran Simpanan Wajib",
      category: "SIMPANAN",
      amount: s.amount,
      type: "IN" as const,
      author: s.recordedBy,
    })),

    ...anggotaCash.map((c) => ({
      id: c.id,
      ref: c.referenceNumber,
      date: c.date,
      title: c.description,
      category: "PINJAMAN",
      amount: c.amount,
      type:
        c.type === "INCOME"
          ? ("IN" as const)
          : ("OUT" as const),
      author: c.recordedBy,
    })),
  ].sort(
    (a, b) =>
      new Date(b.date).getTime() -
      new Date(a.date).getTime(),
  );

  const filteredList = mergedList.filter((tx) => {
    if (
      filterType === "SAVINGS" &&
      tx.category !== "SIMPANAN"
    ) {
      return false;
    }

    if (
      filterType === "LOANS" &&
      tx.category !== "PINJAMAN"
    ) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();

      return (
        tx.ref.toLowerCase().includes(q) ||
        tx.title.toLowerCase().includes(q) ||
        tx.author.toLowerCase().includes(q)
      );
    }

    return true;
  });

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">
            Riwayat Transaksi Keuangan
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Seluruh catatan mutasi simpanan, pencairan pinjaman,
            dan cicilan yang tercatat resmi di buku kas koperasi.
          </p>
        </div>

        {/* Filter & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          <div className="relative">
            <input
              type="text"
              placeholder="Cari transaksi / bukti..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-56 pl-8 pr-3 py-2 text-xs bg-[#F8FAF7] border border-[#DCE3DE] rounded-xl focus:outline-none focus:border-[#09A46E]"
            />

            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
              <IconSearch size={14} />
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
            <button
              type="button"
              onClick={() => setFilterType("ALL")}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                filterType === "ALL"
                  ? "bg-white text-[#17211C] font-semibold shadow-xs"
                  : "text-[#526158] hover:text-[#17211C]"
              }`}
            >
              Semua ({mergedList.length})
            </button>

            <button
              type="button"
              onClick={() => setFilterType("SAVINGS")}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                filterType === "SAVINGS"
                  ? "bg-white text-[#17211C] font-semibold shadow-xs"
                  : "text-[#526158] hover:text-[#17211C]"
              }`}
            >
              Simpanan
            </button>

            <button
              type="button"
              onClick={() => setFilterType("LOANS")}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                filterType === "LOANS"
                  ? "bg-white text-[#17211C] font-semibold shadow-xs"
                  : "text-[#526158] hover:text-[#17211C]"
              }`}
            >
              Pinjaman
            </button>
          </div>
        </div>
      </div>

      {/* Tabel Mutasi */}
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        {filteredList.length === 0 ? (
          <EmptyState
            icon={<IconTransaksi size={28} />}
            title="Tidak Ada Riwayat Transaksi"
            description={
              searchQuery
                ? "Tidak ditemukan transaksi yang cocok dengan kata kunci pencarian."
                : "Belum ada mutasi keuangan yang tercatat untuk filter ini."
            }
          />
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">
                      Tanggal
                    </th>
                    <th className="py-2.5 font-medium">
                      No. Bukti
                    </th>
                    <th className="py-2.5 font-medium">
                      Kategori
                    </th>
                    <th className="py-2.5 font-medium">
                      Deskripsi Transaksi
                    </th>
                    <th className="py-2.5 font-medium">
                      Petugas
                    </th>
                    <th className="py-2.5 font-medium text-right">
                      Nominal
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredList.map((tx) => {
                    const isInflow = tx.type === "IN";

                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-[#F8FAF7] transition-colors"
                      >
                        <td className="py-3 text-xs text-[#526158] whitespace-nowrap">
                          {tx.date}
                        </td>

                        <td className="py-3 font-mono text-xs text-[#09A46E] font-semibold whitespace-nowrap">
                          {tx.ref}
                        </td>

                        <td className="py-3 whitespace-nowrap">
                          <Badge
                            variant={
                              tx.category === "SIMPANAN"
                                ? "emerald"
                                : "info"
                            }
                            size="sm"
                          >
                            {tx.category}
                          </Badge>
                        </td>

                        <td className="py-3 text-xs text-[#17211C] font-medium">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`p-1 rounded-md ${
                                isInflow
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {isInflow ? (
                                <IconArrowDownLeft size={12} />
                              ) : (
                                <IconArrowUpRight size={12} />
                              )}
                            </span>

                            <span>{tx.title}</span>
                          </div>
                        </td>

                        <td className="py-3 text-xs text-[#526158] whitespace-nowrap">
                          {tx.author}
                        </td>

                        <td
                          className={`py-3 text-right font-bold font-mono whitespace-nowrap tabular-nums ${
                            isInflow
                              ? "text-emerald-700"
                              : "text-stone-900"
                          }`}
                        >
                          {isInflow ? "+" : "-"}Rp
                          {tx.amount.toLocaleString("id-ID")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="sm:hidden space-y-3">
              {filteredList.map((tx) => {
                const isInflow = tx.type === "IN";

                return (
                  <div
                    key={tx.id}
                    className="p-4 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]/80 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#09A46E]">
                          {tx.ref}
                        </span>

                        <Badge
                          variant={
                            tx.category === "SIMPANAN"
                              ? "emerald"
                              : "info"
                          }
                          size="sm"
                        >
                          {tx.category}
                        </Badge>
                      </div>

                      <span className="text-[11px] text-[#7A857F]">
                        {tx.date}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-medium text-[#17211C]">
                      <span
                        className={`p-1 rounded-md shrink-0 ${
                          isInflow
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isInflow ? (
                          <IconArrowDownLeft size={12} />
                        ) : (
                          <IconArrowUpRight size={12} />
                        )}
                      </span>

                      <span>{tx.title}</span>
                    </div>

                    <div className="pt-2 border-t border-[#DCE3DE]/60 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-[#7A857F]">
                        Petugas: {tx.author}
                      </span>

                      <span
                        className={`font-mono font-bold text-sm ${
                          isInflow
                            ? "text-emerald-700"
                            : "text-stone-900"
                        }`}
                      >
                        {isInflow ? "+" : "-"}Rp
                        {tx.amount.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}