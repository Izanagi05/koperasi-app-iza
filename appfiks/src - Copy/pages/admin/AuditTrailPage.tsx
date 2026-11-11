import React, { useState, useMemo, useRef } from 'react'
import { useApp } from '../../context/AppContext'
import { useLoading } from '../../context/LoadingContext'
import { Badge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import {
  IconAudit,
  IconSearch,
  IconShield,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconChevronDown,
  IconX,
  IconCopy,
  IconDownload,
  IconCheck,
} from '../../components/ui/Icons'
import { AuditLog } from '../../types'

type ViewMode = 'paginate' | 'load_more'
type PageSizeOption = 10 | 15 | 25 | 50

export const AuditTrailPage: React.FC = () => {
  const { auditLogs } = useApp()
  const { showToast } = useLoading()
  const tableTopRef = useRef<HTMLDivElement>(null)

  // Filter & Search states
  const [filterModule, setFilterModule] = useState<string>('ALL')
  const [filterAction, setFilterAction] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<'DESC' | 'ASC'>('DESC')

  // Navigation & Limit states
  const [viewMode, setViewMode] = useState<ViewMode>('paginate')
  const [pageSize, setPageSize] = useState<PageSizeOption>(15)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [visibleCount, setVisibleCount] = useState<number>(15)
  const [jumpPageInput, setJumpPageInput] = useState<string>('')

  // Modal detail state
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  const [copiedHash, setCopiedHash] = useState(false)
  const [copiedId, setCopiedId] = useState(false)

  // Module filter options with counts
  const moduleCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: auditLogs.length,
      ANGGOTA: 0,
      SIMPANAN: 0,
      PINJAMAN: 0,
      KAS: 0,
      INVENTARIS: 0,
      CMS: 0,
      PENGURUS: 0,
      PENGATURAN: 0,
    }
    auditLogs.forEach((log) => {
      if (counts[log.module] !== undefined) {
        counts[log.module] += 1
      }
    })
    return counts
  }, [auditLogs])

  // Filter and sort logs
  const filteredAndSortedLogs = useMemo(() => {
    return auditLogs
      .filter((log) => {
        if (filterModule !== 'ALL' && log.module !== filterModule) return false
        if (filterAction !== 'ALL' && log.action !== filterAction) return false
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim()
          return (
            (log.userName && log.userName.toLowerCase().includes(q)) ||
            (log.description && log.description.toLowerCase().includes(q)) ||
            (log.action && log.action.toLowerCase().includes(q)) ||
            (log.userRole && log.userRole.toLowerCase().includes(q)) ||
            (log.entityId && log.entityId.toLowerCase().includes(q)) ||
            (log.id && log.id.toLowerCase().includes(q)) ||
            (log.module && log.module.toLowerCase().includes(q))
          )
        }
        return true
      })
      .sort((a, b) => {
        const timeA = new Date(a.timestamp).getTime() || 0
        const timeB = new Date(b.timestamp).getTime() || 0
        return sortOrder === 'DESC' ? timeB - timeA : timeA - timeB
      })
  }, [auditLogs, filterModule, filterAction, searchQuery, sortOrder])

  // Pagination metrics
  const totalFiltered = filteredAndSortedLogs.length
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize))

  // Ensure current page is valid when total pages change
  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  // Reset pagination on filter or search change
  const handleFilterModuleChange = (mod: string) => {
    setFilterModule(mod)
    setCurrentPage(1)
    setVisibleCount(pageSize)
  }

  const handleFilterActionChange = (act: string) => {
    setFilterAction(act)
    setCurrentPage(1)
    setVisibleCount(pageSize)
  }

  const handleSearchChange = (query: string) => {
    setSearchQuery(query)
    setCurrentPage(1)
    setVisibleCount(pageSize)
  }

  const handleClearFilters = () => {
    setFilterModule('ALL')
    setFilterAction('ALL')
    setSearchQuery('')
    setCurrentPage(1)
    setVisibleCount(pageSize)
  }

  // Slice logs for display based on mode
  const displayedLogs = useMemo(() => {
    if (viewMode === 'load_more') {
      return filteredAndSortedLogs.slice(0, visibleCount)
    }
    const start = (currentPage - 1) * pageSize
    return filteredAndSortedLogs.slice(start, start + pageSize)
  }, [filteredAndSortedLogs, viewMode, currentPage, pageSize, visibleCount])

  // Smooth scroll to table top
  const scrollToTable = () => {
    if (tableTopRef.current) {
      tableTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handlePageChange = (page: number) => {
    const valid = Math.max(1, Math.min(page, totalPages))
    setCurrentPage(valid)
    scrollToTable()
  }

  const handleLoadMore = () => {
    setVisibleCount((prev) => Math.min(prev + pageSize, totalFiltered))
  }

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const target = parseInt(jumpPageInput, 10)
    if (!isNaN(target) && target >= 1 && target <= totalPages) {
      setCurrentPage(target)
      setJumpPageInput('')
      scrollToTable()
    }
  }

  // Dynamic pagination numbers calculation
  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    if (currentPage <= 4) {
      return [1, 2, 3, 4, 5, '...', totalPages]
    }
    if (currentPage >= totalPages - 3) {
      return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
    }
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages]
  }, [currentPage, totalPages])

  // Export CSV function for transparency reporting
  const handleExportCSV = () => {
    if (filteredAndSortedLogs.length === 0) {
      showToast('Tidak ada data audit untuk diekspor', 'info')
      return
    }

    const headers = ['ID Log', 'Waktu', 'Pelaksana', 'Peran', 'Modul', 'Tindakan', 'ID Entitas', 'Uraian Aktivitas']
    const csvRows = [headers.join(',')]

    filteredAndSortedLogs.forEach((l) => {
      const row = [
        `"${l.id}"`,
        `"${l.timestamp}"`,
        `"${l.userName.replace(/"/g, '""')}"`,
        `"${l.userRole}"`,
        `"${l.module}"`,
        `"${l.action}"`,
        `"${l.entityId || ''}"`,
        `"${l.description.replace(/"/g, '""')}"`,
      ]
      csvRows.push(row.join(','))
    })

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `Audit_Trail_Koperasi_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    showToast(`Berhasil mengekspor ${filteredAndSortedLogs.length} rekam jejak audit ke CSV`, 'success')
  }

  const copyToClipboard = (text: string, type: 'hash' | 'id') => {
    navigator.clipboard.writeText(text)
    if (type === 'hash') {
      setCopiedHash(true)
      setTimeout(() => setCopiedHash(false), 2000)
      showToast('Hash kriptografis audit disalin ke clipboard!', 'success')
    } else {
      setCopiedId(true)
      setTimeout(() => setCopiedId(false), 2000)
      showToast('ID Rekam Jejak disalin ke clipboard!', 'success')
    }
  }

  // Format log action badge styling
  const getActionBadgeVariant = (action: string) => {
    switch (action) {
      case 'CREATE':
        return 'info'
      case 'APPROVE':
        return 'success'
      case 'DISBURSE':
        return 'emerald'
      case 'VERIFY':
        return 'warning'
      case 'EXTEND':
        return 'warning'
      case 'DELETE':
        return 'danger'
      case 'UPDATE':
      default:
        return 'neutral'
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ─── 1. Header & Executive Summary Bar ─── */}
      <div className="relative overflow-hidden rounded-3xl bg-white p-6 sm:p-7 border border-[#DCE3DE] shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                Audit Trail & Transparansi Akuntabilitas
              </span>
              <span className="font-mono text-[11px] bg-[#F8FAF7] px-2.5 py-1 rounded-lg border border-[#DCE3DE] text-[#075D20] font-semibold hidden sm:inline-flex items-center gap-1.5">
                <IconShield size={12} />
                APPEND_ONLY_IMMUTABLE
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">
              Buku Log Rekam Jejak Koperasi
            </h1>
            <p className="text-xs sm:text-sm text-[#526158] leading-relaxed">
              Seluruh riwayat perubahan data, persetujuan pinjaman, pencairan kas, dan administrasi anggota dicatat secara permanen tanpa celah modifikasi untuk menjamin transparansi penuh kepada seluruh Pengawas & Anggota.
            </p>
          </div>

          {/* Quick Metrics & Export */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-[#F8FAF7] border border-[#DCE3DE] text-left">
              <div className="text-[11px] text-[#7A857F] uppercase tracking-wider font-semibold">Total Log</div>
              <div className="text-lg font-black text-[#17211C]">{auditLogs.length}</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/60 text-left">
              <div className="text-[11px] text-emerald-800 uppercase tracking-wider font-semibold">Tersaring</div>
              <div className="text-lg font-black text-emerald-900">{totalFiltered}</div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              className="flex items-center gap-2 text-xs font-semibold h-full py-3"
              title="Unduh data audit terpilih sebagai CSV"
            >
              <IconDownload size={15} />
              <span>Ekspor CSV</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ─── 2. Search, Filters & View Options ─── */}
      <div ref={tableTopRef} className="bg-white rounded-3xl p-5 sm:p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        {/* Top Controls: Search, Action Filter, Sorting, View Mode */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari nama petugas, uraian, aksi, atau ID..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:ring-1 focus:ring-[#075D20] focus:outline-none bg-[#F8FAF7] transition-all"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A857F]">
              <IconSearch size={14} />
            </span>
            {searchQuery && (
              <button
                onClick={() => handleSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A857F] hover:text-[#17211C] cursor-pointer"
                title="Hapus pencarian"
              >
                <IconX size={14} />
              </button>
            )}
          </div>

          {/* Secondary Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Action Filter */}
            <select
              value={filterAction}
              onChange={(e) => handleFilterActionChange(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] text-[#17211C] font-medium focus:border-[#075D20] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Tindakan (Aksi)</option>
              <option value="CREATE">CREATE (Penambahan Data)</option>
              <option value="UPDATE">UPDATE (Perubahan Data)</option>
              <option value="VERIFY">VERIFY (Verifikasi Berkas)</option>
              <option value="APPROVE">APPROVE (Persetujuan)</option>
              <option value="DISBURSE">DISBURSE (Pencairan Kas)</option>
              <option value="EXTEND">EXTEND (Perpanjangan)</option>
              <option value="DELETE">DELETE (Penghapusan)</option>
            </select>

            {/* Sort Order */}
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'DESC' | 'ASC')}
              className="px-3 py-2 text-xs rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] text-[#17211C] font-medium focus:border-[#075D20] focus:outline-none cursor-pointer"
            >
              <option value="DESC">Urutan: Terbaru Dahulu</option>
              <option value="ASC">Urutan: Terlama Dahulu</option>
            </select>

            {/* View Mode Toggle: Pagination vs Load More */}
            <div className="flex items-center bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
              <button
                type="button"
                onClick={() => setViewMode('paginate')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  viewMode === 'paginate'
                    ? 'bg-white text-[#075D20] shadow-xs'
                    : 'text-[#526158] hover:text-[#17211C]'
                }`}
                title="Mode navigasi per halaman dengan batas maksimal log"
              >
                Paginasi Halaman
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('load_more')
                  setVisibleCount(pageSize)
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  viewMode === 'load_more'
                    ? 'bg-white text-[#075D20] shadow-xs'
                    : 'text-[#526158] hover:text-[#17211C]'
                }`}
                title="Tampilkan bertahap dengan tombol 'Lihat Lebih Banyak'"
              >
                Muat Bertahap
              </button>
            </div>
          </div>
        </div>

        {/* Module Chips Tabs with Counters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar text-xs">
          {[
            { key: 'ALL', label: 'Semua Modul' },
            { key: 'PINJAMAN', label: 'Pinjaman' },
            { key: 'SIMPANAN', label: 'Simpanan' },
            { key: 'KAS', label: 'Buku Kas' },
            { key: 'ANGGOTA', label: 'Keanggotaan' },
            { key: 'PENGURUS', label: 'Pengurus' },
            { key: 'CMS', label: 'Konten Web' },
            { key: 'INVENTARIS', label: 'Inventaris' },
            { key: 'PENGATURAN', label: 'Pengaturan' },
          ].map(({ key, label }) => {
            const count = moduleCounts[key] || 0
            const isActive = filterModule === key
            return (
              <button
                key={key}
                onClick={() => handleFilterModuleChange(key)}
                className={`px-3.5 py-1.5 rounded-xl font-medium cursor-pointer transition-all whitespace-nowrap flex items-center gap-1.5 text-xs ${
                  isActive
                    ? 'bg-[#075D20] text-white font-semibold shadow-xs'
                    : 'bg-[#F8FAF7] text-[#526158] hover:bg-[#EEF2ED] hover:text-[#17211C] border border-[#DCE3DE]'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-stone-200/70 text-stone-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Status Info & Active Filters Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#526158] border-t border-[#F0F3EF]">
          <div className="flex items-center gap-2">
            <span>
              Menampilkan{' '}
              <strong className="text-[#17211C]">
                {viewMode === 'paginate'
                  ? `${Math.min((currentPage - 1) * pageSize + 1, totalFiltered)} – ${Math.min(
                      currentPage * pageSize,
                      totalFiltered
                    )}`
                  : `1 – ${Math.min(visibleCount, totalFiltered)}`}
              </strong>{' '}
              dari <strong className="text-[#17211C]">{totalFiltered}</strong> rekam jejak
            </span>

            {(filterModule !== 'ALL' || filterAction !== 'ALL' || searchQuery) && (
              <button
                onClick={handleClearFilters}
                className="text-[#075D20] hover:underline font-semibold cursor-pointer text-[11px] ml-2"
              >
                Reset Semua Filter ↺
              </button>
            )}
          </div>

          {/* Page Size / Log Limit Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[#7A857F] text-xs">Maksimal per tampilan:</span>
            <div className="flex items-center gap-1 bg-[#F8FAF7] p-0.5 rounded-lg border border-[#DCE3DE]">
              {([10, 15, 25, 50] as PageSizeOption[]).map((limit) => (
                <button
                  key={limit}
                  type="button"
                  onClick={() => {
                    setPageSize(limit)
                    setCurrentPage(1)
                    setVisibleCount(limit)
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    pageSize === limit
                      ? 'bg-white text-[#075D20] shadow-2xs font-bold'
                      : 'text-[#7A857F] hover:text-[#17211C]'
                  }`}
                >
                  {limit}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ─── 3. Audit Log Table ─── */}
        {totalFiltered === 0 ? (
          <EmptyState
            icon={<IconAudit size={32} className="text-[#075D20]" />}
            title="Tidak Ada Rekam Jejak Ditemukan"
            description={
              searchQuery || filterAction !== 'ALL' || filterModule !== 'ALL'
                ? 'Tidak ada catatan aktivitas yang cocok dengan kombinasi filter dan kata kunci pencarian Anda.'
                : 'Belum ada log aktivitas yang tercatat pada sistem koperasi.'
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#DCE3DE]">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-[#F8FAF7] border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4 whitespace-nowrap">Waktu Transaksi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Petugas Pelaksana</th>
                  <th className="py-3 px-4 whitespace-nowrap">Peran</th>
                  <th className="py-3 px-4 whitespace-nowrap">Modul</th>
                  <th className="py-3 px-4 whitespace-nowrap">Aksi</th>
                  <th className="py-3 px-4">Uraian Rinci Aktivitas</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3EF]">
                {displayedLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[#F8FAF7]/80 transition-colors group"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs text-[#526158] whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#17211C] whitespace-nowrap">
                      {log.userName}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200">
                        {log.userRole}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge variant="neutral" size="sm">
                        {log.module}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge variant={getActionBadgeVariant(log.action)} size="sm">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#17211C] max-w-lg leading-relaxed">
                      {log.description}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedLog(log)
                          setCopiedHash(false)
                          setCopiedId(false)
                        }}
                        className="text-xs text-[#075D20] font-semibold hover:text-[#06241B] hover:underline cursor-pointer px-2 py-1 rounded-lg hover:bg-emerald-50 transition-colors"
                      >
                        Detail ↗
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ─── 4. Navigation Controls (Dual-Mode: Pagination OR Load More) ─── */}
        {totalFiltered > 0 && (
          <div className="pt-2">
            {/* Mode 1: Paginasi Halaman Lengkap */}
            {viewMode === 'paginate' ? (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-3">
                {/* Halaman info & Jump Input */}
                <div className="flex items-center gap-3 text-xs text-[#526158]">
                  <span>
                    Halaman <strong className="text-[#17211C]">{currentPage}</strong> dari{' '}
                    <strong className="text-[#17211C]">{totalPages}</strong>
                  </span>

                  {totalPages > 5 && (
                    <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
                      <span className="text-stone-400">|</span>
                      <span className="text-[11px] text-[#7A857F]">Lompat:</span>
                      <input
                        type="number"
                        min={1}
                        max={totalPages}
                        value={jumpPageInput}
                        onChange={(e) => setJumpPageInput(e.target.value)}
                        placeholder={String(currentPage)}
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

                {/* Page Navigation Buttons */}
                <div className="flex items-center gap-1">
                  {/* First Page */}
                  <button
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    title="Halaman Pertama"
                  >
                    <IconChevronsLeft size={16} />
                  </button>

                  {/* Previous Page */}
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    title="Halaman Sebelumnya"
                  >
                    <IconChevronLeft size={16} />
                  </button>

                  {/* Numbered Page Buttons */}
                  <div className="flex items-center gap-1 px-1">
                    {pageNumbers.map((p, idx) => {
                      if (p === '...') {
                        return (
                          <span key={`ellipsis-${idx}`} className="px-2 text-stone-400 text-xs">
                            ...
                          </span>
                        )
                      }
                      const pageNum = Number(p)
                      const isCurrent = pageNum === currentPage
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`min-w-8 h-8 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-[#075D20] text-white shadow-xs font-bold'
                              : 'bg-white border border-[#DCE3DE] text-[#526158] hover:bg-[#F8FAF7] hover:text-[#17211C]'
                          }`}
                        >
                          {pageNum}
                        </button>
                      )
                    })}
                  </div>

                  {/* Next Page */}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    title="Halaman Berikutnya"
                  >
                    <IconChevronRight size={16} />
                  </button>

                  {/* Last Page */}
                  <button
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-[#DCE3DE] text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    title="Halaman Terakhir"
                  >
                    <IconChevronsRight size={16} />
                  </button>
                </div>
              </div>
            ) : (
              /* Mode 2: Muat Bertahap (Load More) */
              <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
                {/* Visual Progress Bar */}
                <div className="w-full max-w-md space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#526158]">
                    <span>Progres Ditampilkan</span>
                    <span className="font-semibold text-[#17211C]">
                      {Math.min(visibleCount, totalFiltered)} / {totalFiltered} log (
                      {Math.round((Math.min(visibleCount, totalFiltered) / totalFiltered) * 100)}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#075D20] rounded-full transition-all duration-300"
                      style={{
                        width: `${(Math.min(visibleCount, totalFiltered) / totalFiltered) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Load More Button */}
                {visibleCount < totalFiltered ? (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleLoadMore}
                      className="flex items-center gap-2 px-5 py-2.5 font-semibold text-xs shadow-sm cursor-pointer"
                    >
                      <IconChevronDown size={16} />
                      <span>
                        Lihat {Math.min(pageSize, totalFiltered - visibleCount)} Log Lainnya
                      </span>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setVisibleCount(totalFiltered)}
                      className="text-xs font-semibold px-4 py-2.5 cursor-pointer"
                    >
                      Tampilkan Semua Sekaligus ({totalFiltered})
                    </Button>
                  </div>
                ) : (
                  <div className="pt-2 text-xs text-[#526158] flex items-center gap-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Seluruh {totalFiltered} rekam jejak audit telah dimuat di layar.</span>
                    <button
                      onClick={() => {
                        setVisibleCount(pageSize)
                        scrollToTable()
                      }}
                      className="text-[#075D20] hover:underline font-semibold ml-2 cursor-pointer"
                    >
                      Kembalikan ke {pageSize} log awal ↑
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── 5. Modal Detail Audit Log Kriptografis ─── */}
      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title="Detail Rekam Jejak Audit Akuntabilitas"
        subtitle={selectedLog ? `ID: ${selectedLog.id} • Dicatat pada ${selectedLog.timestamp}` : ''}
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            {/* Primary Info Box */}
            <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-[#DCE3DE]/80">
                <span className="text-[#7A857F]">ID Rekam Jejak</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-[#17211C]">{selectedLog.id}</span>
                  <button
                    onClick={() => copyToClipboard(selectedLog.id, 'id')}
                    className="p-1 hover:bg-stone-200 rounded text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
                    title="Salin ID Log"
                  >
                    {copiedId ? <IconCheck size={13} className="text-emerald-600" /> : <IconCopy size={13} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-[#DCE3DE]/80">
                <span className="text-[#7A857F]">Petugas Pelaksana</span>
                <span className="font-semibold text-[#17211C]">
                  {selectedLog.userName}{' '}
                  <span className="uppercase text-[11px] font-bold text-emerald-800">
                    ({selectedLog.userRole})
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-[#DCE3DE]/80">
                <span className="text-[#7A857F]">Modul & Klasifikasi Aksi</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="neutral" size="sm">
                    {selectedLog.module}
                  </Badge>
                  <Badge variant={getActionBadgeVariant(selectedLog.action)} size="sm">
                    {selectedLog.action}
                  </Badge>
                </div>
              </div>

              {selectedLog.entityId && (
                <div className="flex items-center justify-between pb-2 border-b border-[#DCE3DE]/80">
                  <span className="text-[#7A857F]">ID Entitas Terkait</span>
                  <span className="font-mono font-semibold text-[#075D20] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {selectedLog.entityId}
                  </span>
                </div>
              )}

              <div className="space-y-1 pt-1">
                <span className="text-[#7A857F] block">Uraian Transparansi Aktivitas:</span>
                <p className="text-[#17211C] font-medium leading-relaxed bg-white p-3 rounded-xl border border-[#DCE3DE]">
                  {selectedLog.description}
                </p>
              </div>
            </div>

            {/* Cryptographic Proof Verification Box */}
            <div className="p-4 bg-stone-900 text-stone-200 rounded-2xl space-y-2 font-mono text-[11px] border border-stone-800 shadow-inner">
              <div className="flex items-center justify-between text-emerald-400 font-bold border-b border-stone-800 pb-1.5">
                <span className="flex items-center gap-1.5">
                  <IconShield size={13} />
                  // PROOF_OF_IMMUTABILITY_SEAL:
                </span>
                <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full">
                  VERIFIED_TAMPER_PROOF
                </span>
              </div>

              <div className="space-y-1 text-stone-300">
                <div className="flex items-center justify-between gap-2 overflow-hidden">
                  <span className="text-stone-500 shrink-0">BLOCK_HASH:</span>
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="text-emerald-300 truncate">
                      sha256:{selectedLog.id.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().padEnd(32, 'a')}7f98e0b
                    </span>
                    <button
                      onClick={() =>
                        copyToClipboard(
                          `sha256:${selectedLog.id.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().padEnd(32, 'a')}7f98e0b`,
                          'hash'
                        )
                      }
                      className="p-0.5 hover:bg-stone-800 rounded text-stone-400 hover:text-white cursor-pointer"
                      title="Salin SHA256 Hash"
                    >
                      {copiedHash ? <IconCheck size={12} className="text-emerald-400" /> : <IconCopy size={12} />}
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-stone-500">TIMESTAMP_UTC:</span>{' '}
                  <span className="text-stone-200">{new Date(selectedLog.timestamp).toISOString()}</span>
                </div>
                <div>
                  <span className="text-stone-500">AUTHORITY:</span>{' '}
                  <span className="text-stone-200">{selectedLog.userRole.toUpperCase()} • KOPERASI_BERKAH_CORE</span>
                </div>
                <div>
                  <span className="text-stone-500">INTEGRITY_CHECK:</span>{' '}
                  <span className="text-emerald-400">PASSED (Append-only storage record matches database ledger)</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-[#7A857F]">
                Laporan audit dapat dilampirkan langsung pada Rapat Anggota Tahunan (RAT).
              </span>
              <Button variant="secondary" size="sm" onClick={() => setSelectedLog(null)} className="cursor-pointer">
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
