import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { RefreshButton } from "@/components/ui/RefreshButton";

export type Column<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
};

export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchText,
  searchPlaceholder = "Cari...",
  emptyTitle = "Belum Ada Data",
  emptyDescription,
  pageSize: defaultPageSize = 15,
  onRowClick,
  toolbar,
  footer,
  onRefresh,
  refreshCooldown = 3,
  loading = false,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  toolbar?: ReactNode;
  footer?: ReactNode;
  onRefresh?: () => void | Promise<void>;
  refreshCooldown?: number;
  loading?: boolean;
}) {
  const topRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(defaultPageSize);

  const pageSizeOptions = useMemo(() => {
    const base = [10, 15, 25, 50];
    if (!base.includes(defaultPageSize)) {
      return [...base, defaultPageSize].sort((a, b) => a - b);
    }
    return base;
  }, [defaultPageSize]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q && searchText
      ? rows.filter((r) => searchText(r).toLowerCase().includes(q))
      : rows;
  }, [rows, query, searchText]);

  const totalItems = filtered.length;
  const pages = Math.max(1, Math.ceil(totalItems / rowsPerPage));
  const current = Math.min(page, pages);
  const startIndex = (current - 1) * rowsPerPage;
  const visible = filtered.slice(startIndex, startIndex + rowsPerPage);

  const pageNumbers = useMemo(() => {
    if (pages <= 7) {
      return Array.from({ length: pages }, (_, i) => i + 1);
    }
    if (current <= 4) {
      return [1, 2, 3, 4, 5, "...", pages];
    }
    if (current >= pages - 3) {
      return [1, "...", pages - 4, pages - 3, pages - 2, pages - 1, pages];
    }
    return [1, "...", current - 1, current, current + 1, "...", pages];
  }, [current, pages]);

  const align = (a?: string) =>
    a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left";

  const handlePageChange = (target: number) => {
    const valid = Math.max(1, Math.min(target, pages));
    setPage(valid);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div ref={topRef} className="space-y-3.5">
      {(searchText || toolbar || onRefresh || totalItems > 0) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 flex-wrap">
          {searchText ? (
            <div className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full sm:w-64 pl-8 pr-7 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:outline-none bg-[#F8FAF7] text-[#17211C]"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
                <Search size={14} />
              </span>
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {totalItems > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-[#526158]">
                <span className="text-[11px] font-medium text-[#7A857F]">
                  Baris:
                </span>
                <div className="inline-flex bg-[#F0F3EF] p-0.5 rounded-lg border border-[#DCE3DE]">
                  {pageSizeOptions.map((limit) => (
                    <button
                      key={limit}
                      type="button"
                      onClick={() => {
                        setRowsPerPage(limit);
                        setPage(1);
                      }}
                      className={`px-2 py-0.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        rowsPerPage === limit
                          ? "bg-white text-[#075D20] shadow-2xs font-bold"
                          : "text-[#7A857F] hover:text-[#17211C]"
                      }`}
                    >
                      {limit}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {onRefresh && (
              <RefreshButton
                onRefresh={onRefresh}
                loading={loading}
                cooldownSeconds={refreshCooldown}
                size="sm"
              />
            )}

            {toolbar}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title={query ? "Tidak Ada Hasil" : emptyTitle}
          description={
            query
              ? "Tidak ditemukan data yang cocok dengan pencarian."
              : emptyDescription
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#DCE3DE]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAF7] text-xs font-bold text-[#526158] uppercase tracking-wider border-b border-[#DCE3DE]">
              <tr>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    className={`py-3 px-4 font-bold whitespace-nowrap ${align(
                      c.align,
                    )} ${c.className ?? ""}`}
                  >
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F3EF]">
              {visible.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`hover:bg-[#F8FAF7] transition-colors ${
                    onRowClick ? "cursor-pointer" : ""
                  }`}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`py-3 px-4 text-xs ${align(c.align)} ${
                        c.className ?? ""
                      }`}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {footer}
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#526158] pt-1">
          <span>
            Menampilkan{" "}
            <strong className="text-[#17211C]">
              {startIndex + 1} – {Math.min(startIndex + rowsPerPage, totalItems)}
            </strong>{" "}
            dari <strong className="text-[#17211C]">{totalItems}</strong> data (
            Halaman <strong className="text-[#17211C]">{current}</strong> dari{" "}
            <strong className="text-[#17211C]">{pages}</strong>)
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={current <= 1}
              onClick={() => handlePageChange(1)}
              className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Halaman Pertama"
            >
              <ChevronsLeft size={15} />
            </button>
            <button
              type="button"
              disabled={current <= 1}
              onClick={() => handlePageChange(current - 1)}
              className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Halaman Sebelumnya"
            >
              <ChevronLeft size={15} />
            </button>

            <div className="flex items-center gap-1 px-1">
              {pageNumbers.map((p, idx) => {
                if (p === "...") {
                  return (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-2 text-stone-400 text-xs"
                    >
                      ...
                    </span>
                  );
                }
                const pageNum = Number(p);
                const isCurrent = pageNum === current;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => handlePageChange(pageNum)}
                    className={`min-w-7 h-7 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[#09A46E] text-white shadow-xs font-bold"
                        : "bg-white border border-[#DCE3DE] text-[#526158] hover:bg-[#F8FAF7] hover:text-[#17211C]"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={current >= pages}
              onClick={() => handlePageChange(current + 1)}
              className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Halaman Berikutnya"
            >
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              disabled={current >= pages}
              onClick={() => handlePageChange(pages)}
              className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Halaman Terakhir"
            >
              <ChevronsRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
