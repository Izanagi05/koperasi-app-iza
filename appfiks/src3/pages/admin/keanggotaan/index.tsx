import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  IconSearch,
  IconCheck,
  IconUserCheck,
  IconMembers,
  IconShield,
} from "@/components/ui/Icons";
import { hasPermission } from "@/services/rbac";
import type { Member } from "@/types";

export default function AdminKeanggotaanIndexPage() {
  const {
    currentUser,
    members,
    verifyMemberPhysical,
    paySimpananPokok,
    getMemberSavingsSummary,
  } = useApp();

  const [activeTab, setActiveTab] = useState<"calon" | "aktif">("calon");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  const canVerify =
    hasPermission(currentUser.role, "members.verify") ||
    currentUser.role === "ketua";

  const canReceiveCash =
    hasPermission(currentUser.role, "savings.create") ||
    currentUser.role === "ketua";

  const calonList = members.filter(
    (m) =>
      m.status === "PENDING_VERIFICATION" ||
      m.status === "PAYMENT_PENDING",
  );

  const activeList = members.filter((m) => m.status === "ACTIVE");

  const filteredActiveList = activeList.filter(
    (m) =>
      m.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.nik.includes(searchQuery) ||
      m.memberNumber.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Manajemen Anggota
          </h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Verifikasi fisik calon pendaftar, pencatatan Simpanan Pokok awal,
            dan pengelolaan data anggota aktif.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-1.5 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
          <button
            onClick={() => setActiveTab("calon")}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === "calon"
                ? "bg-white text-[#17211C] font-semibold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            Calon Anggota ({calonList.length})
          </button>

          <button
            onClick={() => setActiveTab("aktif")}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === "aktif"
                ? "bg-white text-[#17211C] font-semibold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            Anggota Aktif ({activeList.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Calon Anggota */}
      {activeTab === "calon" && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="border-b border-[#F0F3EF] pb-3">
            <h2 className="text-base font-bold text-[#17211C]">
              Antrean Verifikasi Fisik & Aktivasi Simpanan Pokok
            </h2>
            <p className="text-xs text-[#526158] mt-0.5">
              Alur SOP: Calon anggota wajib hadir ke sekretariat untuk validasi
              identitas fisik (Sekretaris) kemudian menyerahkan Simpanan Pokok
              Rp1.000.000 (Bendahara).
            </p>
          </div>

          {calonList.length === 0 ? (
            <EmptyState
              icon={<IconUserCheck size={28} />}
              title="Tidak Ada Calon Anggota dalam Antrean"
              description="Semua berkas calon pendaftar telah berhasil diverifikasi dan diaktifkan menjadi anggota penuh."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">No. Registrasi</th>
                    <th className="py-2.5 font-medium">Nama Calon</th>
                    <th className="py-2.5 font-medium">NIK</th>
                    <th className="py-2.5 font-medium">Kontak & Alamat</th>
                    <th className="py-2.5 font-medium">Status Berkas</th>
                    <th className="py-2.5 font-medium text-right">
                      Aksi Tindak Lanjut
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {calonList.map((calon) => (
                    <tr
                      key={calon.id}
                      className="hover:bg-[#F8FAF7] transition-colors"
                    >
                      <td className="py-3 font-mono text-xs text-[#0B6B4F] font-semibold">
                        {calon.memberNumber}
                      </td>

                      <td className="py-3">
                        <div className="font-semibold text-[#17211C]">
                          {calon.fullName}
                        </div>
                        <div className="text-xs text-[#7A857F]">
                          {calon.occupation}
                        </div>
                      </td>

                      <td className="py-3 font-mono text-xs text-[#526158]">
                        {calon.nik}
                      </td>

                      <td className="py-3 text-xs text-[#526158]">
                        <div>{calon.phone}</div>
                        <div className="text-[#7A857F] text-[11px] truncate max-w-xs">
                          {calon.address}
                        </div>
                      </td>

                      <td className="py-3">
                        <Badge
                          variant={
                            calon.status === "PENDING_VERIFICATION"
                              ? "warning"
                              : "info"
                          }
                          size="sm"
                        >
                          {calon.status === "PENDING_VERIFICATION"
                            ? "1. Menunggu Verifikasi Dokumen"
                            : "2. Dokumen Sah, Menunggu Setor SP"}
                        </Badge>
                      </td>

                      <td className="py-3 text-right">
                        {calon.status === "PENDING_VERIFICATION" ? (
                          canVerify ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                verifyMemberPhysical(calon.id)
                              }
                              className="flex items-center gap-1.5 ml-auto"
                            >
                              <IconCheck size={14} />
                              Verifikasi Berkas Fisik
                            </Button>
                          ) : (
                            <span className="text-xs text-[#7A857F]">
                              Menunggu Sekretaris
                            </span>
                          )
                        ) : calon.status === "PAYMENT_PENDING" ? (
                          canReceiveCash ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => paySimpananPokok(calon.id)}
                              className="flex items-center gap-1.5 ml-auto"
                            >
                              <IconCheck size={14} />
                              Terima Setoran SP (Rp1 Juta) & Aktifkan
                            </Button>
                          ) : (
                            <span className="text-xs text-[#7A857F]">
                              Menunggu Bendahara
                            </span>
                          )
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Anggota Aktif */}
      {activeTab === "aktif" && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#17211C]">
              Daftar Anggota Aktif Koperasi ({activeList.length})
            </h2>

            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NIK, atau nomor anggota..."
                className="w-full sm:w-64 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#0B6B4F] focus:outline-none bg-[#F8FAF7]"
              />

              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
                <IconSearch size={14} />
              </span>
            </div>
          </div>

          {filteredActiveList.length === 0 ? (
            <EmptyState
              icon={<IconMembers size={28} />}
              title="Tidak Ditemukan Anggota"
              description={
                searchQuery
                  ? "Tidak ada anggota aktif yang cocok dengan kriteria pencarian."
                  : "Belum ada data anggota aktif."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">No. Anggota</th>
                    <th className="py-2.5 font-medium">Nama Lengkap</th>
                    <th className="py-2.5 font-medium">NIK</th>
                    <th className="py-2.5 font-medium">Simpanan Pokok</th>
                    <th className="py-2.5 font-medium">Total Simpanan</th>
                    <th className="py-2.5 font-medium">
                      Tanggal Bergabung
                    </th>
                    <th className="py-2.5 font-medium text-right">Detail</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredActiveList.map((m) => {
                    const sav = getMemberSavingsSummary(m.id);

                    return (
                      <tr
                        key={m.id}
                        className="hover:bg-[#F8FAF7] transition-colors"
                      >
                        <td className="py-3 font-mono text-xs text-[#0B6B4F] font-semibold">
                          {m.memberNumber}
                        </td>

                        <td className="py-3">
                          <div className="font-semibold text-[#17211C]">
                            {m.fullName}
                          </div>
                          <div className="text-xs text-[#526158]">
                            {m.phone}
                          </div>
                        </td>

                        <td className="py-3 font-mono text-xs text-[#526158]">
                          {m.nik}
                        </td>

                        <td className="py-3">
                          <Badge variant="success" size="sm">
                            Lunas (Rp1.000.000)
                          </Badge>
                        </td>

                        <td className="py-3 font-semibold text-[#17211C] tabular-nums">
                          Rp{sav.total.toLocaleString("id-ID")}
                        </td>

                        <td className="py-3 text-xs text-[#526158]">
                          {m.registrationDate}
                        </td>

                        <td className="py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedMember(m)}
                          >
                            Lihat Profil
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Detail Profil Anggota */}
      <Modal
        isOpen={!!selectedMember}
        onClose={() => setSelectedMember(null)}
        title="Profil Keanggotaan"
        subtitle={
          selectedMember
            ? `${selectedMember.fullName} (${selectedMember.memberNumber})`
            : ""
        }
      >
        {selectedMember && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE]">
              <div>
                <span className="text-[#7A857F] block">Nama Lengkap</span>
                <span className="font-semibold text-sm text-[#17211C]">
                  {selectedMember.fullName}
                </span>
              </div>

              <div>
                <span className="text-[#7A857F] block">Nomor NIK</span>
                <span className="font-mono text-xs text-[#17211C]">
                  {selectedMember.nik}
                </span>
              </div>

              <div>
                <span className="text-[#7A857F] block">Pekerjaan</span>
                <span className="text-[#17211C]">
                  {selectedMember.occupation}
                </span>
              </div>

              <div>
                <span className="text-[#7A857F] block">Nomor Telepon</span>
                <span className="text-[#17211C]">
                  {selectedMember.phone}
                </span>
              </div>

              <div className="col-span-2">
                <span className="text-[#7A857F] block">Alamat Domisili</span>
                <span className="text-[#17211C]">
                  {selectedMember.address}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-1.5">
              <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                <IconShield size={16} />
                Rekam Jejak Keanggotaan:
              </div>

              <div>
                Tanggal Pendaftaran:{" "}
                <strong>{selectedMember.registrationDate}</strong>
              </div>

              <div>
                Diverifikasi Oleh:{" "}
                <strong>{selectedMember.verifiedBy || "-"}</strong> (
                {selectedMember.verifiedAt || "-"})
              </div>

              <div>
                Nomor Kuitansi Simpanan Pokok:{" "}
                <strong className="font-mono">
                  {selectedMember.simpananPokokReceiptNumber || "-"}
                </strong>
              </div>

              <div>
                Status Keanggotaan:{" "}
                <Badge variant="success" size="sm">
                  AKTIF RESMI
                </Badge>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedMember(null)}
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
