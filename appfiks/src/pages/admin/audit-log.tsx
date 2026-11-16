import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  IconLogAudit,
  IconSearch,
  IconShield,
} from "@/components/ui/Icons";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchLogAuditLogs } from "@/store/slices/logAuditSlice";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { AuditTrailSkeleton } from "@/components/ui/Skeleton";
import type { LogAuditTrailRecord } from "@/types/cooperative-modules";

export default function AdminLogAuditLogPage() {
  const dispatch = useAppDispatch();
  const { records: logAuditLogs, loading, error } = useAppSelector(
    (state) => state.logAudit,
  );

  const [filterModule, setFilterModule] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLog, setSelectedLog] = useState<LogAuditTrailRecord | null>(null);

  const filteredLogs = logAuditLogs.filter((log) => {
    if (filterModule !== "ALL" && log.module !== filterModule) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();

      return (
        (log.userId ?? "").toLowerCase().includes(q) ||
        (log.tableName ?? "").toLowerCase().includes(q) ||
        (log.dataId ?? "").toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.module.toLowerCase().includes(q)
      );
    }

    return true;
  });

  if (loading && logAuditLogs.length === 0) {
    return <AuditTrailSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Audit Trail & Log Akuntabilitas
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Rekam aktivitas modul yang dicatat oleh server.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari petugas, modul, atau ID data..."
              className="w-full sm:w-52 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:outline-none bg-[#F8FAF7]"
            />

            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
              <IconSearch size={14} />
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs overflow-x-auto">
            {["ALL", "ANGGOTA", "SIMPANAN", "PINJAMAN", "KAS"].map(
              (mod) => (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setFilterModule(mod)}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    filterModule === mod
                      ? "bg-white text-[#17211C] font-semibold shadow-xs"
                      : "text-[#526158] hover:text-[#17211C]"
                  }`}
                >
                  {mod === "ALL" ? "Semua" : mod}
                </button>
              ),
            )}
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        <div className="flex items-center justify-between text-xs text-[#526158]">
          <span>
            {loading ? "Memuat log audit..." : (
              <>Menampilkan <strong>{filteredLogs.length}</strong> rekam jejak aktivitas</>
            )}
          </span>

          <div className="flex items-center gap-2">
            <RefreshButton
              onRefresh={async () => {
                await dispatch(fetchLogAuditLogs());
              }}
              loading={loading}
              size="sm"
            />
            <span className="font-mono text-[11px] bg-[#F8FAF7] px-2.5 py-1 rounded-lg border border-[#DCE3DE] text-[#09A46E] font-semibold flex items-center gap-1.5">
              <IconShield size={12} />
              AUDIT_SERVER
            </span>
          </div>
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            Gagal memuat log audit: {error}
          </div>
        ) : filteredLogs.length === 0 ? (
          <EmptyState
            icon={<IconLogAudit size={28} />}
            title="Tidak Ada Rekam Jejak"
            description={
              searchQuery
                ? "Tidak ditemukan catatan aktivitas yang cocok dengan pencarian."
                : "Belum ada log aktivitas untuk modul ini."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                  <th className="py-2.5 font-medium">
                    Waktu Transaksi
                  </th>
                  <th className="py-2.5 font-medium">
                    Petugas Pelaksana
                  </th>
                  <th className="py-2.5 font-medium">Modul</th>
                  <th className="py-2.5 font-medium">Tindakan</th>
                  <th className="py-2.5 font-medium">ID Data</th>
                  <th className="py-2.5 font-medium">IP Address</th>
                  <th className="py-2.5 font-medium text-right">
                    Detail
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0F3EF]">
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[#F8FAF7] transition-colors"
                  >
                    <td className="py-3 font-mono text-xs text-[#526158] whitespace-nowrap">
                      {log.createdAt}
                    </td>

                    <td className="py-3 font-semibold text-[#17211C] whitespace-nowrap">
                      {log.userId ?? "Tidak diketahui"}
                    </td>

                    <td className="py-3 whitespace-nowrap">
                      <Badge variant="neutral" size="sm">
                        {log.module}
                      </Badge>
                    </td>

                    <td className="py-3 whitespace-nowrap">
                      <Badge
                        variant={
                          log.action === "CREATE"
                            ? "info"
                            : log.action === "VERIFY"
                              ? "warning"
                              : log.action === "APPROVE"
                                ? "success"
                                : log.action === "DISBURSE"
                                  ? "emerald"
                                  : log.action === "EXTEND"
                                    ? "warning"
                                    : "neutral"
                        }
                        size="sm"
                      >
                        {log.action}
                      </Badge>
                    </td>

                    <td className="py-3 text-xs text-[#17211C] max-w-md">
                      {log.dataId ? `ID data: ${log.dataId}` : "—"}
                    </td>

                    <td className="py-3 text-xs text-[#526158] whitespace-nowrap">
                      {log.ipAddress ?? "—"}
                    </td>

                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="text-xs text-[#09A46E] font-semibold hover:underline cursor-pointer"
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
      </div>

      {/* Modal Detail Log */}
      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title="Detail Rekam Jejak Audit Log"
        subtitle={
          selectedLog
            ? `ID: ${selectedLog.id} • ${selectedLog.createdAt}`
            : ""
        }
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1.5">
              <div>
                ID Petugas: <strong>{selectedLog.userId ?? "Tidak diketahui"}</strong>
              </div>

              <div>
                Tabel: <strong>{selectedLog.tableName ?? "—"}</strong>
              </div>

              <div>
                Modul / Aksi:{" "}
                <span className="font-mono text-emerald-800 font-semibold">
                  {selectedLog.module} / {selectedLog.action}
                </span>
              </div>

              <div>
                ID Data Terkait:{" "}
                <span className="font-mono text-[#09A46E] font-semibold">
                  {selectedLog.dataId ?? "—"}
                </span>
              </div>
            </div>

            {selectedLog.previousData !== undefined && (
              <div className="space-y-1">
                <div className="font-semibold">Data sebelumnya</div>
                <pre className="overflow-auto rounded-xl bg-stone-900 p-3 text-[11px] text-stone-100">
                  {JSON.stringify(selectedLog.previousData, null, 2)}
                </pre>
              </div>
            )}
            {selectedLog.nextData !== undefined && (
              <div className="space-y-1">
                <div className="font-semibold">Data berikutnya</div>
                <pre className="overflow-auto rounded-xl bg-stone-900 p-3 text-[11px] text-stone-100">
                  {JSON.stringify(selectedLog.nextData, null, 2)}
                </pre>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedLog(null)}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}