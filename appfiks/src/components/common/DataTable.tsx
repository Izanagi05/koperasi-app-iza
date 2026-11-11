import { useMemo, useState, type ReactNode } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconSearch } from "@/components/ui/Icons";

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
  pageSize = 15,
  onRowClick,
  toolbar,
  footer,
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
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q && searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(q)) : rows;
  }, [rows, query, searchText]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const align = (a?: string) => (a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left");

  return (
    <div className="space-y-3">
      {(searchText || toolbar) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
                className="w-full sm:w-64 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#E4EDE8] focus:border-[#09A46E] focus:outline-none focus:ring-2 focus:ring-[#09A46E]/10 bg-white"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
                <IconSearch size={14} />
              </span>
            </div>
          ) : (
            <span />
          )}
          {toolbar}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title={query ? "Tidak Ada Hasil" : emptyTitle}
          description={query ? "Tidak ditemukan data yang cocok dengan pencarian." : emptyDescription}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4EDE8] text-xs text-[#7A857F] uppercase tracking-wider">
                {columns.map((c) => (
                  <th key={c.key} className={`py-2.5 pr-3 font-medium ${align(c.align)} ${c.className ?? ""}`}>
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
                  className={`hover:bg-[#F2F6F4] transition-colors ${onRowClick ? "cursor-pointer" : ""}`}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={`py-3 pr-3 text-xs ${align(c.align)} ${c.className ?? ""}`}>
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
        <div className="flex items-center justify-between text-xs text-[#526158] pt-1">
          <span>
            Halaman {current} dari {pages} • {filtered.length} data
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={current <= 1}
              onClick={() => setPage(current - 1)}
              className="px-3 py-1.5 rounded-lg border border-[#E4EDE8] disabled:opacity-40 cursor-pointer hover:bg-[#E8F7F1]"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={current >= pages}
              onClick={() => setPage(current + 1)}
              className="px-3 py-1.5 rounded-lg border border-[#E4EDE8] disabled:opacity-40 cursor-pointer hover:bg-[#E8F7F1]"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
