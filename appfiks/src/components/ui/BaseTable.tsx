import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  X,
} from "lucide-react";
import { RefreshButton } from "./RefreshButton";
import { EmptyState } from "./EmptyState";

/**
 * Konfigurasi kolom tabel.
 */
export interface BaseTableColumn<T> {
  key: string;
  header: string;
  render: (row: T, index: number) => ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
  headerClassName?: string;
}

/**
 * Konfigurasi filter tabel.
 */
export interface BaseTableFilter {
  value: string;
  label: string;
  count?: number;
  all?: boolean;
}

/**
 * Variasi tampilan tombol aksi.
 */
export type BaseTableActionVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "success"
  | "warning";

/**
 * Konfigurasi aksi per baris.
 */
export interface BaseTableAction<T> {
  label: string;
  onClick: (row: T) => void;
  icon?: ReactNode;
  variant?: BaseTableActionVariant;
  disabled?: (row: T) => boolean;
  hidden?: (row: T) => boolean;
  className?: string;
}

/**
 * Props BaseTable.
 */
export interface BaseTableProps<T> {
  data: T[];
  columns: BaseTableColumn<T>[];
  rowKey: (row: T) => string | number;

  title?: string;
  description?: string;
  headerAction?: ReactNode;

  searchableText?: (row: T) => string;
  searchPlaceholder?: string;

  filters?: BaseTableFilter[];
  getFilterValue?: (row: T) => string;

  /**
   * Menentukan filter awal.
   * Contoh: "pending", "active", atau "ALL".
   */
  defaultFilterValue?: string;

  actions?: BaseTableAction<T>[];
  actionHeader?: string;

  /**
   * Handler untuk menyegarkan data tabel.
   * Dilengkapi proteksi jeda interval (cooldown) anti-spam 3 detik.
   */
  onRefresh?: () => void | Promise<void>;
  refreshCooldown?: number;

  loading?: boolean;
  loadingLabel?: string;

  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: ReactNode;

  pageSizeOptions?: number[];
  defaultPageSize?: number;

  toolbarLayout?: "stacked" | "inline" | string;
  showFilterCount?: boolean;
  showTotalCount?: boolean;
  onRowClick?: (row: T) => void;

  className?: string;
}

type ViewMode = "paginate" | "load_more";

const actionVariantClasses: Record<BaseTableActionVariant, string> = {
  primary:
    "border-[#09A46E] bg-[#09A46E] text-white hover:bg-[#078559] shadow-2xs",
  secondary:
    "border-[#DCE3DE] bg-white text-[#526158] hover:text-[#17211C] hover:bg-[#F8FAF7]",
  danger:
    "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
  warning:
    "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
};

function getAlignmentClass(
  align: "left" | "center" | "right" = "left",
) {
  switch (align) {
    case "center":
      return "text-center";
    case "right":
      return "text-right";
    default:
      return "text-left";
  }
}

export function BaseTable<T>({
  data,
  columns,
  rowKey,

  title,
  description,
  headerAction,

  searchableText,
  searchPlaceholder = "Cari data...",

  filters,
  getFilterValue,
  defaultFilterValue,

  actions,
  actionHeader = "Aksi",

  onRefresh,
  refreshCooldown = 3,

  loading = false,
  loadingLabel = "Memuat data...",

  emptyTitle = "Tidak Ada Data",
  emptyDescription = "Belum ada data yang tersedia.",
  emptyIcon,

  pageSizeOptions = [10, 15, 25, 50],
  defaultPageSize = 15,

  onRowClick,
  showTotalCount = true,
  className = "",
}: BaseTableProps<T>) {
  const tableTopRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const initialFilter = defaultFilterValue ?? filters?.[0]?.value ?? "";
  const [selectedFilter, setSelectedFilter] = useState(initialFilter);

  const availablePageSizes =
    pageSizeOptions.length > 0 ? pageSizeOptions : [10, 15, 25, 50];
  const initialPageSize = availablePageSizes.includes(defaultPageSize)
    ? defaultPageSize
    : availablePageSizes[0];

  const [viewMode, setViewMode] = useState<ViewMode>("paginate");
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [currentPage, setCurrentPage] = useState(1);
  const [visibleCount, setVisibleCount] = useState(initialPageSize);
  const [jumpPageInput, setJumpPageInput] = useState("");

  const activeFilter = filters?.find(
    (filter) => filter.value === selectedFilter,
  );

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (activeFilter && !activeFilter.all && getFilterValue) {
        if (getFilterValue(row) !== activeFilter.value) {
          return false;
        }
      }

      if (searchQuery.trim() && searchableText) {
        const query = searchQuery.trim().toLowerCase();
        if (!searchableText(row).toLowerCase().includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [data, activeFilter, getFilterValue, searchQuery, searchableText]);

  const totalItems = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const displayedData = useMemo(() => {
    if (viewMode === "load_more") {
      return filteredData.slice(0, visibleCount);
    }
    return filteredData.slice(startIndex, endIndex);
  }, [filteredData, viewMode, visibleCount, startIndex, endIndex]);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (safeCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages];
    }
    if (safeCurrentPage >= totalPages - 3) {
      return [
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }
    return [
      1,
      "...",
      safeCurrentPage - 1,
      safeCurrentPage,
      safeCurrentPage + 1,
      "...",
      totalPages,
    ];
  }, [safeCurrentPage, totalPages]);

  const scrollToTop = () => {
    tableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    setVisibleCount(pageSize);
  };

  const handleFilter = (value: string) => {
    setSelectedFilter(value);
    setCurrentPage(1);
    setVisibleCount(pageSize);
  };

  const handlePageSize = (value: number) => {
    setPageSize(value);
    setCurrentPage(1);
    setVisibleCount(value);
  };

  const handlePageChange = (page: number) => {
    const valid = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(valid);
    scrollToTop();
  };

  const handleJumpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const target = parseInt(jumpPageInput, 10);
    if (!isNaN(target) && target >= 1 && target <= totalPages) {
      handlePageChange(target);
      setJumpPageInput("");
    }
  };

  return (
    <div
      ref={tableTopRef}
      className={`bg-white rounded-2xl p-5 sm:p-6 border border-[#DCE3DE] shadow-xs space-y-4 ${className}`}
    >
      {/* ─── Header & Control Bar ─── */}
      {(title || description || headerAction || searchableText || onRefresh) && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-black text-[#17211C]">{title}</h2>
                {showTotalCount && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E8F7F1] text-[#075D20] border border-[#09A46E]/30 tabular-nums">
                    {totalItems} Data
                  </span>
                )}
              </div>
            )}
            {description && (
              <p className="text-xs text-[#526158] mt-1">{description}</p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-wrap">
            {/* Search Box with Icon & Clear */}
            {searchableText && (
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full sm:w-64 pl-8 pr-7 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:outline-none bg-[#F8FAF7] text-[#17211C]"
                />
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
                  <Search size={14} />
                </span>
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            {/* View Mode Toggle: Pagination vs Load More */}
            {totalItems > 0 && (
              <div className="flex items-center bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode("paginate")}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    viewMode === "paginate"
                      ? "bg-white text-[#075D20] shadow-xs font-bold"
                      : "text-[#526158] hover:text-[#17211C]"
                  }`}
                >
                  Paginasi Halaman
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("load_more");
                    setVisibleCount(pageSize);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    viewMode === "load_more"
                      ? "bg-white text-[#075D20] shadow-xs font-bold"
                      : "text-[#526158] hover:text-[#17211C]"
                  }`}
                >
                  Muat Bertahap
                </button>
              </div>
            )}

            {/* Page Size Segmented Pills */}
            {totalItems > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-[#526158]">
                <span className="text-[11px] font-medium text-[#7A857F]">
                  Baris:
                </span>
                <div className="inline-flex bg-[#F0F3EF] p-0.5 rounded-lg border border-[#DCE3DE]">
                  {availablePageSizes.map((limit) => (
                    <button
                      key={limit}
                      type="button"
                      onClick={() => handlePageSize(limit)}
                      className={`px-2 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        pageSize === limit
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

            {headerAction}
          </div>
        </div>
      )}

      {/* ─── Filter Pills ─── */}
      {filters && filters.length > 0 && (
        <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs overflow-x-auto w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filters.map((filter) => {
            const isActive = selectedFilter === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => handleFilter(filter.value)}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all whitespace-nowrap ${
                  isActive
                    ? "bg-white text-[#075D20] font-bold shadow-xs"
                    : "text-[#526158] hover:text-[#17211C]"
                }`}
              >
                {filter.label}
                {filter.count !== undefined && ` (${filter.count})`}
              </button>
            );
          })}
        </div>
      )}

      {/* ─── Status Subtitle Bar ─── */}
      {totalItems > 0 && (
        <div className="flex flex-wrap items-center justify-between text-xs text-[#526158] pt-1 border-t border-[#F0F3EF] gap-2">
          <span>
            Menampilkan{" "}
            <strong className="text-[#17211C]">
              {viewMode === "paginate"
                ? `${startIndex + 1} – ${endIndex}`
                : `1 – ${Math.min(visibleCount, totalItems)}`}
            </strong>{" "}
            dari <strong className="text-[#17211C]">{totalItems}</strong> data
          </span>
          <span className="text-[11px] text-[#7A857F]">
            Mode:{" "}
            {viewMode === "paginate" ? "Paginasi Halaman" : "Muat Bertahap"} (@
            {pageSize} baris)
          </span>
        </div>
      )}

      {/* ─── Table Content ─── */}
      {loading && data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-7 h-7 rounded-full border-2 border-[#E8F7F1] border-t-[#09A46E] animate-spin mb-3" />
          <p className="text-sm font-semibold text-[#17211C]">{loadingLabel}</p>
        </div>
      ) : filteredData.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={
            searchQuery || (activeFilter && !activeFilter.all)
              ? "Tidak ditemukan data yang sesuai dengan kriteria pencarian atau filter."
              : emptyDescription
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-[#DCE3DE]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAF7] text-xs font-bold text-[#526158] uppercase tracking-wider border-b border-[#DCE3DE]">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      className={`py-3.5 px-4 font-bold whitespace-nowrap ${getAlignmentClass(
                        column.align,
                      )} ${column.headerClassName ?? ""}`}
                    >
                      {column.header}
                    </th>
                  ))}

                  {actions && actions.length > 0 && (
                    <th className="py-3.5 px-4 font-bold text-right whitespace-nowrap">
                      {actionHeader}
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0F3EF]">
                {displayedData.map((row, index) => {
                  const visibleActions =
                    actions?.filter((action) => !action.hidden?.(row)) ?? [];
                  const globalIdx =
                    viewMode === "paginate" ? startIndex + index : index;

                  return (
                    <tr
                      key={rowKey(row)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`hover:bg-[#F8FAF7] transition-colors ${
                        onRowClick ? "cursor-pointer" : ""
                      }`}
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={`py-3.5 px-4 ${getAlignmentClass(
                            column.align,
                          )} ${column.className ?? ""}`}
                        >
                          {column.render(row, globalIdx)}
                        </td>
                      ))}

                      {actions && actions.length > 0 && (
                        <td
                          className="py-3.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {visibleActions.length > 0 ? (
                            <div className="flex items-center justify-end gap-1.5">
                              {visibleActions.map((action, actionIndex) => (
                                <button
                                  key={`${action.label}-${actionIndex}`}
                                  type="button"
                                  title={action.label}
                                  disabled={action.disabled?.(row)}
                                  onClick={() => action.onClick(row)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                    actionVariantClasses[
                                      action.variant ?? "secondary"
                                    ]
                                  } ${action.className ?? ""}`}
                                >
                                  {action.icon}
                                  {action.label}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-[#A0AAA4]">-</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ─── Dual-Mode Navigation Controls ─── */}
          {totalItems > 0 && (
            <div className="pt-2 border-t border-[#F0F3EF]">
              {viewMode === "paginate" ? (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
                  <div className="flex items-center gap-3 text-xs text-[#526158]">
                    <span>
                      Halaman{" "}
                      <strong className="text-[#17211C]">
                        {safeCurrentPage}
                      </strong>{" "}
                      dari{" "}
                      <strong className="text-[#17211C]">{totalPages}</strong>
                    </span>

                    {totalPages > 3 && (
                      <form
                        onSubmit={handleJumpSubmit}
                        className="flex items-center gap-1.5"
                      >
                        <span className="text-stone-400">|</span>
                        <span className="text-[11px] text-[#7A857F]">
                          Lompat:
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={totalPages}
                          value={jumpPageInput}
                          onChange={(e) => setJumpPageInput(e.target.value)}
                          placeholder={String(safeCurrentPage)}
                          className="w-12 px-1.5 py-0.5 text-xs text-center rounded border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none bg-[#F8FAF7]"
                        />
                        <button
                          type="submit"
                          className="px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-[#17211C] text-[11px] font-semibold cursor-pointer"
                        >
                          Go
                        </button>
                      </form>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handlePageChange(1)}
                      disabled={safeCurrentPage === 1}
                      className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      title="Halaman Pertama"
                    >
                      <ChevronsLeft size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePageChange(safeCurrentPage - 1)}
                      disabled={safeCurrentPage === 1}
                      className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      title="Halaman Sebelumnya"
                    >
                      <ChevronLeft size={16} />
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
                        const isCurrent = pageNum === safeCurrentPage;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => handlePageChange(pageNum)}
                            aria-current={isCurrent ? "page" : undefined}
                            className={`min-w-8 h-8 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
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
                      onClick={() => handlePageChange(safeCurrentPage + 1)}
                      disabled={safeCurrentPage === totalPages}
                      className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      title="Halaman Berikutnya"
                    >
                      <ChevronRight size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePageChange(totalPages)}
                      disabled={safeCurrentPage === totalPages}
                      className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      title="Halaman Terakhir"
                    >
                      <ChevronsRight size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 py-3 text-center">
                  <div className="w-full max-w-md space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#526158]">
                      <span>Progres Data Ditampilkan</span>
                      <span className="font-semibold text-[#17211C]">
                        {Math.min(visibleCount, totalItems)} / {totalItems} data (
                        {Math.round(
                          (Math.min(visibleCount, totalItems) / totalItems) *
                            100,
                        )}
                        %)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#09A46E] rounded-full transition-all duration-300"
                        style={{
                          width: `${
                            (Math.min(visibleCount, totalItems) / totalItems) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  {visibleCount < totalItems ? (
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleCount((prev) =>
                            Math.min(prev + pageSize, totalItems),
                          )
                        }
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#09A46E] hover:bg-[#078559] text-white font-semibold text-xs shadow-sm cursor-pointer transition-all"
                      >
                        <ChevronDown size={15} />
                        <span>
                          Lihat {Math.min(pageSize, totalItems - visibleCount)}{" "}
                          Data Lainnya
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVisibleCount(totalItems)}
                        className="text-xs font-semibold px-4 py-2 rounded-xl border border-[#DCE3DE] bg-white hover:bg-[#F8FAF7] text-[#17211C] cursor-pointer transition-colors"
                      >
                        Tampilkan Semua Sekaligus ({totalItems})
                      </button>
                    </div>
                  ) : (
                    <div className="pt-1 text-xs text-[#526158] flex items-center gap-2">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                      <span>
                        Seluruh {totalItems} data telah dimuat lengkap.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
