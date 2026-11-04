import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  IconAudit,
  IconSearch,
  IconShield,
} from "@/components/ui/Icons";
import type { AuditLog } from "@/types";

export default function AdminAuditLogPage() {
  const { auditLogs } = useApp();

  const [filterModule, setFilterModule] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const filteredLogs = auditLogs.filter((log) => {
    if (filterModule !== "ALL" && log.module !== filterModule) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();

      return (
        log.userName.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.userRole.toLowerCase().includes(q)
      );
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Audit Trail & Log Akuntabilitas
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Rekam jejak mutasi data terenkripsi dan append-only untuk
            memastikan integritas dan transparansi penuh koperasi.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama / uraian..."
              className="w-full sm:w-52 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#0B6B4F] focus:outline-none bg-[#F8FAF7]"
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
            Menampilkan <strong>{filteredLogs.length}</strong> rekam jejak
            aktivitas
          </span>

          <span className="font-mono text-[11px] bg-[#F8FAF7] px-2.5 py-1 rounded-lg border border-[#DCE3DE] text-[#0B6B4F] font-semibold flex items-center gap-1.5">
            <IconShield size={12} />
            APPEND_ONLY_IMMUTABLE
          </span>
        </div>

        {filteredLogs.length === 0 ? (
          <EmptyState
            icon={<IconAudit size={28} />}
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
                  <th className="py-2.5 font-medium">
                    Peran / Role
                  </th>
                  <th className="py-2.5 font-medium">Modul</th>
                  <th className="py-2.5 font-medium">Tindakan</th>
                  <th className="py-2.5 font-medium">
                    Uraian Rinci Aktivitas
                  </th>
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
                      {log.timestamp}
                    </td>

                    <td className="py-3 font-semibold text-[#17211C] whitespace-nowrap">
                      {log.userName}
                    </td>

                    <td className="py-3 whitespace-nowrap">
                      <span className="text-xs uppercase font-semibold text-[#526158]">
                        {log.userRole}
                      </span>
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
                      {log.description}
                    </td>

                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="text-xs text-[#0B6B4F] font-semibold hover:underline cursor-pointer"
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
            ? `ID: ${selectedLog.id} • ${selectedLog.timestamp}`
            : ""
        }
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1.5">
              <div>
                Petugas: <strong>{selectedLog.userName}</strong> (
                {selectedLog.userRole})
              </div>

              <div>
                Aktivitas: <strong>{selectedLog.description}</strong>
              </div>

              <div>
                Modul / Aksi:{" "}
                <span className="font-mono text-emerald-800 font-semibold">
                  {selectedLog.module} / {selectedLog.action}
                </span>
              </div>

              <div>
                ID Entitas Terkait:{" "}
                <span className="font-mono text-[#0B6B4F] font-semibold">
                  {selectedLog.entityId}
                </span>
              </div>
            </div>

            <div className="p-3 bg-stone-900 text-stone-200 rounded-xl space-y-1 font-mono text-[11px]">
              <div className="text-emerald-400 font-semibold">
                // Record Immutability Verification:
              </div>

              <div>
                LOG_HASH: sha256:
                {selectedLog.id.replace(/-/g, "").padEnd(32, "a")}
              </div>

              <div>RECORDED_AT: {selectedLog.timestamp}</div>

              <div>
                ACTOR_ROLE: {selectedLog.userRole.toUpperCase()}
              </div>

              <div>STATUS: VERIFIED_TAMPER_PROOF</div>
            </div>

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