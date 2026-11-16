import { useEffect, useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import { FormError, TextInput, SelectInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import {
  pengaturanApi,
  type SystemSettingItem,
  type LevelSimpananRule,
} from "@/services/api/pengaturanApi";
import { Link } from "react-router-dom";

type TabKey = "umum" | "simpanan" | "pinjaman" | "unit_aset" | "shu" | "navigasi";

const DEFAULT_LEVELS: LevelSimpananRule[] = [
  {
    level: 0,
    batas_simpanan_pokok: 0,
    label: "Calon Anggota",
    deskripsi: "Akses dasar portal, belum memenuhi syarat keanggotaan penuh.",
  },
  {
    level: 1,
    batas_simpanan_pokok: 100000,
    label: "Anggota Tingkat 1",
    deskripsi: "Hak suara awal, akses transaksi simpanan pokok dan wajib.",
  },
  {
    level: 2,
    batas_simpanan_pokok: 500000,
    label: "Anggota Tingkat 2",
    deskripsi: "Hak pengajuan pinjaman reguler dan program simpanan sukarela.",
  },
  {
    level: 3,
    batas_simpanan_pokok: 1000000,
    label: "Anggota Penuh (Level 3)",
    deskripsi: "Hak penuh koperasi, prioritas pinjaman, dan pembagian SHU maksimal.",
  },
];

export default function AdminPengaturanPage() {
  const { can } = useModules();
  const canEdit = can("settings.manage");
  const [notice, notify] = useNotice();

  const [activeTab, setActiveTab] = useState<TabKey>("umum");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // State nilai pengaturan form
  const [formData, setFormData] = useState<{
    nama_koperasi: string;
    alamat_koperasi: string;
    email_koperasi: string;
    telepon_koperasi: string;
    mode_demo: string;
    verifikasi_transaksi_keuangan: string;

    // Simpanan
    periode_simpanan_wajib: string;
    levelRules: LevelSimpananRule[];

    // Pinjaman
    batas_pengajuan_pinjaman: string;
    maksimal_pinjaman_aktif: string;
    minimal_bulan_keanggotaan: string;

    // Unit Usaha & Aset
    metode_hpp: string;
    tanggal_cutoff_penyusutan: string;

    // SHU
    persentase_pajak_shu: string;
  }>({
    nama_koperasi: "Koperasi Sejahtera Bersama",
    alamat_koperasi: "Kabupaten Indramayu, Jawa Barat",
    email_koperasi: "info@koperasi.test",
    telepon_koperasi: "0234-000000",
    mode_demo: "true",
    verifikasi_transaksi_keuangan: "true",

    periode_simpanan_wajib: "bulanan",
    levelRules: DEFAULT_LEVELS,

    batas_pengajuan_pinjaman: "20000000",
    maksimal_pinjaman_aktif: "1",
    minimal_bulan_keanggotaan: "0",

    metode_hpp: "AVERAGE",
    tanggal_cutoff_penyusutan: "12-31",

    persentase_pajak_shu: "0.00",
  });

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError("");
      const items: SystemSettingItem[] = await pengaturanApi.list(100);

      const map = new Map<string, string | null>();
      items.forEach((item) => map.set(item.kunci_pengaturan, item.nilai_pengaturan));

      let parsedLevels: LevelSimpananRule[] = DEFAULT_LEVELS;
      const rawLevels = map.get("aturan_level_simpanan");
      if (rawLevels) {
        try {
          const parsed = JSON.parse(rawLevels);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsedLevels = parsed;
          }
        } catch { }
      }

      setFormData({
        nama_koperasi: map.get("nama_koperasi") ?? "Koperasi Sejahtera Bersama",
        alamat_koperasi: map.get("alamat_koperasi") ?? "Kabupaten Indramayu, Jawa Barat",
        email_koperasi: map.get("email_koperasi") ?? "info@koperasi.test",
        telepon_koperasi: map.get("telepon_koperasi") ?? "0234-000000",
        mode_demo: map.get("mode_demo") ?? "true",
        verifikasi_transaksi_keuangan: map.get("verifikasi_transaksi_keuangan") ?? "true",

        periode_simpanan_wajib: map.get("periode_simpanan_wajib") ?? "bulanan",
        levelRules: parsedLevels,

        batas_pengajuan_pinjaman: map.get("batas_pengajuan_pinjaman") ?? "20000000",
        maksimal_pinjaman_aktif: map.get("pinjaman.maksimal_aktif_per_anggota") ?? "1",
        minimal_bulan_keanggotaan: map.get("pinjaman.minimal_bulan_keanggotaan") ?? "0",

        metode_hpp: map.get("unit_usaha.metode_hpp") ?? "AVERAGE",
        tanggal_cutoff_penyusutan: map.get("aset.tanggal_cutoff_penyusutan") ?? "12-31",

        persentase_pajak_shu: map.get("shu.persentase_pajak_anggota") ?? "0.00",
      });
    } catch (err: any) {
      setError(
        typeof err === "string"
          ? err
          : err?.message || "Gagal memuat pengaturan sistem dari server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const handleSaveAll = async () => {
    setError("");
    setSaving(true);
    try {
      const payload = [
        { kunci_pengaturan: "nama_koperasi", nilai_pengaturan: formData.nama_koperasi, tipe_nilai: "teks" },
        { kunci_pengaturan: "alamat_koperasi", nilai_pengaturan: formData.alamat_koperasi, tipe_nilai: "teks" },
        { kunci_pengaturan: "email_koperasi", nilai_pengaturan: formData.email_koperasi, tipe_nilai: "teks" },
        { kunci_pengaturan: "telepon_koperasi", nilai_pengaturan: formData.telepon_koperasi, tipe_nilai: "teks" },
        { kunci_pengaturan: "mode_demo", nilai_pengaturan: formData.mode_demo, tipe_nilai: "boolean" },
        { kunci_pengaturan: "verifikasi_transaksi_keuangan", nilai_pengaturan: formData.verifikasi_transaksi_keuangan, tipe_nilai: "boolean" },

        { kunci_pengaturan: "periode_simpanan_wajib", nilai_pengaturan: formData.periode_simpanan_wajib, tipe_nilai: "teks" },
        {
          kunci_pengaturan: "aturan_level_simpanan",
          nilai_pengaturan: JSON.stringify(formData.levelRules),
          tipe_nilai: "json",
          deskripsi: "Konfigurasi ambang batas nominal Simpanan Pokok untuk Level Akses Keanggotaan 0, 1, 2, dan 3.",
        },

        { kunci_pengaturan: "batas_pengajuan_pinjaman", nilai_pengaturan: formData.batas_pengajuan_pinjaman, tipe_nilai: "angka" },
        { kunci_pengaturan: "pinjaman.maksimal_aktif_per_anggota", nilai_pengaturan: formData.maksimal_pinjaman_aktif, tipe_nilai: "angka" },
        { kunci_pengaturan: "pinjaman.minimal_bulan_keanggotaan", nilai_pengaturan: formData.minimal_bulan_keanggotaan, tipe_nilai: "angka" },

        { kunci_pengaturan: "unit_usaha.metode_hpp", nilai_pengaturan: formData.metode_hpp, tipe_nilai: "teks" },
        { kunci_pengaturan: "aset.tanggal_cutoff_penyusutan", nilai_pengaturan: formData.tanggal_cutoff_penyusutan, tipe_nilai: "teks" },

        { kunci_pengaturan: "shu.persentase_pajak_anggota", nilai_pengaturan: formData.persentase_pajak_shu, tipe_nilai: "angka" },
      ];

      await pengaturanApi.batchUpdate(payload);
      notify("Pengaturan sistem berhasil disimpan ke database.");
    } catch (err: any) {
      setError(
        typeof err === "string"
          ? err
          : err?.message || "Gagal menyimpan konfigurasi pengaturan sistem."
      );
    } finally {
      setSaving(false);
    }
  };

  const updateLevelRule = (
    index: number,
    field: keyof LevelSimpananRule,
    val: any
  ) => {
    setFormData((prev) => {
      const nextLevels = [...prev.levelRules];
      nextLevels[index] = {
        ...nextLevels[index],
        [field]: val,
      };
      return { ...prev, levelRules: nextLevels };
    });
  };

  const tabs: { key: TabKey; label: string; icon: string }[] = [
    { key: "umum", label: "Profil & Umum", icon: "🏛️" },
    { key: "simpanan", label: "Simpanan & Leveling", icon: "💰" },
    { key: "pinjaman", label: "Pinjaman", icon: "💳" },
    { key: "unit_aset", label: "Unit Usaha & Aset", icon: "📦" },
    { key: "shu", label: "SHU & Pajak", icon: "📊" },
    { key: "navigasi", label: "Pusat Modul Master", icon: "⚙️" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Sistem & Master Setting"
        description="Pusat konfigurasi parameter operasional koperasi, aturan leveling Simpanan Pokok, plafon pinjaman, metode HPP, dan integrasi master data."
        actions={
          canEdit && (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void loadSettings()}
                disabled={loading || saving}
              >
                Muat Ulang
              </Button>
              <Button
                size="sm"
                onClick={() => void handleSaveAll()}
                disabled={loading || saving}
                className="bg-[#09A46E] hover:bg-[#07885b] text-white"
              >
                {saving ? "Menyimpan..." : "Simpan Semua Pengaturan"}
              </Button>
            </div>
          )
        }
      />

      {notice}
      <FormError message={error} />

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white border border-[#DCE3DE] shadow-xs">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === t.key
              ? "bg-[#09A46E] text-white shadow-xs"
              : "text-[#526158] hover:bg-[#F0F3EF] hover:text-[#17211C]"
              }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Card title="Memuat Pengaturan">
          <div className="p-8 text-center text-xs text-[#7A857F]">
            Mengambil parameter pengaturan sistem dari database PostgreSQL...
          </div>
        </Card>
      ) : (
        <>
          {/* TAB 1: UMUM */}
          {activeTab === "umum" && (
            <Card title="Profil Koperasi & Parameter Umum">
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Nama Resmi Koperasi
                    </label>
                    <TextInput
                      value={formData.nama_koperasi}
                      onChange={(e) =>
                        setFormData({ ...formData, nama_koperasi: e.target.value })
                      }
                      placeholder="Nama Koperasi"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Nomor Telepon Kantor
                    </label>
                    <TextInput
                      value={formData.telepon_koperasi}
                      onChange={(e) =>
                        setFormData({ ...formData, telepon_koperasi: e.target.value })
                      }
                      placeholder="0234-xxxxxx"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Email Kontak Resmi
                    </label>
                    <TextInput
                      value={formData.email_koperasi}
                      onChange={(e) =>
                        setFormData({ ...formData, email_koperasi: e.target.value })
                      }
                      placeholder="info@koperasi.test"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Alamat Kantor Koperasi
                    </label>
                    <TextInput
                      value={formData.alamat_koperasi}
                      onChange={(e) =>
                        setFormData({ ...formData, alamat_koperasi: e.target.value })
                      }
                      placeholder="Alamat kantor koperasi"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F0F3EF]">
                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Verifikasi Transaksi Keuangan
                    </label>
                    <SelectInput
                      value={formData.verifikasi_transaksi_keuangan}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          verifikasi_transaksi_keuangan: e.target.value,
                        })
                      }
                    >
                      <option value="true">Perlu Verifikasi (Default)</option>
                      <option value="false">Otomatis Terverifikasi</option>
                    </SelectInput>
                    <p className="text-[11px] text-[#7A857F] mt-1">
                      Apakah mutasi kas memerlukan persetujuan sebelum dibukukan ke jurnal umum.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Mode Demo / Data Uji Coba
                    </label>
                    <SelectInput
                      value={formData.mode_demo}
                      onChange={(e) =>
                        setFormData({ ...formData, mode_demo: e.target.value })
                      }
                    >
                      <option value="true">Aktif (Data Simulasi)</option>
                      <option value="false">Nonaktif (Produksi)</option>
                    </SelectInput>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* TAB 2: SIMPANAN & LEVELING */}
          {activeTab === "simpanan" && (
            <div className="space-y-6">
              <Card
                title="Aturan Leveling Simpanan Pokok (Dinamis)"
                description="Penetapan ambang batas nominal Simpanan Pokok untuk tingkatan hak akses keanggotaan (Level 0 s.d. 3) yang dibaca oleh sistem dan portal anggota."
              >
                <div className="space-y-4 text-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#DCE3DE] text-[11px] font-bold text-[#526158] uppercase">
                          <th className="py-2.5 px-3">Level</th>
                          <th className="py-2.5 px-3">Batas Simpanan Pokok (Rp)</th>
                          <th className="py-2.5 px-3">Nama Label Tingkatan</th>
                          <th className="py-2.5 px-3">Deskripsi Hak Akses</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F3EF]">
                        {formData.levelRules.map((rule, idx) => (
                          <tr key={rule.level} className="hover:bg-[#F8FAF7]">
                            <td className="py-3 px-3 font-bold text-[#17211C]">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-stone-100 text-stone-800 text-[11px] font-mono">
                                Level {rule.level}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="number"
                                min={0}
                                step={10000}
                                value={rule.batas_simpanan_pokok}
                                onChange={(e) =>
                                  updateLevelRule(
                                    idx,
                                    "batas_simpanan_pokok",
                                    Number(e.target.value)
                                  )
                                }
                                disabled={rule.level === 0}
                                className="w-40 rounded-xl border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs text-[#17211C] font-mono font-bold focus:outline-none focus:border-[#09A46E] disabled:bg-stone-100"
                              />
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="text"
                                value={rule.label}
                                onChange={(e) =>
                                  updateLevelRule(idx, "label", e.target.value)
                                }
                                className="w-48 rounded-xl border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs text-[#17211C] font-medium focus:outline-none focus:border-[#09A46E]"
                              />
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="text"
                                value={rule.deskripsi}
                                onChange={(e) =>
                                  updateLevelRule(idx, "deskripsi", e.target.value)
                                }
                                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 leading-relaxed">
                    💡 <strong>Info Leveling:</strong> Perubahan batas nominal Simpanan Pokok di atas langsung berlaku dinamis pada model <code>Anggota::level_akses</code>, kartu KPI anggota, dan validasi form di backend tanpa perlu mengubah kode sumber.
                  </div>
                </div>
              </Card>

              <Card title="Parameter Simpanan Wajib & Tautan Master">
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Periode Penagihan Simpanan Wajib
                    </label>
                    <SelectInput
                      value={formData.periode_simpanan_wajib}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          periode_simpanan_wajib: e.target.value,
                        })
                      }
                    >
                      <option value="bulanan">Bulanan (Setiap Bulan)</option>
                      <option value="mingguan">Mingguan</option>
                      <option value="tahunan">Tahunan</option>
                    </SelectInput>
                  </div>

                  <div className="pt-3 border-t border-[#F0F3EF] flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-[#17211C]">
                        Kelola Master Jenis Simpanan
                      </p>
                      <p className="text-[11px] text-[#7A857F]">
                        Atur nominal standar, minimal setoran, dan hak penarikan (bisa ditarik) per jenis simpanan.
                      </p>
                    </div>
                    <Link
                      to="/admin/simpanan/jenis"
                      className="px-3 py-1.5 rounded-xl font-bold text-xs bg-emerald-50 text-[#09A46E] border border-emerald-200 hover:bg-emerald-100 transition-colors"
                    >
                      Buka Master Jenis Simpanan →
                    </Link>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* TAB 3: PINJAMAN */}
          {activeTab === "pinjaman" && (
            <Card title="Parameter Kebijakan Pinjaman">
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Batas Maksimal Pengajuan Pinjaman Umum (Rp)
                    </label>
                    <TextInput
                      type="number"
                      value={formData.batas_pengajuan_pinjaman}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          batas_pengajuan_pinjaman: e.target.value,
                        })
                      }
                      placeholder="20000000"
                    />
                    <p className="text-[11px] text-[#7A857F] mt-1">
                      Plafon maksimal umum pinjaman yang dapat diajukan anggota di sistem.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Maksimal Pinjaman Aktif per Anggota
                    </label>
                    <TextInput
                      type="number"
                      min={1}
                      max={5}
                      value={formData.maksimal_pinjaman_aktif}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          maksimal_pinjaman_aktif: e.target.value,
                        })
                      }
                      placeholder="1"
                    />
                    <p className="text-[11px] text-[#7A857F] mt-1">
                      Jumlah pinjaman berstatus aktif yang boleh dimiliki anggota secara bersamaan.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#17211C] mb-1">
                    Syarat Minimal Masa Keanggotaan (Bulan)
                  </label>
                  <TextInput
                    type="number"
                    min={0}
                    max={24}
                    value={formData.minimal_bulan_keanggotaan}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        minimal_bulan_keanggotaan: e.target.value,
                      })
                    }
                    placeholder="0"
                  />
                  <p className="text-[11px] text-[#7A857F] mt-1">
                    Lama keanggotaan minimal (dalam bulan) sebelum anggota diizinkan mengajukan pinjaman (0 = langsung boleh).
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F0F3EF] flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#17211C]">
                      Kelola Master Jenis Pinjaman
                    </p>
                    <p className="text-[11px] text-[#7A857F]">
                      Atur plafon minimal/maksimal, biaya administrasi, tenor min/max, persentase jasa, dan denda.
                    </p>
                  </div>
                  <Link
                    to="/admin/pinjaman/jenis"
                    className="px-3 py-1.5 rounded-xl font-bold text-xs bg-emerald-50 text-[#09A46E] border border-emerald-200 hover:bg-emerald-100 transition-colors"
                  >
                    Buka Master Jenis Pinjaman →
                  </Link>
                </div>
              </div>
            </Card>
          )}

          {/* TAB 4: UNIT USAHA & ASET */}
          {activeTab === "unit_aset" && (
            <Card title="Parameter Unit Usaha & Inventaris Aset">
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Metode Penilaian HPP & Persediaan
                    </label>
                    <SelectInput
                      value={formData.metode_hpp}
                      onChange={(e) =>
                        setFormData({ ...formData, metode_hpp: e.target.value })
                      }
                    >
                      <option value="AVERAGE">Rata-Rata Tertimbang (AVERAGE)</option>
                      <option value="FIFO">First-In First-Out (FIFO)</option>
                    </SelectInput>
                    <p className="text-[11px] text-[#7A857F] mt-1">
                      Metode perhitungan harga pokok penjualan barang toko/unit usaha koperasi.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#17211C] mb-1">
                      Tanggal Cut-off Tutup Buku Penyusutan Aset
                    </label>
                    <TextInput
                      type="text"
                      value={formData.tanggal_cutoff_penyusutan}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          tanggal_cutoff_penyusutan: e.target.value,
                        })
                      }
                      placeholder="12-31"
                    />
                    <p className="text-[11px] text-[#7A857F] mt-1">
                      Bulan dan tanggal cut-off tutup buku untuk beban penyusutan aset tahunan (format MM-DD).
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F0F3EF] flex flex-wrap gap-4 items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#17211C]">
                      Master Data Terkait:
                    </p>
                    <p className="text-[11px] text-[#7A857F]">
                      Kelola kategori barang persediaan dan daftar inventaris aset kantor.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to="/admin/persediaan/kategori"
                      className="px-3 py-1.5 rounded-xl font-bold text-xs bg-stone-100 text-[#17211C] hover:bg-stone-200 transition-colors"
                    >
                      Kategori Barang
                    </Link>
                    <Link
                      to="/admin/inventaris-kantor"
                      className="px-3 py-1.5 rounded-xl font-bold text-xs bg-stone-100 text-[#17211C] hover:bg-stone-200 transition-colors"
                    >
                      Inventaris Kantor
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* TAB 5: SHU & PAJAK */}
          {activeTab === "shu" && (
            <Card title="Parameter Alokasi SHU & Pajak Anggota">
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#17211C] mb-1">
                    Persentase Potongan Pajak PPh SHU Anggota (%)
                  </label>
                  <TextInput
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={formData.persentase_pajak_shu}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        persentase_pajak_shu: e.target.value,
                      })
                    }
                    placeholder="0.00"
                  />
                  <p className="text-[11px] text-[#7A857F] mt-1">
                    Persentase potongan pajak penghasilan final atas pembagian SHU anggota (sesuai ketentuan perpajakan koperasi).
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F0F3EF] flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#17211C]">
                      Kelola Skema Pembagian SHU
                    </p>
                    <p className="text-[11px] text-[#7A857F]">
                      Pengaturan hierarki persentase alokasi cadangan modal, jasa anggota, pengurus, sosial, dan pendidikan (total tiap tingkat = 100%).
                    </p>
                  </div>
                  <Link
                    to="/admin/shu/skema"
                    className="px-3 py-1.5 rounded-xl font-bold text-xs bg-emerald-50 text-[#09A46E] border border-emerald-200 hover:bg-emerald-100 transition-colors"
                  >
                    Buka Skema SHU →
                  </Link>
                </div>
              </div>
            </Card>
          )}

          {/* TAB 6: PUSAT MODUL MASTER */}
          {activeTab === "navigasi" && (
            <Card title="Pusat Navigasi Master Data & Pengaturan Terkait">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <Link
                  to="/admin/simpanan/jenis"
                  className="p-3.5 rounded-xl border border-[#DCE3DE] hover:border-[#09A46E] hover:bg-emerald-50/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-[#17211C]">Master Jenis Simpanan</div>
                    <div className="text-[11px] text-[#7A857F] mt-1">
                      Kode, nama, nominal standar, minimal setor, dan hak penarikan.
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#09A46E] mt-3">Buka Modul →</span>
                </Link>

                <Link
                  to="/admin/pinjaman/jenis"
                  className="p-3.5 rounded-xl border border-[#DCE3DE] hover:border-[#09A46E] hover:bg-emerald-50/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-[#17211C]">Master Jenis Pinjaman</div>
                    <div className="text-[11px] text-[#7A857F] mt-1">
                      Plafon minimal/maksimal, biaya admin, tenor, jasa, dan denda.
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#09A46E] mt-3">Buka Modul →</span>
                </Link>

                <Link
                  to="/admin/keuangan"
                  className="p-3.5 rounded-xl border border-[#DCE3DE] hover:border-[#09A46E] hover:bg-emerald-50/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-[#17211C]">Rekening Kas & Bank</div>
                    <div className="text-[11px] text-[#7A857F] mt-1">
                      Pengelolaan master kas tunai dan rekening bank koperasi.
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#09A46E] mt-3">Buka Modul →</span>
                </Link>

                <Link
                  to="/admin/akuntansi/periode"
                  className="p-3.5 rounded-xl border border-[#DCE3DE] hover:border-[#09A46E] hover:bg-emerald-50/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-[#17211C]">Periode Akuntansi</div>
                    <div className="text-[11px] text-[#7A857F] mt-1">
                      Pengelolaan tahun buku akuntansi serta buka/tutup periode.
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#09A46E] mt-3">Buka Modul →</span>
                </Link>

                <Link
                  to="/admin/akuntansi/akun"
                  className="p-3.5 rounded-xl border border-[#DCE3DE] hover:border-[#09A46E] hover:bg-emerald-50/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-[#17211C]">Bagan Akun (COA)</div>
                    <div className="text-[11px] text-[#7A857F] mt-1">
                      Bagan akun akuntansi, mapping jurnal, dan saldo normal.
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#09A46E] mt-3">Buka Modul →</span>
                </Link>

                <Link
                  to="/admin/peran"
                  className="p-3.5 rounded-xl border border-[#DCE3DE] hover:border-[#09A46E] hover:bg-emerald-50/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-[#17211C]">RBAC & Matriks Peran</div>
                    <div className="text-[11px] text-[#7A857F] mt-1">
                      Pengaturan hak akses dan izin menu per peran pengurus.
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#09A46E] mt-3">Buka Modul →</span>
                </Link>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
