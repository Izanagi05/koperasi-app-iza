import { useState, useEffect, type FormEvent } from "react";
import { useAppSelector } from "@/store/hooks";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { IconCheck, IconShield } from "@/components/ui/Icons";
import type { Anggota } from "@/types";
import type { AkunKasBank } from "@/services/api";

const BASIC_SAVINGS_AMOUNT = 1_000_000;
const INITIAL_SAVINGS_AMOUNT = 100_000;
const INITIAL_SAVINGS_TYPE_ID = 1;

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
  status: string;
  catatan?: string | null;
  simpanan?: {
    id_simpanan?: number | string;
    id_jenis_simpanan?: number | string;
    jenis_simpanan?: {
      kode?: string | null;
      nama?: string | null;
    } | null;
  } | null;
}

export interface SpPaymentTransaksi {
  id_transaksi_simpanan: number | string;
  id_jenis_simpanan?: number | string | null;
  id_simpanan?: number | string | null;
  nominal: number | string;
  tanggal_pembayaran?: string | null;
  metode_pembayaran?: string | null;
  jenis_transaksi?: string | null;
  status?: string | null;
  id_transaksi_keuangan?: number | string | null;
  catatan?: string | null;
  simpanan?: {
    id_jenis_simpanan?: number | string | null;
    jenis_simpanan?: {
      kode?: string | null;
      nama?: string | null;
    } | null;
  } | null;
  transaksi_keuangan?: {
    id_kategori_transaksi?: number | string | null;
    status?: string | null;
    kategori_transaksi?: {
      kode?: string | null;
      nama?: string | null;
    } | null;
  } | null;
}

export type CashBankAccount = AkunKasBank;

export type ApiAnggota = Anggota & {
  id_anggota: number | string;
  id_pengguna?: number | string;
  nama_lengkap: string;
  nomor_anggota?: string;
  nomor_register?: string;
  nik?: string;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  jenis_kelamin?: string | null;
  pekerjaan?: string | null;
  nomor_telepon?: string | null;
  email?: string | null;
  alamat?: string | null;
  nama_perusahaan?: string | null;
  jabatan?: string | null;
  alamat_pekerjaan?: string | null;
  foto_ktp?: string | null;
  status_keanggotaan?: string;
  created_at?: string;
  updated_at?: string;
  diaktifkan_pada?: string | null;
  dinonaktifkan_pada?: string | null;
  grand_total_simpanan?: number | string;
  total_simpanan_pokok?: number | string;
  level_akses?: number | string;
  pengguna?: {
    id?: number | string;
    id_peran?: number | string;
    name?: string | null;
    email?: string | null;
    status?: string | null;
    email_verified_at?: string | null;
    peran?: {
      nama?: string | null;
      kode?: string | null;
    } | null;
  } | null;
  dokumen_anggota?: AnggotaDocument[] | null;
  transaksi_simpanan?: SpPaymentTransaksi[] | null;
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

interface AnggotaVerificationModalProps {
  isOpen: boolean;
  anggota: Anggota | null;
  role: string;
  cashAccounts: CashBankAccount[];
  targetSimpananPokok?: number;
  onClose: () => void;
  onVerifyAnggota: (anggotaId: string) => Promise<boolean>;
  onRequestRevision?: (anggotaId: string) => Promise<boolean>;
  onTerimaAktifkan?: (anggotaId: string) => Promise<boolean>;
  onTolakSetoranAwal?: (anggotaId: string) => Promise<boolean>;
  onSubmitSpPayment?: (payload: SpPaymentPayload) => Promise<boolean>;
}

const getApiAnggota = (anggota: Anggota) => anggota as ApiAnggota;

const toNumber = (value: number | string | null | undefined) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

const formatRupiah = (value: number | string) =>
  `Rp${toNumber(value).toLocaleString("id-ID")}`;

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

  return date.toLocaleDateString("id-ID", {
    dateStyle: "long",
  });
};

const formatStatus = (status?: string | null) => {
  const labels: Record<string, string> = {
    pending: "Menunggu Verifikasi",
    pending_data: "Menunggu Verifikasi Data",
    menunggu_verifikasi: "Menunggu Verifikasi",
    menunggu_revisi: "Menunggu Revisi",
    menunggu_sp: "Menunggu Setoran Simpanan Pokok",
    menunggu: "Menunggu Verifikasi",
    diterima: "Diterima",
    terverifikasi: "Terverifikasi",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    aktif: "Aktif",
    nonaktif: "Nonaktif",
    keluar: "Keluar",
  };

  return labels[status || ""] || status || "Tidak diketahui";
};

const getStatusVariant = (
  status?: string | null,
): "success" | "warning" | "info" => {
  if (
    ["aktif", "diterima", "terverifikasi", "disetujui"].includes(
      status || "",
    )
  ) {
    return "success";
  }

  if (status === "menunggu_sp") return "info";

  return "warning";
};

const normalizeRole = (role: string) =>
  role.toLowerCase().trim().replace(/\s+/g, "_");

const getDocumentUrl = (value?: string | null) => {
  if (!value) return null;

  if (/^(https?:\/\/|data:|blob:)/i.test(value)) {
    return value;
  }

  const baseUrl = String(import.meta.env.VITE_API_BASE_URL ?? "")
    .replace(/\/api\/?$/i, "")
    .replace(/\/+$/, "");

  const path = value
    .replace(/^\/+/, "")
    .replace(/^storage\//i, "");

  return `${baseUrl}/storage/${path}`;
};

const getDocumentName = (doc: AnggotaDocument) =>
  doc.nama_dokumen ||
  doc.jenis_dokumen ||
  doc.nama_file ||
  "Dokumen pendukung";

const getDocumentType = (url: string, mimeType?: string | null) => {
  if (mimeType?.startsWith("image/")) return "image";
  if (mimeType === "application/pdf") return "pdf";

  if (/\.(jpg|jpeg|png|webp|gif|bmp)(\?.*)?$/i.test(url)) {
    return "image";
  }

  if (/\.pdf(\?.*)?$/i.test(url)) {
    return "pdf";
  }

  return "other";
};

const isInitialPaymentPending = (status?: string | null) =>
  ["menunggu", "pending", "menunggu_verifikasi"].includes(status || "");

const isInitialPaymentAccepted = (status?: string | null) =>
  ["diterima", "terverifikasi", "disetujui"].includes(status || "");

const isSpTransaction = (transaction: SpPaymentTransaksi) => {
  const typeId = Number(
    transaction.id_jenis_simpanan ??
    transaction.simpanan?.id_jenis_simpanan,
  );

  const typeCode = transaction.simpanan?.jenis_simpanan?.kode;

  return (
    typeId === INITIAL_SAVINGS_TYPE_ID ||
    typeCode === "POKOK" ||
    typeCode === "SIMPANAN_POKOK"
  );
};

const isVerifiedSpTransaction = (transaction: SpPaymentTransaksi) => {
  const categoryId = Number(
    transaction.transaksi_keuangan?.id_kategori_transaksi,
  );

  const categoryCode =
    transaction.transaksi_keuangan?.kategori_transaksi?.kode;

  const acceptedStatus = [
    "diterima",
    "terverifikasi",
    "disetujui",
  ].includes(transaction.status || "");

  const validCategory =
    !categoryId ||
    categoryId === 1 ||
    !categoryCode ||
    categoryCode === "SIMPANAN_POKOK";

  const validFinancialStatus =
    !transaction.transaksi_keuangan?.status ||
    ["dibukukan", "terverifikasi", "diterima"].includes(
      transaction.transaksi_keuangan.status,
    );

  return (
    isSpTransaction(transaction) &&
    acceptedStatus &&
    validCategory &&
    validFinancialStatus
  );
};

const getVerifiedSpTotal = (anggota: ApiAnggota) => {
  const transactionsTotal = (anggota.transaksi_simpanan ?? [])
    .filter(isVerifiedSpTransaction)
    .reduce((total, transaction) => total + toNumber(transaction.nominal), 0);

  const reportedTotal = toNumber(anggota.total_simpanan_pokok);

  const acceptedInitialPayment = isInitialPaymentAccepted(
    anggota.setoran_awal_sp?.status,
  )
    ? toNumber(anggota.setoran_awal_sp?.nominal)
    : 0;

  return Math.max(
    transactionsTotal,
    reportedTotal,
    acceptedInitialPayment,
  );
};

function InfoItem({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="min-w-0">
      <span className="mb-1 block text-[11px] font-medium text-[#7A857F]">
        {label}
      </span>

      <span className="block break-words text-sm font-medium text-[#17211C]">
        {value === null || value === undefined || value === ""
          ? "-"
          : value}
      </span>
    </div>
  );
}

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
      <div className="flex min-h-32 flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE3DE] bg-[#F8FAF7] p-5 text-center">
        <span className="text-sm font-semibold text-[#526158]">
          {title}
        </span>

        <p className="mt-1 text-xs text-[#89948C]">
          Dokumen belum tersedia.
        </p>
      </div>
    );
  }

  const documentType = getDocumentType(url, mimeType);

  return (
    <div className="overflow-hidden rounded-xl border border-[#DCE3DE] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[#DCE3DE] bg-[#F8FAF7] px-3 py-2.5">
        <span className="text-xs font-semibold text-[#17211C]">
          {title}
        </span>

        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 text-xs font-semibold text-[#09A46E] hover:underline"
        >
          Buka dokumen
        </a>
      </div>

      {documentType === "image" ? (
        <div className="flex min-h-48 items-center justify-center bg-[#F1F3F1] p-3 sm:min-h-64">
          <img
            src={url}
            alt={title}
            className="max-h-80 max-w-full rounded-lg object-contain"
          />
        </div>
      ) : documentType === "pdf" ? (
        <iframe
          src={url}
          title={title}
          className="h-72 w-full bg-[#F1F3F1]"
        />
      ) : (
        <div className="flex min-h-32 flex-col items-center justify-center p-5 text-center">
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

function AnggotaIdentityPanel({
  anggota,
}: {
  anggota: ApiAnggota;
}) {
  const documents = anggota.dokumen_anggota ?? [];

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-xl border border-[#DCE3DE]">
        <div className="border-b border-[#DCE3DE] bg-[#F8FAF7] px-4 py-3">
          <h3 className="text-sm font-bold text-[#17211C]">
            Data Identitas Anggota
          </h3>

          <p className="mt-0.5 text-xs text-[#7A857F]">
            Informasi identitas dan data pribadi calon anggota.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-5 gap-y-4 p-4 sm:grid-cols-2">
          <InfoItem
            label="Nama Lengkap"
            value={anggota.nama_lengkap}
          />

          <InfoItem
            label="Nomor NIK"
            value={anggota.nik}
          />

          <InfoItem
            label="Tempat Lahir"
            value={anggota.tempat_lahir}
          />

          <InfoItem
            label="Tanggal Lahir"
            value={formatDate(anggota.tanggal_lahir)}
          />

          <InfoItem
            label="Jenis Kelamin"
            value={anggota.jenis_kelamin}
          />

          <InfoItem
            label="Pekerjaan"
            value={anggota.pekerjaan}
          />

          <InfoItem
            label="Nomor Telepon"
            value={anggota.nomor_telepon}
          />

          <InfoItem
            label="Email"
            value={anggota.email}
          />

          <div className="sm:col-span-2">
            <InfoItem
              label="Alamat Domisili"
              value={anggota.alamat}
            />
          </div>

          <InfoItem
            label="Nama Perusahaan"
            value={anggota.nama_perusahaan}
          />

          <InfoItem
            label="Jabatan"
            value={anggota.jabatan}
          />

          <div className="sm:col-span-2">
            <InfoItem
              label="Alamat Pekerjaan"
              value={anggota.alamat_pekerjaan}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#17211C]">
            Dokumen Identitas
          </h3>

          <p className="mt-0.5 text-xs text-[#7A857F]">
            Dokumen yang dilampirkan pada proses pendaftaran.
          </p>
        </div>

        <DocumentPreview
          title="Foto KTP"
          url={getDocumentUrl(anggota.foto_ktp)}
        />

        {documents.length > 0 ? (
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-[#526158]">
              Dokumen Pendukung ({documents.length})
            </h4>

            {documents.map((doc, index) => (
              <DocumentPreview
                key={doc.id_dokumen ?? index}
                title={getDocumentName(doc)}
                url={getDocumentUrl(
                  doc.file_url ||
                  doc.url ||
                  doc.path_file ||
                  doc.file_path ||
                  doc.lokasi_file ||
                  doc.nama_file,
                )}
                mimeType={doc.mime_type}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-[#E8ECE8] bg-[#F8FAF7] p-3">
            <p className="text-xs text-[#7A857F]">
              Tidak ada dokumen pendukung tambahan.
            </p>
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-4">
        <h3 className="text-xs font-bold text-[#17211C]">
          Informasi Pendaftaran
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InfoItem
            label="Nomor Registrasi"
            value={anggota.nomor_register || anggota.nomor_anggota}
          />

          <InfoItem
            label="Tanggal Pendaftaran"
            value={formatDateTime(anggota.created_at)}
          />

          <InfoItem
            label="Tanggal Diaktifkan"
            value={formatDateTime(anggota.diaktifkan_pada)}
          />

          <InfoItem
            label="Status Akun"
            value={formatStatus(anggota.pengguna?.status)}
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#E5EAE7] pt-3">
          <span className="text-xs text-[#7A857F]">
            Status Keanggotaan
          </span>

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
  const [error, setError] = useState("");

  const status = anggota.status_keanggotaan;
  const anggotaId = String(anggota.id_anggota);
  const canVerify = ["sekretaris", "ketua", "admin"].includes(
    normalizeRole(role),
  );

  const isWaiting = [
    "pending",
    "pending_data",
    "menunggu_verifikasi",
    "menunggu_revisi",
  ].includes(status || "");

  if (!isWaiting) return null;

  const handleAction = async (action: "verify" | "revision") => {
    if (!canVerify || loading) return;

    setLoading(true);
    setError("");

    try {
      const success =
        action === "verify"
          ? await onVerifyAnggota(anggotaId)
          : onRequestRevision
            ? await onRequestRevision(anggotaId)
            : false;

      if (!success) {
        setError(
          action === "verify"
            ? "Verifikasi data anggota gagal diproses."
            : "Permintaan revisi gagal diproses.",
        );
      }
    } catch {
      setError("Terjadi kesalahan saat memproses verifikasi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#DCE3DE]">
      <div className="border-b border-[#DCE3DE] bg-[#F8FAF7] px-4 py-3">
        <h3 className="text-sm font-bold text-[#17211C]">
          Verifikasi Administrasi Keanggotaan
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-[#7A857F]">
          Sekretaris memeriksa kesesuaian data pendaftaran, NIK,
          nama lengkap, dan dokumen KTP.
        </p>
      </div>

      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#7A857F]">
            Status Saat Ini
          </span>

          <Badge variant={getStatusVariant(status)} size="sm">
            {formatStatus(status)}
          </Badge>
        </div>

        {canVerify ? (
          <>
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-xs leading-relaxed text-blue-800">
                Setelah data disetujui, status keanggotaan akan
                berubah menjadi menunggu_sp. Calon anggota dapat
                melanjutkan proses pembayaran Simpanan Pokok awal
                sebesar Rp100.000.
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                disabled={loading}
                onClick={() => void handleAction("verify")}
              >
                {loading ? (
                  "Memproses..."
                ) : (
                  <span className="flex items-center justify-center gap-1.5">
                    <IconCheck size={14} />
                    Setujui Data
                  </span>
                )}
              </Button>

              {onRequestRevision && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={loading}
                  onClick={() => void handleAction("revision")}
                >
                  Minta Revisi
                </Button>
              )}
            </div>
          </>
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs leading-relaxed text-amber-800">
              Verifikasi administrasi merupakan wewenang Sekretaris atau Ketua.
              Role Anda saat ini ({role || "pengguna"}) tidak memiliki akses untuk
              mengubah status administrasi melalui tahap ini.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function InitialDepositVerificationPanel({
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
  const [error, setError] = useState("");

  const setoranAwal = anggota.setoran_awal_sp;
  const canVerify = ["bendahara", "ketua", "admin"].includes(normalizeRole(role));
  const anggotaId = String(anggota.id_anggota);

  const isPending = isInitialPaymentPending(setoranAwal?.status);
  const isAccepted = isInitialPaymentAccepted(setoranAwal?.status);
  const isExpectedAmount =
    toNumber(setoranAwal?.nominal) >= INITIAL_SAVINGS_AMOUNT;

  const proofUrl = getDocumentUrl(setoranAwal?.bukti_pembayaran);

  const handleAction = async (action: "approve" | "reject") => {
    if (!canVerify || loading || !setoranAwal) return;

    setLoading(true);
    setError("");

    try {
      const success =
        action === "approve"
          ? onTerimaAktifkan
            ? await onTerimaAktifkan(anggotaId)
            : false
          : onTolakSetoranAwal
            ? await onTolakSetoranAwal(anggotaId)
            : false;

      if (!success) {
        setError(
          action === "approve"
            ? "Persetujuan setoran awal gagal diproses."
            : "Penolakan setoran awal gagal diproses.",
        );
      }
    } catch {
      setError("Terjadi kesalahan saat memproses setoran awal.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#DCE3DE]">
      <div className="border-b border-[#DCE3DE] bg-[#F8FAF7] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#17211C]">
            Verifikasi Setoran Awal SP
          </h3>

          <Badge
            variant={getStatusVariant(setoranAwal?.status)}
            size="sm"
          >
            {setoranAwal
              ? formatStatus(setoranAwal.status)
              : "Belum Membayar"}
          </Badge>
        </div>

        <p className="mt-1 text-xs leading-relaxed text-[#7A857F]">
          Pemeriksaan pembayaran awal Rp100.000 sebelum akun
          calon anggota diaktifkan menjadi anggota.
        </p>
      </div>

      <div className="space-y-4 p-4">
        {!setoranAwal ? (
          <div className="rounded-lg border border-dashed border-[#DCE3DE] bg-[#F8FAF7] p-4">
            <p className="text-sm font-semibold text-[#526158]">
              Belum Ada Setoran Awal
            </p>

            <p className="mt-1 text-xs leading-relaxed text-[#7A857F]">
              Calon anggota belum mengirimkan bukti pembayaran
              Simpanan Pokok awal. Menunggu calon anggota melakukan
              pembayaran dan mengunggah bukti transfer.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0 rounded-lg border border-[#E8ECE8] bg-[#F8FAF7] p-3">
                <p className="text-[11px] text-[#7A857F]">
                  Nominal Setoran
                </p>

                <p className="mt-1 break-words text-base font-bold text-[#17211C]">
                  {formatRupiah(setoranAwal.nominal)}
                </p>
              </div>

              <div className="min-w-0 rounded-lg border border-[#E8ECE8] bg-[#F8FAF7] p-3">
                <p className="text-[11px] text-[#7A857F]">
                  Target Simpanan Pokok
                </p>

                <p className="mt-1 break-words text-base font-bold text-[#17211C]">
                  {formatRupiah(BASIC_SAVINGS_AMOUNT)}
                </p>
              </div>

              <InfoItem
                label="Metode Pembayaran"
                value={setoranAwal.metode_pembayaran}
              />

              <InfoItem
                label="Tanggal Pembayaran"
                value={formatDate(setoranAwal.tanggal_pembayaran)}
              />
            </div>

            {!isExpectedAmount && isPending && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs leading-relaxed text-amber-800">
                  Nominal setoran belum memenuhi ketentuan pembayaran
                  awal minimal Rp100.000. Persetujuan belum dapat
                  dilakukan.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[#526158]">
                Bukti Transfer / QRIS
              </h4>

              <DocumentPreview
                title="Bukti Setoran Awal"
                url={proofUrl}
              />
            </div>

            {setoranAwal.catatan && (
              <div className="rounded-lg border border-[#E8ECE8] bg-[#F8FAF7] p-3">
                <p className="text-[11px] text-[#7A857F]">
                  Catatan Pembayaran
                </p>

                <p className="mt-1 whitespace-pre-wrap text-xs text-[#17211C]">
                  {setoranAwal.catatan}
                </p>
              </div>
            )}

            {isAccepted && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <div className="flex items-center gap-2 text-emerald-800">
                  <IconCheck size={16} />

                  <span className="text-sm font-semibold">
                    Setoran Awal Telah Diterima
                  </span>
                </div>

                <p className="mt-1 text-xs leading-relaxed text-emerald-700">
                  Transaksi awal sudah diterima. Apabila status
                  keanggotaan masih menunggu_sp, pastikan backend
                  menyinkronkan status keanggotaan menjadi aktif dan
                  mengubah role pengguna menjadi anggota.
                </p>
              </div>
            )}

            {setoranAwal.status === "ditolak" && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-xs leading-relaxed text-red-700">
                  Setoran awal ditolak. Calon anggota perlu melakukan
                  pembayaran ulang dan mengirimkan bukti pembayaran
                  yang benar.
                </p>
              </div>
            )}

            {isPending && (
              <>
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {error}
                  </div>
                )}

                {canVerify ? (
                  <>
                    {!onTerimaAktifkan && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <p className="text-xs text-amber-800">
                          Callback persetujuan setoran belum
                          dihubungkan dari halaman induk.
                        </p>
                      </div>
                    )}

                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      disabled={
                        loading ||
                        !onTerimaAktifkan ||
                        !isExpectedAmount
                      }
                      onClick={() => void handleAction("approve")}
                    >
                      {loading ? (
                        "Memproses..."
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          <IconCheck size={14} />
                          Setujui Setoran & Aktifkan Anggota
                        </span>
                      )}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full border-red-300 text-red-700 hover:bg-red-50"
                      disabled={loading || !onTolakSetoranAwal}
                      onClick={() => void handleAction("reject")}
                    >
                      Tolak Setoran Awal
                    </Button>
                  </>
                ) : (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs leading-relaxed text-amber-800">
                      Verifikasi setoran awal hanya dapat dilakukan
                      oleh Bendahara atau Ketua. Sekretaris tidak
                      memiliki wewenang untuk menerima pembayaran
                      maupun mengaktifkan akun anggota.
                    </p>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function SpProgressPanel({
  anggota,
  role,
  cashAccounts,
  targetSimpananPokok,
  onSubmitSpPayment,
}: {
  anggota: ApiAnggota;
  role: string;
  cashAccounts: CashBankAccount[];
  targetSimpananPokok?: number;
  onSubmitSpPayment?: (payload: SpPaymentPayload) => Promise<boolean>;
}) {
  const targetSp = targetSimpananPokok && targetSimpananPokok > 0 ? targetSimpananPokok : BASIC_SAVINGS_AMOUNT;
  const savingsTransactions = useAppSelector((state) => state.simpanan.allItems);

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "tunai" | "transfer" | "qris"
  >("tunai");
  const [cashAccountId, setCashAccountId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const anggotaId = String(anggota.id_anggota);
  const canManagePayment = ["bendahara", "ketua", "admin"].includes(
    normalizeRole(role),
  );

  const transactions = anggota.transaksi_simpanan ?? [];
  const spTransactions = transactions.filter(isSpTransaction);

  const totalPaid = getVerifiedSpTotal(anggota);

  // Ambil transaksi simpanan pokok dari store Redux untuk keakuratan instan
  const fromStoreTx = savingsTransactions
    .filter((s: any) => {
      const match = String(s.memberId ?? s.id_anggota ?? "") === anggotaId;
      if (!match) return false;
      if (s.status !== "diterima" && s.status !== "CONFIRMED") return false;
      const code = String(
        s.simpanan?.jenis_simpanan?.kode ||
        s.simpanan?.jenisSimpanan?.kode ||
        s.tipe ||
        s.type ||
        s.jenis_simpanan ||
        ""
      ).toUpperCase();
      return code === "POKOK" || Number(s.id_jenis_simpanan) === 1;
    })
    .reduce((sum: number, s: any) => (s.jenis_transaksi === "tarik" ? sum - Number(s.amount || s.nominal || 0) : sum + Number(s.amount || s.nominal || 0)), 0);

  const effectiveTotalPaid = Math.max(totalPaid, fromStoreTx);

  const totalPendingSp = spTransactions
    .filter((tx) =>
      ["menunggu", "pending", "pending_verifikasi"].includes(
        String(tx.status || "").toLowerCase(),
      ),
    )
    .reduce((sum, tx) => sum + toNumber(tx.nominal), 0);

  const remaining = Math.max(
    0,
    targetSp - (effectiveTotalPaid + totalPendingSp),
  );
  const progress = Math.min(
    100,
    (effectiveTotalPaid / targetSp) * 100,
  );

  const currentLevel = anggota.level_akses ?? 0;

  const activeCashAccounts = cashAccounts.filter(
    (account) => account?.aktif !== false,
  );

  const selectedAccount = activeCashAccounts.find(
    (account) =>
      String(account.id_akun_kas_bank) === cashAccountId,
  );

  const isWaitingInitial =
    (anggota.status_keanggotaan === "menunggu_sp" || (anggota as any).status === "PAYMENT_PENDING") &&
    effectiveTotalPaid === 0;

  const minRequiredAmount = isWaitingInitial
    ? Math.min(100_000, remaining)
    : Math.min(10_000, remaining);

  const amount = Number(paymentAmount);
  const paymentAmountValid =
    Number.isFinite(amount) &&
    amount >= minRequiredAmount &&
    amount <= remaining;

  const isFullyPaid = effectiveTotalPaid >= targetSp;
  const canRecordPayment =
    ["aktif", "menunggu_sp"].includes(
      anggota.status_keanggotaan || "",
    ) &&
    canManagePayment &&
    remaining > 0;

  useEffect(() => {
    if (remaining > 0) {
      setPaymentAmount(String(minRequiredAmount));
    } else {
      setPaymentAmount("");
    }
  }, [remaining, minRequiredAmount]);

  const handleSubmitPayment = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (
      !onSubmitSpPayment ||
      !canRecordPayment ||
      !selectedAccount ||
      loading
    ) {
      return;
    }

    if (!paymentAmountValid || amount <= 0 || amount > remaining) {
      if (amount < minRequiredAmount) {
        setError(`Setoran Simpanan Pokok minimal Rp${formatRupiah(minRequiredAmount)}.`);
      } else if (amount > remaining) {
        setError(`Nominal setoran melebihi sisa kekurangan Simpanan Pokok (Maksimal ${formatRupiah(remaining)}).`);
      } else {
        setError("Nominal pembayaran tidak valid.");
      }
      return;
    }

    // Pembulatan ke kelipatan 500 perak jika ada pecahan
    const roundedAmount = Math.round(amount / 500) * 500;

    const now = new Date();
    const paymentDate = `${now.getFullYear()}-${String(
      now.getMonth() + 1,
    ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    setLoading(true);
    setError("");

    try {
      const success = await onSubmitSpPayment({
        memberId: anggotaId,
        nominal: roundedAmount,
        metodePembayaran: paymentMethod,
        idAkunKasBank: String(selectedAccount.id_akun_kas_bank),
        tanggalPembayaran: paymentDate,
        modePembayaran: roundedAmount >= remaining ? "langsung" : "angsuran",
      });

      if (success) {
        setPaymentAmount("");
      } else {
        setError("Pencatatan pembayaran Simpanan Pokok gagal.");
      }
    } catch {
      setError("Terjadi kesalahan saat mencatat pembayaran.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#DCE3DE]">
      <div className="border-b border-[#DCE3DE] bg-[#F8FAF7] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#17211C]">
            Monitoring Simpanan Pokok
          </h3>

          <Badge
            variant={isFullyPaid ? "success" : "info"}
            size="sm"
          >
            Level {currentLevel}
          </Badge>
        </div>

        <p className="mt-1 text-xs leading-relaxed text-[#7A857F]">
          Pantau akumulasi pembayaran, target Rp1.000.000, dan
          riwayat setoran Simpanan Pokok anggota.
        </p>
      </div>

      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 rounded-xl border border-[#E8ECE8] bg-[#F8FAF7] p-3">
            <p className="text-[11px] text-[#7A857F]">
              Target Simpanan Pokok
            </p>

            <p className="mt-1 break-words text-base font-bold text-[#17211C]">
              {formatRupiah(targetSp)}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-[11px] text-emerald-700">
              Total Terverifikasi
            </p>

            <p className="mt-1 break-words text-base font-bold text-emerald-800">
              {formatRupiah(effectiveTotalPaid)}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E8ECE8] bg-[#F8FAF7] p-3">
            <p className="text-[11px] text-[#7A857F]">
              Kekurangan Pembayaran
            </p>

            <p className="mt-1 break-words text-base font-bold text-[#17211C]">
              {formatRupiah(remaining)}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E8ECE8] bg-[#F8FAF7] p-3">
            <p className="text-[11px] text-[#7A857F]">
              Progres Pelunasan
            </p>

            <p className="mt-1 text-base font-bold text-[#09A46E]">
              {progress.toFixed(1)}%
            </p>
          </div>
        </div>

        <section className="rounded-xl border border-[#DCE3DE] p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#526158]">
                Progres Simpanan Pokok
              </p>

              <p className="mt-1 text-[11px] text-[#89948C]">
                {formatRupiah(effectiveTotalPaid)} dari{" "}
                {formatRupiah(BASIC_SAVINGS_AMOUNT)}
              </p>
            </div>

            <span className="text-sm font-bold tabular-nums text-[#09A46E]">
              {progress.toFixed(1)}%
            </span>
          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#E8ECE8]">
            <div
              className="h-full rounded-full bg-[#09A46E] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-[#7A857F]">
              Sudah dibayarkan
            </span>

            <span className="font-semibold text-[#09A46E]">
              {formatRupiah(effectiveTotalPaid)}
            </span>
          </div>
        </section>

        <section className="space-y-3">
          <div>
            <h4 className="text-xs font-bold text-[#17211C]">
              Riwayat Pembayaran Simpanan Pokok
            </h4>

            <p className="mt-0.5 text-[11px] text-[#89948C]">
              Daftar transaksi SP beserta status verifikasinya.
            </p>
          </div>

          {spTransactions.length > 0 ? (
            <div className="divide-y divide-[#E8ECE8] overflow-hidden rounded-xl border border-[#E8ECE8]">
              {spTransactions
                .slice()
                .sort(
                  (a, b) =>
                    new Date(
                      b.tanggal_pembayaran || 0,
                    ).getTime() -
                    new Date(
                      a.tanggal_pembayaran || 0,
                    ).getTime(),
                )
                .map((transaction) => (
                  <div
                    key={transaction.id_transaksi_simpanan}
                    className="flex flex-wrap items-center justify-between gap-3 p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#17211C]">
                        {transaction.metode_pembayaran ||
                          "Setoran Simpanan Pokok"}
                      </p>

                      <p className="mt-1 text-[11px] text-[#89948C]">
                        {formatDateTime(
                          transaction.tanggal_pembayaran,
                        )}
                      </p>

                      {transaction.catatan && (
                        <p className="mt-1 break-words text-[11px] text-[#7A857F]">
                          {transaction.catatan}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs font-bold tabular-nums text-[#17211C]">
                        {formatRupiah(transaction.nominal)}
                      </span>

                      <Badge
                        variant={getStatusVariant(transaction.status)}
                        size="sm"
                      >
                        {formatStatus(transaction.status)}
                      </Badge>
                    </div>
                  </div>
                ))}
            </div>
          ) : totalPaid > 0 ? (
            <div className="rounded-xl border border-[#E8ECE8] bg-[#F8FAF7] p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#17211C]">
                    Setoran Simpanan Pokok
                  </p>

                  <p className="mt-1 text-[11px] text-[#89948C]">
                    Berdasarkan total simpanan pokok dari API.
                  </p>
                </div>

                <span className="text-xs font-bold text-[#09A46E]">
                  {formatRupiah(totalPaid)}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#DCE3DE] bg-[#F8FAF7] p-4 text-center">
              <p className="text-xs font-medium text-[#526158]">
                Belum Ada Pembayaran Simpanan Pokok
              </p>

              <p className="mt-1 text-[11px] text-[#89948C]">
                Riwayat setoran akan muncul setelah transaksi
                berhasil diverifikasi.
              </p>
            </div>
          )}
        </section>

        {anggota.status_keanggotaan === "menunggu_sp" && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
            <p className="text-xs font-semibold text-blue-900">
              Menunggu Setoran Awal
            </p>

            <p className="mt-1 text-xs leading-relaxed text-blue-800">
              Calon anggota sedang berada pada tahap pembayaran
              Simpanan Pokok awal. Setelah setoran Rp100.000
              diverifikasi oleh Bendahara atau Ketua, akun akan
              diaktifkan menjadi anggota.
            </p>
          </div>
        )}

        {["aktif", "menunggu_sp"].includes(
          anggota.status_keanggotaan || "",
        ) &&
          !isFullyPaid &&
          remaining > 0 && (
            <>
              {!canManagePayment ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs leading-relaxed text-amber-800">
                    Simpanan Pokok masih belum lunas. Pencatatan
                    pembayaran manual hanya dapat dilakukan oleh
                    Bendahara atau Ketua.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={(event) => void handleSubmitPayment(event)}
                  className="space-y-4 rounded-xl border border-[#DCE3DE] bg-white p-4"
                >
                  <div>
                    <h4 className="text-sm font-bold text-[#17211C]">
                      Catat Setoran Simpanan Pokok (Offline)
                    </h4>

                    <p className="mt-1 text-xs leading-relaxed text-[#7A857F]">
                      Bendahara atau Ketua mencatat setoran pembayaran tunai/transfer/QRIS secara manual di kantor koperasi (otomatis diterima).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="min-w-0 sm:col-span-2">
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                        <label className="text-xs font-semibold text-[#17211C]">
                          Nominal Setoran (Maksimal: {formatRupiah(remaining)}):
                        </label>
                        <div className="flex items-center gap-2">
                          {isWaitingInitial && (
                            <button
                              type="button"
                              onClick={() => setPaymentAmount(String(Math.min(100_000, remaining)))}
                              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
                            >
                              Setoran Awal (100rb)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPaymentAmount(String(remaining))}
                            className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
                          >
                            Set Maksimal Sisa ({formatRupiah(remaining)})
                          </button>
                        </div>
                      </div>

                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-sm font-bold text-[#7A857F]">
                          Rp
                        </span>
                        <input
                          type="number"
                          min={minRequiredAmount}
                          max={remaining}
                          step="500"
                          required
                          value={paymentAmount}
                          onChange={(event) =>
                            setPaymentAmount(event.target.value)
                          }
                          placeholder={`Minimal Rp${formatRupiah(minRequiredAmount)}`}
                          className="w-full rounded-lg border border-[#DCE3DE] bg-white pl-10 pr-4 py-2.5 text-sm font-bold font-mono outline-none transition-colors focus:border-[#09A46E]"
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#7A857F]">
                        <span>
                          {isWaitingInitial
                            ? "Setoran awal minimal Rp100.000 untuk mengaktifkan akun anggota."
                            : `Sisa kewajiban: ${formatRupiah(remaining)}`}
                        </span>
                        <span className="font-semibold text-emerald-800">
                          Maksimal: {formatRupiah(remaining)}
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label className="mb-1.5 block text-xs font-medium text-[#526158]">
                        Metode Pembayaran
                      </label>

                      <select
                        value={paymentMethod}
                        onChange={(event) =>
                          setPaymentMethod(
                            event.target.value as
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

                    <div className="min-w-0">
                      <label className="mb-1.5 block text-xs font-medium text-[#526158]">
                        Kas / Bank Penerima
                      </label>

                      <select
                        value={cashAccountId}
                        required
                        onChange={(event) =>
                          setCashAccountId(event.target.value)
                        }
                        className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                      >
                        <option value="">
                          Pilih akun kas/bank penerima
                        </option>

                        {activeCashAccounts.map((account) => (
                          <option
                            key={account.id_akun_kas_bank}
                            value={account.id_akun_kas_bank}
                          >
                            {account.nama}
                            {account.nomor_rekening
                              ? ` - ${account.nomor_rekening}`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      {error}
                    </div>
                  )}

                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    disabled={
                      loading ||
                      !onSubmitSpPayment ||
                      !cashAccountId ||
                      !paymentAmountValid
                    }
                  >
                    {loading
                      ? "Mencatat Pembayaran..."
                      : isWaitingInitial
                        ? "Catat Setoran Awal & Aktifkan Anggota"
                        : "Catat Setoran Simpanan Pokok"}
                  </Button>
                </form>
              )}
            </>
          )}

        {isFullyPaid && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-emerald-800">
              <IconCheck size={17} />

              <span className="text-sm font-bold">
                Simpanan Pokok Telah Lunas
              </span>
            </div>

            <p className="mt-1 text-xs leading-relaxed text-emerald-700">
              Total setoran Simpanan Pokok telah mencapai target{" "}
              {formatRupiah(targetSp)}. Kewajiban Simpanan Pokok anggota telah
              terpenuhi.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default function AnggotaVerificationModal({
  isOpen,
  anggota,
  role,
  cashAccounts,
  targetSimpananPokok,
  onClose,
  onVerifyAnggota,
  onRequestRevision,
  onTerimaAktifkan,
  onTolakSetoranAwal,
  onSubmitSpPayment,
}: AnggotaVerificationModalProps) {
  if (!isOpen || !anggota) return null;

  const apiAnggota = getApiAnggota(anggota);
  const status = apiAnggota.status_keanggotaan || "";
  const isIdentityReview = [
    "pending",
    "pending_data",
    "menunggu_verifikasi",
    "menunggu_revisi",
  ].includes(status);

  const isWaitingSp = status === "menunggu_sp";
  const isActive = status === "aktif";
  const isClosed = ["keluar", "nonaktif"].includes(status);

  const title = isIdentityReview
    ? "Verifikasi Pendaftaran Anggota"
    : isWaitingSp
      ? "Verifikasi Setoran Simpanan Pokok"
      : isActive
        ? "Detail dan Monitoring Anggota"
        : "Manajemen Keanggotaan";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="full"
      title={title}
      subtitle={`${apiAnggota.nama_lengkap} (${apiAnggota.nomor_anggota || apiAnggota.nomor_register || "-"})`}
    >
      <div className="mx-auto w-full max-w-[1440px] space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F1EB] text-[#09A46E]">
              <IconShield size={19} />
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#17211C]">
                Pemeriksaan dan Proses Keanggotaan
              </h3>

              <p className="mt-1 break-words text-xs text-[#647168]">
                {apiAnggota.email || apiAnggota.pengguna?.email || "-"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Badge variant={getStatusVariant(status)} size="sm">
              {formatStatus(status)}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.12fr)_minmax(390px,0.88fr)]">
          <div className="min-w-0">
            <AnggotaIdentityPanel anggota={apiAnggota} />
          </div>

          <div className="min-w-0 space-y-4">
            {isIdentityReview && (
              <KeanggotaanVerificationPanel
                anggota={apiAnggota}
                role={role}
                onVerifyAnggota={onVerifyAnggota}
                onRequestRevision={onRequestRevision}
              />
            )}

            {isWaitingSp && (
              <>
                <InitialDepositVerificationPanel
                  anggota={apiAnggota}
                  role={role}
                  onTerimaAktifkan={onTerimaAktifkan}
                  onTolakSetoranAwal={onTolakSetoranAwal}
                />

                <SpProgressPanel
                  anggota={apiAnggota}
                  role={role}
                  cashAccounts={cashAccounts}
                  targetSimpananPokok={targetSimpananPokok}
                  onSubmitSpPayment={onSubmitSpPayment}
                />
              </>
            )}

            {isActive && (
              <>
                <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <IconCheck size={17} />

                    <span className="text-sm font-bold">
                      Anggota Telah Aktif
                    </span>
                  </div>

                  <p className="mt-1 text-xs leading-relaxed text-emerald-700">
                    Keanggotaan telah diaktifkan. Anggota dapat
                    melanjutkan pembayaran Simpanan Pokok hingga
                    mencapai target lunas.
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-emerald-200 pt-3">
                    <div>
                      <p className="text-[11px] text-emerald-700">
                        Status Akun
                      </p>

                      <p className="mt-1 text-sm font-bold text-emerald-900">
                        {formatStatus(apiAnggota.pengguna?.status)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-emerald-700">
                        Role Akun
                      </p>

                      <p className="mt-1 text-sm font-bold text-emerald-900">
                        {apiAnggota.pengguna?.peran?.nama || "Anggota"}
                      </p>
                    </div>
                  </div>
                </section>

                <SpProgressPanel
                  anggota={apiAnggota}
                  role={role}
                  cashAccounts={cashAccounts}
                  targetSimpananPokok={targetSimpananPokok}
                  onSubmitSpPayment={onSubmitSpPayment}
                />
              </>
            )}

            {isClosed && (
              <section className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-4">
                <h3 className="text-sm font-bold text-[#17211C]">
                  Keanggotaan Tidak Aktif
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-[#647168]">
                  Keanggotaan ini telah berakhir atau dinonaktifkan.
                </p>

                <div className="mt-3 border-t border-[#E5EAE7] pt-3">
                  <InfoItem
                    label="Tanggal Dinonaktifkan"
                    value={formatDateTime(
                      apiAnggota.dinonaktifkan_pada,
                    )}
                  />
                </div>
              </section>
            )}

            {!isIdentityReview &&
              !isWaitingSp &&
              !isActive &&
              !isClosed && (
                <section className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-4">
                  <h3 className="text-sm font-bold text-[#17211C]">
                    Status Keanggotaan
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-[#647168]">
                    Status keanggotaan belum memiliki proses
                    verifikasi yang dapat dilakukan pada modal ini.
                  </p>
                </section>
              )}
          </div>
        </div>

        <div className="flex justify-end border-t border-[#F0F3EF] pt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
          >
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}