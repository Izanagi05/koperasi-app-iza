import { useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { IconCheck, IconShield } from "@/components/ui/Icons";

import type { Anggota } from "@/types";
import type { AkunKasBank } from "@/services/api";

/* =========================================================
   CONSTANTS
========================================================= */
const BASIC_SAVINGS_AMOUNT = 1_000_000;
const INITIAL_LOAN_TYPE_ID = 4;

/* =========================================================
   TYPES
========================================================= */
export interface AnggotaDocument {
  id_dokumen?: number | string;
  nama_dokumen?: string | null;
  jenis_dokumen?: string | null;
  nama_file?: string | null;
  file_url?: string | null;
  url?: string | null;
  file_path?: string | null;
  path_file?: string | null;
  lokasi_file?: string | null;
  mime_type?: string | null;
}

export interface SetoranAwalSp {
  id_transaksi_simpanan: number | string;
  id_simpanan?: number | string;
  id_anggota?: number | string;
  nominal: number | string;
  tanggal_pembayaran?: string | null;
  metode_pembayaran?: string | null;
  bukti_pembayaran?: string | null;
  jenis_transaksi?: string | null;
  status: "menunggu" | "diterima" | "ditolak" | string;
  catatan?: string | null;
}

export interface SpPaymentTransaksi {
  id_transaksi_simpanan: number | string;
  id_jenis_simpanan?: number | string | null;
  nominal: number | string;
  tanggal_pembayaran?: string | null;
  metode_pembayaran?: string | null;
  status?: string | null;
  id_transaksi_keuangan?: number | string | null;
  transaksi_keuangan?: {
    id_kategori_transaksi?: number | string | null;
    status?: string | null;
    kategori_transaksi?: {
      kode?: string | null;
      nama?: string | null;
    } | null;
  } | null;
}

export interface InitialPinjamanType {
  id_jenis_pinjaman: number | string;
  nama: string;
  minimal_pinjaman?: number | string | null;
  maksimal_pinjaman?: number | string | null;
  biaya_administrasi?: number | string | null;
  periode_biaya_bulan?: number | null;
  tenor_minimal?: number | null;
  tenor_maksimal?: number | null;
  tenor_fleksibel?: boolean | null;
}

export interface InitialPinjaman {
  id_pinjaman: number | string;
  id_jenis_pinjaman: number | string;
  nomor_pengajuan?: string | null;
  jumlah_pokok_pengajuan?: number | string | null;
  jumlah_pokok_disetujui?: number | string | null;
  tenor_bulan_diajukan?: number | null;
  tenor_bulan_disetujui?: number | null;
  status: string;
  tujuan?: string | null;
  diajukan_pada?: string | null;
  disetujui_pada?: string | null;
  dicairkan_pada?: string | null;
  jenis_pinjaman?: InitialPinjamanType | null;
  persetujuan?: {
    peran_penyetuju: string;
    keputusan: string;
    diputuskan_pada?: string | null;
  }[];
}

export type CashBankAccount = AkunKasBank;

export type ApiAnggota = Anggota & {
  id_anggota: number | string;
  nama_lengkap: string;
  nomor_anggota?: string;
  nik?: string;
  tempat_lahir?: string;
  tanggal_lahir?: string;
  jenis_kelamin?: string;
  pekerjaan?: string;
  nomor_telepon?: string;
  email?: string;
  alamat?: string;
  nama_perusahaan?: string | null;
  jabatan?: string | null;
  alamat_pekerjaan?: string | null;
  foto_ktp?: string | null;
  status_keanggotaan?: string;
  created_at?: string;
  diaktifkan_pada?: string | null;
  dinonaktifkan_pada?: string | null;
  dokumen_anggota?: AnggotaDocument[] | null;
  transaksi_simpanan?: SpPaymentTransaksi[] | null;
  pinjaman?: InitialPinjaman[] | null;
  jenis_pinjaman_awal?: InitialPinjamanType | null;
  setoran_awal_sp?: SetoranAwalSp | null;
};

export type SpPaymentMode = "langsung" | "angsuran";

export interface SpPaymentPayload {
  memberId: string;
  nominal: number;
  metodePembayaran: "tunai" | "transfer" | "qris";
  idAkunKasBank: string;
  tanggalPembayaran: string;
  modePembayaran: SpPaymentMode;
  tenor?: number;
  jenisTenor?: "kesepakatan" | "bebas";
}

export interface InitialPinjamanPayload {
  memberId: string;
  id_jenis_pinjaman: 4;
  nominal: number;
  tenor: number;
  tujuan: string;
}

interface AnggotaVerificationModalProps {
  isOpen: boolean;
  anggota: Anggota | null;
  role: string;
  cashAccounts: CashBankAccount[];
  onClose: () => void;
  onVerifyAnggota: (anggotaId: string) => Promise<boolean>;
  onRequestRevision?: (anggotaId: string) => Promise<boolean>;
  onTerimaAktifkan?: (anggotaId: string) => Promise<boolean>;
  onTolakSetoranAwal?: (anggotaId: string) => Promise<boolean>;
  onSubmitSpPayment?: (payload: SpPaymentPayload) => Promise<boolean>;
  onCreateInitialPinjaman?: (
    payload: InitialPinjamanPayload,
  ) => Promise<boolean>;
  onActivatePaidAnggota?: (anggotaId: string) => Promise<boolean>;
}

/* =========================================================
   HELPERS
========================================================= */
const getApiAnggota = (anggota: Anggota): ApiAnggota =>
  anggota as ApiAnggota;

const formatRupiah = (value: number | string) =>
  `Rp${Number(value || 0).toLocaleString("id-ID")}`;

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", { dateStyle: "long" });
};

const formatStatus = (status?: string | null) => {
  const labels: Record<string, string> = {
    pending: "Pending",
    menunggu_verifikasi: "Menunggu Verifikasi",
    menunggu_revisi: "Menunggu Revisi",
    menunggu_sp: "Menunggu Simpanan Pokok",
    aktif: "Aktif",
    keluar: "Keluar",
  };
  return labels[status || ""] || "Tidak diketahui";
};

const getStatusVariant = (
  status?: string | null,
): "success" | "warning" | "info" => {
  if (status === "aktif") return "success";
  if (status === "menunggu_sp") return "info";
  return "warning";
};

const getDocumentUrl = (doc: AnggotaDocument) =>
  doc.file_url ||
  doc.url ||
  doc.path_file ||
  doc.file_path ||
  doc.lokasi_file ||
  null;

const getDocumentName = (doc: AnggotaDocument) =>
  doc.nama_dokumen ||
  doc.jenis_dokumen ||
  doc.nama_file ||
  "Dokumen pendukung";

const getDocumentType = (url: string, mimeType?: string | null) => {
  if (mimeType?.startsWith("image/")) return "image";
  if (mimeType === "application/pdf") return "pdf";
  if (/\.(jpg|jpeg|png|webp|gif|bmp)(\?.*)?$/i.test(url)) return "image";
  if (/\.pdf(\?.*)?$/i.test(url)) return "pdf";
  return "other";
};

const isVerifiedSpTransaksi = (t: SpPaymentTransaksi) => {
  const categoryId = Number(t.transaksi_keuangan?.id_kategori_transaksi);
  const categoryCode = t.transaksi_keuangan?.kategori_transaksi?.kode;
  const correctCategory =
    categoryId === 1 || categoryCode === "SIMPANAN_POKOK";
  return (
    Number(t.id_jenis_simpanan) === 1 &&
    t.status === "terverifikasi" &&
    Boolean(t.id_transaksi_keuangan) &&
    correctCategory &&
    (!t.transaksi_keuangan?.status ||
      t.transaksi_keuangan.status === "dibukukan")
  );
};

/* =========================================================
   INFO ITEM
========================================================= */
function InfoItem({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div>
      <span className="text-[#7A857F] block mb-1 text-xs">{label}</span>
      <span className="text-sm text-[#17211C] break-words">
        {value || "-"}
      </span>
    </div>
  );
}

/* =========================================================
   DOCUMENT PREVIEW
========================================================= */
function DocumentPreview({
  title,
  url,
  mimeType,
}: {
  title: string;
  url?: string | null;
  mimeType?: string | null;
}) {
  if (!url) {
    return (
      <div className="rounded-xl border border-dashed border-[#DCE3DE] bg-[#F8FAF7] p-5 flex flex-col items-center justify-center text-center min-h-36">
        <span className="text-sm font-semibold text-[#526158]">
          {title}
        </span>
        <p className="text-xs text-[#89948C] mt-1">
          Dokumen belum tersedia.
        </p>
      </div>
    );
  }

  const docType = getDocumentType(url, mimeType);

  return (
    <div className="rounded-xl border border-[#DCE3DE] overflow-hidden bg-white">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#F8FAF7] border-b border-[#DCE3DE]">
        <span className="font-semibold text-xs text-[#17211C]">
          {title}
        </span>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-semibold text-[#09A46E] hover:underline"
        >
          Buka dokumen
        </a>
      </div>

      {docType === "image" ? (
        <div className="h-56 sm:h-64 bg-[#F1F3F1] flex items-center justify-center p-2">
          <img
            src={url}
            alt={title}
            className="max-h-full max-w-full object-contain rounded-md"
          />
        </div>
      ) : docType === "pdf" ? (
        <iframe
          src={url}
          title={title}
          className="w-full h-64 bg-[#F1F3F1]"
        />
      ) : (
        <div className="p-5 flex flex-col items-center justify-center min-h-36 text-center">
          <p className="text-xs text-[#647168]">
            Pratinjau tidak tersedia untuk jenis file ini.
          </p>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="mt-3 text-xs font-semibold text-[#09A46E] hover:underline"
          >
            Lihat atau unduh dokumen
          </a>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   PANEL IDENTITAS ANGGOTA (kiri)
========================================================= */
function AnggotaIdentityPanel({ anggota }: { anggota: ApiAnggota }) {
  const documents = anggota.dokumen_anggota ?? [];

  return (
    <div className="space-y-4">
      {/* Data diri */}
      <section className="rounded-xl border border-[#DCE3DE] overflow-hidden">
        <div className="px-4 py-3 bg-[#F8FAF7] border-b border-[#DCE3DE]">
          <h3 className="font-bold text-sm text-[#17211C]">
            Data Identitas Anggota
          </h3>
          <p className="text-xs text-[#7A857F] mt-0.5">
            Periksa kesesuaian informasi dengan dokumen identitas.
          </p>
        </div>

        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
          <InfoItem label="Nama Lengkap" value={anggota.nama_lengkap} />
          <InfoItem label="Nomor NIK" value={anggota.nik} />
          <InfoItem label="Tempat Lahir" value={anggota.tempat_lahir} />
          <InfoItem
            label="Tanggal Lahir"
            value={formatDate(anggota.tanggal_lahir)}
          />
          <InfoItem label="Jenis Kelamin" value={anggota.jenis_kelamin} />
          <InfoItem label="Pekerjaan" value={anggota.pekerjaan} />
          <InfoItem label="Nomor Telepon" value={anggota.nomor_telepon} />
          <InfoItem label="Email" value={anggota.email} />
          <div className="sm:col-span-2">
            <InfoItem label="Alamat Domisili" value={anggota.alamat} />
          </div>
          <InfoItem
            label="Nama Perusahaan"
            value={anggota.nama_perusahaan}
          />
          <InfoItem label="Jabatan" value={anggota.jabatan} />
          <div className="sm:col-span-2">
            <InfoItem
              label="Alamat Pekerjaan"
              value={anggota.alamat_pekerjaan}
            />
          </div>
        </div>
      </section>

      {/* Foto KTP + dokumen pendukung */}
      <section className="space-y-3">
        <div>
          <h3 className="font-bold text-sm text-[#17211C]">
            Dokumen Identitas
          </h3>
          <p className="text-xs text-[#7A857F] mt-0.5">
            Periksa foto KTP dan dokumen pendukung.
          </p>
        </div>

        <DocumentPreview title="Foto KTP" url={anggota.foto_ktp} />

        {documents.length > 0 ? (
          <div className="space-y-3">
            <h4 className="font-semibold text-xs text-[#526158]">
              Dokumen Pendukung ({documents.length})
            </h4>
            {documents.map((doc, index) => (
              <DocumentPreview
                key={doc.id_dokumen ?? index}
                title={getDocumentName(doc)}
                url={getDocumentUrl(doc)}
                mimeType={doc.mime_type}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg bg-[#F8FAF7] border border-[#E8ECE8] p-3">
            <p className="text-xs text-[#7A857F]">
              Tidak ada dokumen pendukung yang dikirim dari API.
            </p>
          </div>
        )}
      </section>

      {/* Info pendaftaran */}
      <section className="rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] p-4 space-y-3">
        <h3 className="font-bold text-xs text-[#17211C]">
          Informasi Pendaftaran
        </h3>
        <InfoItem
          label="Nomor Registrasi"
          value={anggota.nomor_anggota}
        />
        <InfoItem
          label="Tanggal Pendaftaran"
          value={formatDateTime(anggota.created_at)}
        />
        <InfoItem
          label="Tanggal Diaktifkan"
          value={formatDateTime(anggota.diaktifkan_pada)}
        />
        <div className="flex justify-between items-center gap-3 text-xs">
          <span className="text-[#7A857F]">Status Keanggotaan</span>
          <Badge
            variant={getStatusVariant(anggota.status_keanggotaan)}
            size="sm"
          >
            {formatStatus(anggota.status_keanggotaan)}
          </Badge>
        </div>
      </section>
    </div>
  );
}

/* =========================================================
   PANEL VERIFIKASI GANDA — "Satu Pintu"
   Hanya untuk: status=pending + setoran_awal_sp.status=menunggu
   Data identitas & KTP sudah di panel kiri → panel ini
   hanya tampilkan bukti struk + tombol aksi
========================================================= */
function VerifikasiGandaPanel({
  anggota,
  role,
  onTerimaAktifkan,
  onTolakSetoranAwal,
}: {
  anggota: ApiAnggota;
  role: string;
  onTerimaAktifkan?: (anggotaId: string) => Promise<boolean>;
  onTolakSetoranAwal?: (anggotaId: string) => Promise<boolean>;
}) {
  const [loading, setLoading] = useState(false);
  const anggotaId = String(anggota.id_anggota);
  const setoranAwal = anggota.setoran_awal_sp;

  if (
    anggota.status_keanggotaan !== "pending" ||
    !setoranAwal ||
    setoranAwal.status !== "menunggu"
  ) {
    return null;
  }

  const canVerify = role === "sekretaris" || role === "ketua";

  const buktiUrl = setoranAwal.bukti_pembayaran
    ? setoranAwal.bukti_pembayaran.startsWith("http")
      ? setoranAwal.bukti_pembayaran
      : `${import.meta.env.VITE_API_BASE_URL ?? ""}/storage/${setoranAwal.bukti_pembayaran}`
    : null;

  const handleTerima = async () => {
    if (!canVerify || !onTerimaAktifkan || loading) return;
    setLoading(true);
    try {
      await onTerimaAktifkan(anggotaId);
    } finally {
      setLoading(false);
    }
  };

  const handleTolak = async () => {
    if (!canVerify || !onTolakSetoranAwal || loading) return;
    setLoading(true);
    try {
      await onTolakSetoranAwal(anggotaId);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-[#DCE3DE] overflow-hidden">
      <div className="px-4 py-3 bg-amber-50 border-b border-amber-200">
        <h3 className="font-bold text-sm text-amber-900">
          Verifikasi Identitas & Setoran Awal
        </h3>
        <p className="text-xs text-amber-700 mt-0.5">
          Pastikan foto KTP di panel kiri sesuai aslinya, dan bukti
          transfer di bawah valid (cek mutasi bank koperasi).
        </p>
      </div>

      <div className="p-4 space-y-4">
        {/* Ringkasan setoran */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-[#F8FAF7] border border-[#E8ECE8] p-2.5">
            <p className="text-[11px] text-[#7A857F]">Nominal</p>
            <p className="font-bold text-xs text-[#17211C] mt-0.5">
              {formatRupiah(setoranAwal.nominal)}
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAF7] border border-[#E8ECE8] p-2.5">
            <p className="text-[11px] text-[#7A857F]">Metode</p>
            <p className="font-bold text-xs text-[#17211C] mt-0.5">
              {setoranAwal.metode_pembayaran || "-"}
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAF7] border border-[#E8ECE8] p-2.5">
            <p className="text-[11px] text-[#7A857F]">Tanggal</p>
            <p className="font-bold text-xs text-[#17211C] mt-0.5">
              {formatDate(setoranAwal.tanggal_pembayaran)}
            </p>
          </div>
        </div>

        {/* Bukti struk */}
        <div>
          <h4 className="font-semibold text-xs text-[#526158] mb-2">
            Bukti Setoran Awal
          </h4>
          <DocumentPreview title="Bukti Transfer / QRIS" url={buktiUrl} />
        </div>

        {setoranAwal.catatan && (
          <div className="rounded-lg bg-[#F8FAF7] border border-[#E8ECE8] p-3">
            <p className="text-[11px] text-[#7A857F]">
              Catatan dari anggota
            </p>
            <p className="text-xs text-[#17211C] mt-0.5">
              {setoranAwal.catatan}
            </p>
          </div>
        )}

        {/* Tombol aksi */}
        {canVerify ? (
          <div className="space-y-2 pt-1">
            <Button
              variant="primary"
              size="sm"
              className="w-full"
              disabled={loading || !onTerimaAktifkan}
              onClick={() => void handleTerima()}
            >
              {loading ? (
                "Memproses..."
              ) : (
                <span className="flex items-center justify-center gap-1.5">
                  <IconCheck size={14} />
                  Terima & Aktifkan Anggota
                </span>
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="w-full border-red-300 text-red-700 hover:bg-red-50"
              disabled={loading}
              onClick={() => void handleTolak()}
            >
              Tolak Pengajuan
            </Button>

            {!onTerimaAktifkan && (
              <p className="text-[11px] text-amber-700">
                Callback <code>onTerimaAktifkan</code> belum dihubungkan
                dari halaman induk.
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs text-amber-800 leading-relaxed">
              Menunggu Sekretaris atau Ketua melakukan verifikasi.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   PANEL VERIFIKASI KEANGGOTAAN
   Untuk: menunggu_verifikasi / menunggu_revisi
   (belum ada setoran_awal_sp, hanya verifikasi berkas biasa)
========================================================= */
function KeanggotaanVerificationPanel({
  anggota,
  role,
  onVerifyAnggota,
  onRequestRevision,
}: {
  anggota: ApiAnggota;
  role: string;
  onVerifyAnggota: (anggotaId: string) => Promise<boolean>;
  onRequestRevision?: (anggotaId: string) => Promise<boolean>;
}) {
  const [loading, setLoading] = useState(false);
  const status = anggota.status_keanggotaan;
  const anggotaId = String(anggota.id_anggota);
  const canVerify = role === "sekretaris" || role === "ketua";
  const isWaiting =
    status === "menunggu_verifikasi" || status === "menunggu_revisi";

  const handleVerify = async () => {
    if (!canVerify || !isWaiting || loading) return;
    setLoading(true);
    try {
      await onVerifyAnggota(anggotaId);
    } finally {
      setLoading(false);
    }
  };

  const handleRevision = async () => {
    if (!canVerify || !onRequestRevision || !isWaiting || loading) return;
    setLoading(true);
    try {
      await onRequestRevision(anggotaId);
    } finally {
      setLoading(false);
    }
  };

  if (!isWaiting) return null;

  return (
    <section className="rounded-xl border border-[#DCE3DE] overflow-hidden">
      <div className="px-4 py-3 bg-[#F8FAF7] border-b border-[#DCE3DE]">
        <h3 className="font-bold text-sm text-[#17211C]">
          Verifikasi Pendaftaran
        </h3>
        <p className="text-xs text-[#7A857F] mt-0.5">
          Verifikasi dilakukan sebelum anggota masuk ke proses pembayaran
          Simpanan Pokok.
        </p>
      </div>

      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#7A857F]">Status Saat Ini</span>
          <Badge variant={getStatusVariant(status)} size="sm">
            {formatStatus(status)}
          </Badge>
        </div>

        {canVerify ? (
          <>
            <Button
              variant="primary"
              size="sm"
              className="w-full"
              disabled={loading}
              onClick={() => void handleVerify()}
            >
              {loading
                ? "Memproses..."
                : "Verifikasi dan Lanjutkan ke SP"}
            </Button>

            {onRequestRevision ? (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                disabled={loading}
                onClick={() => void handleRevision()}
              >
                Minta Revisi
              </Button>
            ) : (
              <p className="text-[11px] text-[#89948C]">
                Aksi Minta Revisi belum tersedia karena callback belum
                dihubungkan.
              </p>
            )}
          </>
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs text-amber-800 leading-relaxed">
              Menunggu Sekretaris melakukan verifikasi pendaftaran.
              Bendahara belum dapat memproses anggota pada status ini.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   PANEL PEMBAYARAN SP
   Untuk: menunggu_sp
========================================================= */
function KeanggotaanPaymentPanel({
  anggota,
  role,
  cashAccounts,
  onSubmitSpPayment,
  onCreateInitialPinjaman,
  onActivatePaidAnggota,
}: {
  anggota: ApiAnggota;
  role: string;
  cashAccounts: CashBankAccount[];
  onSubmitSpPayment?: (payload: SpPaymentPayload) => Promise<boolean>;
  onCreateInitialPinjaman?: (
    payload: InitialPinjamanPayload,
  ) => Promise<boolean>;
  onActivatePaidAnggota?: (anggotaId: string) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<"langsung" | "angsuran" | "pinjaman">(
    "langsung",
  );
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "tunai" | "transfer" | "qris"
  >("tunai");
  const [cashAccountId, setCashAccountId] = useState("");
  const [tenor, setTenor] = useState("3");
  const [tenorType, setTenorType] = useState<"kesepakatan" | "bebas">(
    "kesepakatan",
  );
  const [pinjamanPurpose, setPinjamanPurpose] = useState(
    "Pelunasan Simpanan Pokok awal keanggotaan.",
  );
  const [loading, setLoading] = useState(false);

  if (anggota.status_keanggotaan !== "menunggu_sp") return null;

  const canManagePayment = role === "bendahara" || role === "ketua";

  const transaksi = anggota.transaksi_simpanan ?? [];
  const verifiedSpTransaksi = transaksi.filter(isVerifiedSpTransaksi);
  const totalPaid = verifiedSpTransaksi.reduce(
    (sum, t) => sum + Number(t.nominal || 0),
    0,
  );
  const remaining = Math.max(0, BASIC_SAVINGS_AMOUNT - totalPaid);
  const isFullyPaid = totalPaid >= BASIC_SAVINGS_AMOUNT;
  const anggotaId = String(anggota.id_anggota);

  const activePinjaman = (anggota.pinjaman ?? []).find(
    (p) => Number(p.id_jenis_pinjaman) === INITIAL_LOAN_TYPE_ID,
  );
  const initialPinjamanType =
    anggota.jenis_pinjaman_awal || activePinjaman?.jenis_pinjaman || null;

  const activeCashAccounts = cashAccounts.filter(
    (a) => a?.aktif !== false,
  );
  const selectedAccount = activeCashAccounts.find(
    (a) => String(a.id_akun_kas_bank) === cashAccountId,
  );

  const amount = Number(paymentAmount);
  const pinjamanAmount = remaining;
  const pinjamanMinimum = Number(initialPinjamanType?.minimal_pinjaman || 0);
  const pinjamanMaximum = Number(initialPinjamanType?.maksimal_pinjaman || 0);
  const requestedTenor = Number(tenor);

  const paymentAmountValid =
    Number.isFinite(amount) && amount > 0 && amount <= remaining;

  const pinjamanAmountValid =
    pinjamanAmount > 0 &&
    (!pinjamanMinimum || pinjamanAmount >= pinjamanMinimum) &&
    (!pinjamanMaximum || pinjamanAmount <= pinjamanMaximum);

  const pinjamanTenorValid =
    requestedTenor > 0 &&
    (!initialPinjamanType?.tenor_minimal ||
      requestedTenor >= initialPinjamanType.tenor_minimal) &&
    (!initialPinjamanType?.tenor_maksimal ||
      requestedTenor <= initialPinjamanType.tenor_maksimal);

  const hasPinjaman = Boolean(activePinjaman);

  const handleSubmitPayment = async () => {
    if (
      !onSubmitSpPayment ||
      !canManagePayment ||
      !selectedAccount ||
      remaining <= 0 ||
      loading
    ) {
      return;
    }
    const nominal = mode === "langsung" ? remaining : amount;
    if (
      nominal <= 0 ||
      nominal > remaining ||
      (mode === "angsuran" && !paymentAmountValid)
    ) {
      return;
    }
    setLoading(true);
    try {
      const success = await onSubmitSpPayment({
        memberId: anggotaId,
        nominal,
        metodePembayaran: paymentMethod,
        idAkunKasBank: String(selectedAccount.id_akun_kas_bank),
        tanggalPembayaran: new Date().toISOString().slice(0, 10),
        modePembayaran: mode === "angsuran" ? "angsuran" : "langsung",
        tenor: mode === "angsuran" ? requestedTenor : undefined,
        jenisTenor: mode === "angsuran" ? tenorType : undefined,
      });
      if (success) setPaymentAmount("");
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePinjaman = async () => {
    if (
      !onCreateInitialPinjaman ||
      !canManagePayment ||
      !pinjamanAmountValid ||
      !pinjamanTenorValid ||
      !pinjamanPurpose.trim() ||
      hasPinjaman ||
      loading
    ) {
      return;
    }
    setLoading(true);
    try {
      await onCreateInitialPinjaman({
        memberId: anggotaId,
        id_jenis_pinjaman: 4,
        nominal: pinjamanAmount,
        tenor: requestedTenor,
        tujuan: pinjamanPurpose.trim(),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async () => {
    if (
      !onActivatePaidAnggota ||
      !canManagePayment ||
      !isFullyPaid ||
      loading
    ) {
      return;
    }
    setLoading(true);
    try {
      await onActivatePaidAnggota(anggotaId);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-[#DCE3DE] overflow-hidden">
      <div className="px-4 py-3 bg-[#F8FAF7] border-b border-[#DCE3DE]">
        <h3 className="font-bold text-sm text-[#17211C]">
          Simpanan Pokok Awal
        </h3>
        <p className="text-xs text-[#7A857F] mt-0.5">
          Pilih metode pembayaran untuk menyelesaikan kewajiban Simpanan
          Pokok anggota.
        </p>
      </div>

      <div className="p-4 space-y-4">
        {/* Ringkasan nominal */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#F8FAF7] border border-[#E8ECE8] p-3">
            <p className="text-[11px] text-[#7A857F]">Total Kewajiban</p>
            <p className="font-bold text-sm text-[#17211C] mt-1">
              {formatRupiah(BASIC_SAVINGS_AMOUNT)}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8FAF7] border border-[#E8ECE8] p-3">
            <p className="text-[11px] text-[#7A857F]">
              Sudah Terverifikasi
            </p>
            <p className="font-bold text-sm text-[#09A46E] mt-1">
              {formatRupiah(totalPaid)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE3DE] p-3">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-[#647168]">Sisa Simpanan Pokok</span>
            <strong className="text-[#17211C]">
              {formatRupiah(remaining)}
            </strong>
          </div>
          <div className="h-2 bg-[#E8ECE8] rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-[#09A46E] rounded-full transition-all"
              style={{
                width: `${Math.min(100, (totalPaid / BASIC_SAVINGS_AMOUNT) * 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Riwayat SP */}
        <div className="space-y-2">
          <h4 className="font-semibold text-xs text-[#526158]">
            Riwayat Pembayaran Simpanan Pokok
          </h4>
          {verifiedSpTransaksi.length > 0 ? (
            <div className="rounded-lg border border-[#E8ECE8] divide-y divide-[#F0F3EF]">
              {verifiedSpTransaksi.map((t) => (
                <div
                  key={t.id_transaksi_simpanan}
                  className="p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#17211C]">
                      {t.metode_pembayaran || "Pembayaran SP"}
                    </p>
                    <p className="text-[11px] text-[#89948C] mt-0.5">
                      {formatDateTime(t.tanggal_pembayaran)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#09A46E] tabular-nums">
                    {formatRupiah(t.nominal)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#DCE3DE] bg-[#F8FAF7] p-3">
              <p className="text-xs text-[#7A857F]">
                Belum ada transaksi Simpanan Pokok yang terverifikasi.
              </p>
            </div>
          )}
        </div>

        {isFullyPaid ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <div className="flex items-center gap-2 text-emerald-800">
                <IconCheck size={16} />
                <span className="font-semibold text-sm">
                  Simpanan Pokok Telah Lunas
                </span>
              </div>
              <p className="text-xs text-emerald-700 mt-1">
                Total pembayaran terverifikasi telah mencapai kewajiban
                Simpanan Pokok.
              </p>
            </div>

            {canManagePayment && (
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                disabled={loading || !onActivatePaidAnggota}
                onClick={() => void handleActivate()}
              >
                {loading ? "Memproses..." : "Jadikan Anggota"}
              </Button>
            )}
          </div>
        ) : (
          <>
            {!canManagePayment ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs text-amber-800">
                  Pembayaran Simpanan Pokok diproses oleh Bendahara atau
                  Ketua.
                </p>
              </div>
            ) : (
              <>
                {/* Pilihan metode */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-xs text-[#526158]">
                    Pilih Metode Penyelesaian SP
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { value: "langsung", label: "Bayar Langsung" },
                        { value: "angsuran", label: "Angsuran" },
                        { value: "pinjaman", label: "Pinjaman" },
                      ] as const
                    ).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        disabled={
                          option.value === "pinjaman" && hasPinjaman
                        }
                        onClick={() => setMode(option.value)}
                        className={`rounded-lg border p-2 text-[11px] font-semibold transition-colors ${
                          mode === option.value
                            ? "border-[#09A46E] bg-[#EAF3EE] text-[#09A46E]"
                            : "border-[#DCE3DE] bg-white text-[#526158] hover:bg-[#F8FAF7]"
                        } ${
                          option.value === "pinjaman" && hasPinjaman
                            ? "opacity-40 cursor-not-allowed"
                            : ""
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Form bayar langsung / angsuran */}
                {(mode === "langsung" || mode === "angsuran") && (
                  <div className="rounded-xl border border-[#DCE3DE] p-4 space-y-3">
                    <div>
                      <h4 className="font-bold text-sm text-[#17211C]">
                        {mode === "langsung"
                          ? "Pembayaran Langsung"
                          : "Pembayaran Angsuran"}
                      </h4>
                      <p className="text-xs text-[#7A857F] mt-1">
                        {mode === "langsung"
                          ? "Melunasi seluruh sisa Simpanan Pokok dalam satu transaksi."
                          : "Mencatat pembayaran sebagian. Anggota belum aktif sampai total SP lunas."}
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#526158] mb-1.5">
                        Nominal Pembayaran
                      </label>
                      {mode === "langsung" ? (
                        <div className="rounded-lg bg-[#F8FAF7] border border-[#DCE3DE] px-3 py-2.5 text-sm font-bold text-[#17211C]">
                          {formatRupiah(remaining)}
                        </div>
                      ) : (
                        <input
                          type="number"
                          min="1"
                          max={remaining}
                          step="1000"
                          value={paymentAmount}
                          onChange={(e) =>
                            setPaymentAmount(e.target.value)
                          }
                          placeholder="Masukkan nominal angsuran"
                          className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                        />
                      )}
                    </div>

                    {mode === "angsuran" && (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-[#526158] mb-1.5">
                            Ketentuan Tenor
                          </label>
                          <select
                            value={tenorType}
                            onChange={(e) =>
                              setTenorType(
                                e.target
                                  .value as "kesepakatan" | "bebas",
                              )
                            }
                            className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                          >
                            <option value="kesepakatan">
                              Sesuai Kesepakatan
                            </option>
                            <option value="bebas">Bebas</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#526158] mb-1.5">
                            Tenor (Bulan)
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={tenor}
                            onChange={(e) => setTenor(e.target.value)}
                            className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-[#526158] mb-1.5">
                        Metode Pembayaran
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) =>
                          setPaymentMethod(
                            e.target.value as
                              | "tunai"
                              | "transfer"
                              | "qris",
                          )
                        }
                        className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                      >
                        <option value="tunai">Tunai</option>
                        <option value="transfer">Transfer</option>
                        <option value="qris">QRIS</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#526158] mb-1.5">
                        Kas / Bank Tujuan
                      </label>
                      <select
                        value={cashAccountId}
                        onChange={(e) =>
                          setCashAccountId(e.target.value)
                        }
                        className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                      >
                        <option value="">
                          Pilih akun kas/bank penerima
                        </option>
                        {activeCashAccounts.map((a) => (
                          <option
                            key={a.id_akun_kas_bank}
                            value={a.id_akun_kas_bank}
                          >
                            {a.nama}
                            {a.nomor_rekening
                              ? ` - ${a.nomor_rekening}`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      disabled={
                        loading ||
                        !onSubmitSpPayment ||
                        !cashAccountId ||
                        (mode === "angsuran" && !paymentAmountValid)
                      }
                      onClick={() => void handleSubmitPayment()}
                    >
                      {loading
                        ? "Memproses..."
                        : mode === "langsung"
                          ? "Bayar Langsung"
                          : "Catat Angsuran"}
                    </Button>
                  </div>
                )}

                {/* Form pinjaman */}
                {mode === "pinjaman" && (
                  <div className="rounded-xl border border-[#DCE3DE] p-4 space-y-3">
                    <div>
                      <h4 className="font-bold text-sm text-[#17211C]">
                        Pinjaman Awal Penutup SP
                      </h4>
                      <p className="text-xs text-[#7A857F] mt-1">
                        Pengajuan khusus untuk menutup sisa Simpanan Pokok.
                        Jenis pinjaman ID 4.
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#F8FAF7] border border-[#E8ECE8] p-3 space-y-2">
                      <InfoItem
                        label="Jenis Pinjaman"
                        value={
                          initialPinjamanType?.nama ||
                          "Pinjaman Awal Penutup Simpanan Pokok"
                        }
                      />
                      <InfoItem
                        label="Minimal"
                        value={
                          initialPinjamanType?.minimal_pinjaman != null
                            ? formatRupiah(
                                initialPinjamanType.minimal_pinjaman,
                              )
                            : "Ikuti konfigurasi"
                        }
                      />
                      <InfoItem
                        label="Maksimal"
                        value={
                          initialPinjamanType?.maksimal_pinjaman != null
                            ? formatRupiah(
                                initialPinjamanType.maksimal_pinjaman,
                              )
                            : "Ikuti konfigurasi"
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#526158] mb-1.5">
                        Nominal Pengajuan
                      </label>
                      <div className="rounded-lg bg-[#F8FAF7] border border-[#DCE3DE] px-3 py-2.5 text-sm font-bold text-[#17211C]">
                        {formatRupiah(pinjamanAmount)}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#526158] mb-1.5">
                        Tenor (Bulan)
                      </label>
                      <input
                        type="number"
                        min={initialPinjamanType?.tenor_minimal || 1}
                        max={
                          initialPinjamanType?.tenor_maksimal || undefined
                        }
                        value={tenor}
                        onChange={(e) => setTenor(e.target.value)}
                        className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#526158] mb-1.5">
                        Tujuan Pinjaman
                      </label>
                      <textarea
                        rows={3}
                        value={pinjamanPurpose}
                        onChange={(e) =>
                          setPinjamanPurpose(e.target.value)
                        }
                        className="w-full resize-none rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                      />
                    </div>

                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                      <p className="text-xs text-blue-800 leading-relaxed">
                        Pinjaman tetap membutuhkan persetujuan Bendahara
                        dan Ketua. Pencairan melalui menu Manajemen
                        Pencairan.
                      </p>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      disabled={
                        loading ||
                        hasPinjaman ||
                        !onCreateInitialPinjaman ||
                        !pinjamanAmountValid ||
                        !pinjamanTenorValid ||
                        !pinjamanPurpose.trim()
                      }
                      onClick={() => void handleCreatePinjaman()}
                    >
                      {loading
                        ? "Mengajukan..."
                        : "Ajukan Pinjaman Awal"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* Pinjaman yang sudah ada */}
        {activePinjaman && (
          <div className="rounded-xl border border-[#DCE3DE] p-4 space-y-3">
            <h4 className="font-bold text-sm text-[#17211C]">
              Riwayat Pinjaman Awal
            </h4>
            <div className="flex justify-between gap-3">
              <span className="text-xs text-[#7A857F]">
                Nomor Pengajuan
              </span>
              <span className="text-xs font-semibold text-[#17211C]">
                {activePinjaman.nomor_pengajuan || "-"}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-xs text-[#7A857F]">
                Status Pinjaman
              </span>
              <Badge
                variant={
                  activePinjaman.status === "dicairkan"
                    ? "success"
                    : activePinjaman.status === "ditolak"
                      ? "warning"
                      : "info"
                }
                size="sm"
              >
                {activePinjaman.status}
              </Badge>
            </div>
            <InfoItem
              label="Nominal Pengajuan"
              value={
                activePinjaman.jumlah_pokok_pengajuan != null
                  ? formatRupiah(activePinjaman.jumlah_pokok_pengajuan)
                  : "-"
              }
            />
            <InfoItem
              label="Tanggal Pengajuan"
              value={formatDateTime(activePinjaman.diajukan_pada)}
            />
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   MAIN MODAL
========================================================= */
export default function AnggotaVerificationModal({
  isOpen,
  anggota,
  role,
  cashAccounts,
  onClose,
  onVerifyAnggota,
  onRequestRevision,
  onTerimaAktifkan,
  onTolakSetoranAwal,
  onSubmitSpPayment,
  onCreateInitialPinjaman,
  onActivatePaidAnggota,
}: AnggotaVerificationModalProps) {
  if (!isOpen || !anggota) return null;

  const apiAnggota = getApiAnggota(anggota);
  const status = apiAnggota.status_keanggotaan;

  // Flow "satu pintu": pending + setoran_awal_sp menunggu
  const isVerifikasiGanda =
    status === "pending" &&
    apiAnggota.setoran_awal_sp?.status === "menunggu";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="xl"
      title={
        status === "aktif"
          ? "Profil Keanggotaan"
          : isVerifikasiGanda
            ? "Verifikasi Identitas & Setoran Awal"
            : "Manajemen Keanggotaan"
      }
      subtitle={`${apiAnggota.nama_lengkap} (${apiAnggota.nomor_anggota || "-"})`}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* KIRI — Data identitas & KTP */}
          <div className="min-w-0">
            <AnggotaIdentityPanel anggota={apiAnggota} />
          </div>

          {/* KANAN — Proses & aksi */}
          <div className="min-w-0 space-y-4">
            <div className="flex items-start gap-2 border-b border-[#F0F3EF] pb-3">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-[#E6F1EB] text-[#09A46E] flex items-center justify-center">
                <IconShield size={17} />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#17211C]">
                  Pemeriksaan dan Proses Keanggotaan
                </h3>
                <p className="text-xs text-[#647168] mt-1 leading-relaxed">
                  Tindakan menyesuaikan status anggota dan role pengurus
                  yang sedang login.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#DCE3DE] p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#7A857F]">
                  Status Keanggotaan
                </p>
                <p className="font-semibold text-sm text-[#17211C] mt-1">
                  {formatStatus(status)}
                </p>
              </div>
              <Badge variant={getStatusVariant(status)} size="sm">
                {status}
              </Badge>
            </div>

            {status === "aktif" ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-emerald-800">
                  <IconCheck size={17} />
                  <span className="font-semibold text-sm">
                    Anggota Telah Aktif
                  </span>
                </div>
                <p className="text-xs text-emerald-700 mt-1">
                  Proses keanggotaan dan Simpanan Pokok telah selesai.
                </p>
              </div>
            ) : status === "keluar" ? (
              <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-4">
                <p className="text-xs text-[#647168]">
                  Keanggotaan ini telah berakhir.
                </p>
              </div>
            ) : (
              <>
                {/* Satu pintu: pending + setoran_awal menunggu */}
                <VerifikasiGandaPanel
                  anggota={apiAnggota}
                  role={role}
                  onTerimaAktifkan={onTerimaAktifkan}
                  onTolakSetoranAwal={onTolakSetoranAwal}
                />

                {/* Verifikasi biasa: menunggu_verifikasi / menunggu_revisi */}
                {!isVerifikasiGanda && (
                  <KeanggotaanVerificationPanel
                    anggota={apiAnggota}
                    role={role}
                    onVerifyAnggota={onVerifyAnggota}
                    onRequestRevision={onRequestRevision}
                  />
                )}

                {/* Pembayaran SP: menunggu_sp */}
                <KeanggotaanPaymentPanel
                  anggota={apiAnggota}
                  role={role}
                  cashAccounts={cashAccounts}
                  onSubmitSpPayment={onSubmitSpPayment}
                  onCreateInitialPinjaman={onCreateInitialPinjaman}
                  onActivatePaidAnggota={onActivatePaidAnggota}
                />
              </>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-[#F0F3EF] pt-4">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}