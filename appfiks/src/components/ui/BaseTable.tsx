import { useId, useState, type ReactNode } from "react";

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

/**
 * Style tombol aksi.
 */
const actionVariantClasses: Record<
  BaseTableActionVariant,
  string
> = {
  primary:
    "border-[#09A46E] bg-[#09A46E] text-white hover:bg-[#078559]",

  secondary:
    "border-[#DCE3DE] bg-white text-[#526158] hover:bg-[#F2F6F4]",

  danger:
    "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",

  success:
    "border-[#09A46E]/25 bg-[#E8F7F1] text-[#087F5B] hover:bg-[#D4EFE4]",

  warning:
    "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
};

/**
 * Alignment kolom.
 */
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

/**
 * BaseTable generik.
 *
 * T merupakan tipe data setiap baris.
 */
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

  loading = false,
  loadingLabel = "Memuat data...",

  emptyTitle = "Tidak Ada Data",
  emptyDescription = "Belum ada data yang tersedia.",
  emptyIcon,

  pageSizeOptions = [10, 25, 50],
  defaultPageSize = 10,

  onRowClick,
  className = "",
}: BaseTableProps<T>) {
  const pageSizeId = useId();

  /**
   * State pencarian.
   */
  const [searchQuery, setSearchQuery] = useState("");

  /**
   * Filter awal.
   *
   * Prioritas:
   * 1. defaultFilterValue dari modul.
   * 2. Filter pertama.
   */
  const initialFilter =
    defaultFilterValue ?? filters?.[0]?.value ?? "";

  const [selectedFilter, setSelectedFilter] =
    useState(initialFilter);

  /**
   * State pagination.
   */
  const availablePageSizes =
    pageSizeOptions.length > 0
      ? pageSizeOptions
      : [10, 25, 50];

  const initialPageSize = availablePageSizes.includes(
    defaultPageSize,
  )
    ? defaultPageSize
    : availablePageSizes[0];

  const [pageSize, setPageSize] =
    useState(initialPageSize);

  const [currentPage, setCurrentPage] = useState(1);

  /**
   * Filter aktif.
   */
  const activeFilter = filters?.find(
    (filter) => filter.value === selectedFilter,
  );

  /**
   * Pencarian dan filter data.
   */
  const filteredData = data.filter((row) => {
    /**
     * Filter kategori.
     */
    if (
      activeFilter &&
      !activeFilter.all &&
      getFilterValue
    ) {
      if (
        getFilterValue(row) !== activeFilter.value
      ) {
        return false;
      }
    }

    /**
     * Pencarian.
     */
    if (searchQuery.trim() && searchableText) {
      const query = searchQuery.trim().toLowerCase();

      const searchableValue = searchableText(row)
        .toLowerCase();

      if (!searchableValue.includes(query)) {
        return false;
      }
    }

    return true;
  });

  /**
   * Perhitungan pagination.
   */
  const totalItems = filteredData.length;

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / pageSize),
  );

  const safeCurrentPage = Math.min(
    currentPage,
    totalPages,
  );

  const startIndex =
    (safeCurrentPage - 1) * pageSize;

  const endIndex = Math.min(
    startIndex + pageSize,
    totalItems,
  );

  /**
   * Data sesuai halaman aktif.
   */
  const paginatedData = filteredData.slice(
    startIndex,
    endIndex,
  );

  /**
   * Maksimal lima nomor halaman.
   */
  const maxVisiblePages = 5;

  let startPage = Math.max(
    1,
    safeCurrentPage -
      Math.floor(maxVisiblePages / 2),
  );

  let endPage = Math.min(
    totalPages,
    startPage + maxVisiblePages - 1,
  );

  startPage = Math.max(
    1,
    endPage - maxVisiblePages + 1,
  );

  const visiblePages = Array.from(
    {
      length: endPage - startPage + 1,
    },
    (_, index) => startPage + index,
  );

  /**
   * Handler pencarian.
   */
  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  /**
   * Handler filter.
   */
  const handleFilter = (value: string) => {
    setSelectedFilter(value);
    setCurrentPage(1);
  };

  /**
   * Handler jumlah baris.
   */
  const handlePageSize = (value: number) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  return (
    <div
      className={`min-w-0 rounded-[24px] border border-[#E4EDE8] bg-white p-5 shadow-xs space-y-4 sm:p-6 ${className}`}
    >
      {/* Header */}
      {(title || description || headerAction) && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            {title && (
              <h2 className="text-base font-bold text-[#17211C]">
                {title} ({totalItems})
              </h2>
            )}

            {description && (
              <p className="text-xs text-[#7A857F] mt-1">
                {description}
              </p>
            )}
          </div>

          {headerAction}
        </div>
      )}

      {/* Toolbar */}
      {(searchableText || filters?.length) && (
        <div className="flex flex-col gap-3">
          {/* Pencarian */}
          {searchableText && (
            <div className="flex justify-end">
              <input
                type="text"
                value={searchQuery}
                onChange={(event) =>
                  handleSearch(event.target.value)
                }
                placeholder={searchPlaceholder}
                className="w-full sm:w-64 px-3 py-2 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:outline-none focus:ring-2 focus:ring-[#09A46E]/10 bg-white"
              />
            </div>
          )}

          {/* Filter */}
          {filters && filters.length > 0 && (
            <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#E4EDE8] text-xs overflow-x-auto w-full">
              {filters.map((filter) => {
                const isActive =
                  selectedFilter === filter.value;

                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() =>
                      handleFilter(filter.value)
                    }
                    className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      isActive
                        ? "bg-white text-[#17211C] font-semibold shadow-xs"
                        : "text-[#526158] hover:text-[#17211C]"
                    }`}
                  >
                    {filter.label}

                    {filter.count !== undefined &&
                      ` (${filter.count})`}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Loading */}
      {loading && data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm font-semibold text-[#17211C]">
            {loadingLabel}
          </p>
        </div>
      ) : filteredData.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-12 text-center">
          {emptyIcon && (
            <div className="mb-3 text-[#7A857F]">
              {emptyIcon}
            </div>
          )}

          <h3 className="text-sm font-semibold text-[#17211C]">
            {emptyTitle}
          </h3>

          <p className="text-xs text-[#7A857F] mt-1 max-w-md">
            {searchQuery ||
            (activeFilter && !activeFilter.all)
              ? "Tidak ditemukan data yang sesuai dengan pencarian atau filter."
              : emptyDescription}
          </p>
        </div>
      ) : (
        <>
          {/* Tabel */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      className={`py-2.5 px-3 first:pl-0 font-medium whitespace-nowrap ${getAlignmentClass(
                        column.align,
                      )} ${column.headerClassName ?? ""}`}
                    >
                      {column.header}
                    </th>
                  ))}

                  {actions && actions.length > 0 && (
                    <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">
                      {actionHeader}
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0F3EF]">
                {paginatedData.map((row, index) => {
                  const visibleActions =
                    actions?.filter(
                      (action) => !action.hidden?.(row),
                    ) ?? [];

                  return (
                    <tr
                      key={rowKey(row)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`hover:bg-[#F2F6F4] transition-colors ${onRowClick ? "cursor-pointer" : ""}`}
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={`py-3 px-3 first:pl-0 ${getAlignmentClass(
                            column.align,
                          )} ${column.className ?? ""}`}
                        >
                          {column.render(
                            row,
                            startIndex + index,
                          )}
                        </td>
                      ))}

                      {/* Aksi per baris */}
                      {actions && actions.length > 0 && (
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          {visibleActions.length > 0 ? (
                            <div className="flex items-center justify-end gap-1.5">
                              {visibleActions.map(
                                (action, actionIndex) => (
                                  <button
                                    key={`${action.label}-${actionIndex}`}
                                    type="button"
                                    title={action.label}
                                    disabled={action.disabled?.(row)}
                                    onClick={() =>
                                      action.onClick(row)
                                    }
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                      actionVariantClasses[
                                        action.variant ??
                                          "secondary"
                                      ]
                                    } ${action.className ?? ""}`}
                                  >
                                    {action.icon}
                                    {action.label}
                                  </button>
                                ),
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-[#A0AAA4]">
                              -
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#F0F3EF] pt-4">
            {/* Informasi data */}
            <div className="flex flex-col sm:flex-row items-center gap-3 text-xs text-[#7A857F]">
              <span>
                Menampilkan{" "}
                <span className="font-semibold text-[#17211C]">
                  {startIndex + 1}-{endIndex}
                </span>{" "}
                dari{" "}
                <span className="font-semibold text-[#17211C]">
                  {totalItems}
                </span>{" "}
                data
              </span>

              {/* Jumlah baris */}
              <div className="flex items-center gap-2">
                <label htmlFor={pageSizeId}>
                  Baris:
                </label>

                <select
                  id={pageSizeId}
                  value={pageSize}
                  onChange={(event) =>
                    handlePageSize(
                      Number(event.target.value),
                    )
                  }
                  className="px-2 py-1.5 rounded-lg border border-[#DCE3DE] bg-white text-[#17211C] focus:outline-none focus:border-[#09A46E]"
                >
                  {availablePageSizes.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Navigasi Halaman */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeCurrentPage === 1}
                onClick={() =>
                  setCurrentPage(safeCurrentPage - 1)
                }
                className="px-3 py-1.5 rounded-lg border border-[#DCE3DE] text-xs font-medium text-[#526158] hover:bg-[#F2F6F4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Sebelumnya
              </button>

              {/* Halaman pertama */}
              {startPage > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(1)}
                    className="w-8 h-8 rounded-lg border border-[#DCE3DE] text-xs text-[#526158] hover:bg-[#F2F6F4]"
                  >
                    1
                  </button>

                  {startPage > 2 && (
                    <span className="px-1 text-xs text-[#7A857F]">
                      ...
                    </span>
                  )}
                </>
              )}

              {/* Nomor halaman */}
              {visiblePages.map((page) => (
                <button
                  key={page}
                  type="button"
                  aria-current={
                    safeCurrentPage === page
                      ? "page"
                      : undefined
                  }
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg border text-xs font-semibold transition-colors ${
                    safeCurrentPage === page
                      ? "bg-[#09A46E] text-white border-[#09A46E]"
                      : "border-[#DCE3DE] text-[#526158] hover:bg-[#F2F6F4]"
                  }`}
                >
                  {page}
                </button>
              ))}

              {/* Halaman terakhir */}
              {endPage < totalPages && (
                <>
                  {endPage < totalPages - 1 && (
                    <span className="px-1 text-xs text-[#7A857F]">
                      ...
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage(totalPages)
                    }
                    className="w-8 h-8 rounded-lg border border-[#DCE3DE] text-xs text-[#526158] hover:bg-[#F2F6F4]"
                  >
                    {totalPages}
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={
                  safeCurrentPage === totalPages
                }
                onClick={() =>
                  setCurrentPage(safeCurrentPage + 1)
                }
                className="px-3 py-1.5 rounded-lg border border-[#DCE3DE] text-xs font-medium text-[#526158] hover:bg-[#F2F6F4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Selanjutnya
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

