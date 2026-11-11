import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  IconCheck,
  IconShield,
} from "@/components/ui/Icons";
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

  // Relasi yang perlu disertakan oleh API detail anggota.
  transaksi_simpanan?: SpPaymentTransaksi[] | null;
  pinjaman?: InitialPinjaman[] | null;
  jenis_pinjaman_awal?: InitialPinjamanType | null;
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

  // Status pendaftaran: menunggu_verifikasi/revisi -> menunggu_sp.
  onVerifyAnggota: (anggotaId: string) => Promise<boolean>;

  // Opsional sampai endpoint perubahan status revisi tersedia.
  onRequestRevision?: (anggotaId: string) => Promise<boolean>;

  // Callback transaksi SP.
  onSubmitSpPayment?: (
    payload: SpPaymentPayload,
  ) => Promise<boolean>;

  // Callback pengajuan pinjaman awal ID 4.
  onCreateInitialPinjaman?: (
    payload: InitialPinjamanPayload,
  ) => Promise<boolean>;

  // Callback aktivasi saja, tanpa membuat transaksi SP baru.
  onActivatePaidAnggota?: (
    anggotaId: string,
  ) => Promise<boolean>;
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

  return date.toLocaleDateString("id-ID", {
    dateStyle: "long",
  });
};

const formatStatus = (status?: string | null) => {
  const labels: Record<string, string> = {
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

const getDocumentUrl = (document: AnggotaDocument) =>
  document.file_url ||
  document.url ||
  document.path_file ||
  document.file_path ||
  document.lokasi_file ||
  null;

const getDocumentName = (document: AnggotaDocument) =>
  document.nama_dokumen ||
  document.jenis_dokumen ||
  document.nama_file ||
  "Dokumen pendukung";

const getDocumentType = (
  url: string,
  mimeType?: string | null,
) => {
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

/**
 * Transaksi yang dihitung sebagai pembayaran SP harus:
 * 1. Jenis simpanan pokok (ID 1).
 * 2. Status transaksi simpanan terverifikasi.
 * 3. Memiliki transaksi keuangan.
 * 4. Kategori keuangan SIMPANAN_POKOK (ID 1).
 *
 * Metode pembayaran tidak digunakan sebagai penentu pelunasan.
 */
const isVerifiedSpTransaksi = (
  transaksi: SpPaymentTransaksi,
) => {
  const categoryId = Number(
    transaksi.transaksi_keuangan?.id_kategori_transaksi,
  );

  const categoryCode =
    transaksi.transaksi_keuangan?.kategori_transaksi?.kode;

  const correctCategory =
    categoryId === 1 ||
    categoryCode === "SIMPANAN_POKOK";

  return (
    Number(transaksi.id_jenis_simpanan) === 1 &&
    transaksi.status === "terverifikasi" &&
    Boolean(transaksi.id_transaksi_keuangan) &&
    correctCategory &&
    (
      !transaksi.transaksi_keuangan?.status ||
      transaksi.transaksi_keuangan.status === "dibukukan"
    )
  );
};

/* =========================================================
   INFORMATION ITEM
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
      <span className="text-[#7A857F] block mb-1 text-xs">
        {label}
      </span>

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

  const documentType = getDocumentType(url, mimeType);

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

      {documentType === "image" ? (
        <div className="h-56 sm:h-64 bg-[#F1F3F1] flex items-center justify-center p-2">
          <img
            src={url}
            alt={title}
            className="max-h-full max-w-full object-contain rounded-md"
          />
        </div>
      ) : documentType === "pdf" ? (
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
   MEMBER IDENTITY PANEL
========================================================= */

function AnggotaIdentityPanel({
  anggota,
}: {
  anggota: ApiAnggota;
}) {
  const documents = anggota.dokumen_anggota ?? [];

  return (
    <div className="space-y-4">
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
          <InfoItem label="Tanggal Lahir" value={formatDate(anggota.tanggal_lahir)} />
          <InfoItem label="Jenis Kelamin" value={anggota.jenis_kelamin} />
          <InfoItem label="Pekerjaan" value={anggota.pekerjaan} />
          <InfoItem label="Nomor Telepon" value={anggota.nomor_telepon} />
          <InfoItem label="Email" value={anggota.email} />

          <div className="sm:col-span-2">
            <InfoItem label="Alamat Domisili" value={anggota.alamat} />
          </div>

          <InfoItem label="Nama Perusahaan" value={anggota.nama_perusahaan} />
          <InfoItem label="Jabatan" value={anggota.jabatan} />

          <div className="sm:col-span-2">
            <InfoItem label="Alamat Pekerjaan" value={anggota.alamat_pekerjaan} />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h3 className="font-bold text-sm text-[#17211C]">
            Dokumen Identitas
          </h3>

          <p className="text-xs text-[#7A857F] mt-0.5">
            Periksa foto KTP dan dokumen pendukung.
          </p>
        </div>

        <DocumentPreview
          title="Foto KTP"
          url={anggota.foto_ktp}
        />

        {documents.length > 0 ? (
          <div className="space-y-3">
            <h4 className="font-semibold text-xs text-[#526158]">
              Dokumen Pendukung ({documents.length})
            </h4>

            {documents.map((document, index) => (
              <DocumentPreview
                key={document.id_dokumen ?? index}
                title={getDocumentName(document)}
                url={getDocumentUrl(document)}
                mimeType={document.mime_type}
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

      <section className="rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] p-4 space-y-3">
        <h3 className="font-bold text-xs text-[#17211C]">
          Informasi Pendaftaran
        </h3>

        <InfoItem label="Nomor Registrasi" value={anggota.nomor_anggota} />
        <InfoItem label="Tanggal Pendaftaran" value={formatDateTime(anggota.created_at)} />
        <InfoItem label="Tanggal Diaktifkan" value={formatDateTime(anggota.diaktifkan_pada)} />

        <div className="flex justify-between items-center gap-3 text-xs">
          <span className="text-[#7A857F]">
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

/* =========================================================
   MEMBERSHIP VERIFICATION PANEL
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

  const isSecretary = role === "sekretaris";
  const isChair = role === "ketua";
  const canVerify = isSecretary || isChair;

  const isWaiting =
    status === "menunggu_verifikasi" ||
    status === "menunggu_revisi";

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
    if (
      !canVerify ||
      !onRequestRevision ||
      !isWaiting ||
      loading
    ) {
      return;
    }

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
          Verifikasi dilakukan oleh Sekretaris sebelum anggota
          masuk ke proses pembayaran Simpanan Pokok.
        </p>
      </div>

      <div className="p-4 space-y-4">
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
                Aksi Minta Revisi belum tersedia karena callback
                perubahan status revisi belum dihubungkan.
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
   MEMBERSHIP PAYMENT PANEL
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
  onSubmitSpPayment?: (
    payload: SpPaymentPayload,
  ) => Promise<boolean>;
  onCreateInitialPinjaman?: (
    payload: InitialPinjamanPayload,
  ) => Promise<boolean>;
  onActivatePaidAnggota?: (
    anggotaId: string,
  ) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<
    "langsung" | "angsuran" | "pinjaman"
  >("langsung");

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "tunai" | "transfer" | "qris"
  >("tunai");

  const [cashAccountId, setCashAccountId] = useState("");
  const [tenor, setTenor] = useState("3");
  const [tenorType, setTenorType] = useState<
    "kesepakatan" | "bebas"
  >("kesepakatan");
  const [pinjamanPurpose, setPinjamanPurpose] = useState(
    "Pelunasan Simpanan Pokok awal keanggotaan.",
  );

  const [loading, setLoading] = useState(false);

  const isTreasurer = role === "bendahara";
  const isChair = role === "ketua";
  const canManagePayment = isTreasurer || isChair;

  const transaksi = anggota.transaksi_simpanan ?? [];

  const verifiedSpTransaksi = transaksi.filter(
    isVerifiedSpTransaksi,
  );

  const totalPaid = verifiedSpTransaksi.reduce(
    (sum, transaksi) => sum + Number(transaksi.nominal || 0),
    0,
  );

  const remaining = Math.max(
    0,
    BASIC_SAVINGS_AMOUNT - totalPaid,
  );

  const isFullyPaid = totalPaid >= BASIC_SAVINGS_AMOUNT;
  const anggotaId = String(anggota.id_anggota);

  const activePinjaman = (anggota.pinjaman ?? []).find(
    (pinjaman) =>
      Number(pinjaman.id_jenis_pinjaman) === INITIAL_LOAN_TYPE_ID,
  );

  const initialPinjamanType =
    anggota.jenis_pinjaman_awal ||
    activePinjaman?.jenis_pinjaman ||
    null;

  const activeCashAccounts = cashAccounts.filter(
    (account) => account?.aktif !== false,
  );

  const selectedAccount = activeCashAccounts.find(
    (account) =>
      String(account.id_akun_kas_bank) === cashAccountId,
  );

  const amount = Number(paymentAmount);
  const pinjamanAmount = remaining;
  const pinjamanMinimum = Number(
    initialPinjamanType?.minimal_pinjaman || 0,
  );
  const pinjamanMaximum = Number(
    initialPinjamanType?.maksimal_pinjaman || 0,
  );
  const requestedTenor = Number(tenor);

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

  const paymentAmountValid =
    Number.isFinite(amount) &&
    amount > 0 &&
    amount <= remaining;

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

    const nominal =
      mode === "langsung"
        ? remaining
        : amount;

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
        tenor:
          mode === "angsuran"
            ? requestedTenor
            : undefined,
        jenisTenor:
          mode === "angsuran"
            ? tenorType
            : undefined,
      });

      if (success) {
        setPaymentAmount("");
      }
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

  if (anggota.status_keanggotaan !== "menunggu_sp") {
    return null;
  }

  return (
    <section className="rounded-xl border border-[#DCE3DE] overflow-hidden">
      <div className="px-4 py-3 bg-[#F8FAF7] border-b border-[#DCE3DE]">
        <h3 className="font-bold text-sm text-[#17211C]">
          Simpanan Pokok Awal
        </h3>

        <p className="text-xs text-[#7A857F] mt-0.5">
          Pilih metode pembayaran untuk menyelesaikan kewajiban
          Simpanan Pokok anggota.
        </p>
      </div>

      <div className="p-4 space-y-4">
        {/* RINGKASAN NOMINAL */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#F8FAF7] border border-[#E8ECE8] p-3">
            <p className="text-[11px] text-[#7A857F]">
              Total Kewajiban
            </p>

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
            <span className="text-[#647168]">
              Sisa Simpanan Pokok
            </span>

            <strong className="text-[#17211C]">
              {formatRupiah(remaining)}
            </strong>
          </div>

          <div className="h-2 bg-[#E8ECE8] rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-[#09A46E] rounded-full transition-all"
              style={{
                width: `${Math.min(
                  100,
                  (totalPaid / BASIC_SAVINGS_AMOUNT) * 100,
                )}%`,
              }}
            />
          </div>

          <p className="text-[11px] text-[#89948C] mt-2">
            Pembayaran dari berbagai metode digabung berdasarkan
            transaksi SP yang sudah terverifikasi.
          </p>
        </div>

        {/* RIWAYAT PEMBAYARAN SP */}
        <div className="space-y-2">
          <h4 className="font-semibold text-xs text-[#526158]">
            Riwayat Pembayaran Simpanan Pokok
          </h4>

          {verifiedSpTransaksi.length > 0 ? (
            <div className="rounded-lg border border-[#E8ECE8] divide-y divide-[#F0F3EF]">
              {verifiedSpTransaksi.map((transaksi) => (
                <div
                  key={transaksi.id_transaksi_simpanan}
                  className="p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#17211C]">
                      {transaksi.metode_pembayaran || "Pembayaran SP"}
                    </p>

                    <p className="text-[11px] text-[#89948C] mt-0.5">
                      {formatDateTime(transaksi.tanggal_pembayaran)}
                    </p>

                    <p className="text-[10px] text-[#89948C] mt-0.5">
                      ID transaksi: {transaksi.id_transaksi_simpanan}
                    </p>
                  </div>

                  <span className="text-xs font-semibold text-[#09A46E] tabular-nums">
                    {formatRupiah(transaksi.nominal)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#DCE3DE] bg-[#F8FAF7] p-3">
              <p className="text-xs text-[#7A857F]">
                Belum ditemukan transaksi Simpanan Pokok yang
                terverifikasi dan terhubung dengan kategori keuangan
                SIMPANAN_POKOK.
              </p>
            </div>
          )}
        </div>

        {/* SUDAH LUNAS */}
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
                Total pembayaran terverifikasi telah mencapai
                kewajiban Simpanan Pokok.
              </p>
            </div>

            {canManagePayment && (
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                disabled={
                  loading ||
                  !onActivatePaidAnggota
                }
                onClick={() => void handleActivate()}
              >
                {loading
                  ? "Memproses..."
                  : "Jadikan Anggota"}
              </Button>
            )}

            {!onActivatePaidAnggota && (
              <p className="text-[11px] text-amber-700">
                Aktivasi belum dapat dilakukan karena aksi aktivasi
                tanpa pencatatan pembayaran baru belum dihubungkan.
              </p>
            )}
          </div>
        ) : (
          <>
            {/* ROLE */}
            {!canManagePayment ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs text-amber-800">
                  Pembayaran Simpanan Pokok dan pengajuan pinjaman
                  awal diproses oleh Bendahara. Ketua juga memiliki
                  akses untuk menjalankan proses ini.
                </p>
              </div>
            ) : (
              <>
                {/* PILIHAN METODE */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-xs text-[#526158]">
                    Pilih Metode Penyelesaian SP
                  </h4>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      {
                        value: "langsung",
                        label: "Bayar Langsung",
                      },
                      {
                        value: "angsuran",
                        label: "Angsuran",
                      },
                      {
                        value: "pinjaman",
                        label: "Pinjaman",
                      },
                    ].map((option) => {
                      const selected = mode === option.value;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          disabled={
                            option.value === "pinjaman" && hasPinjaman
                          }
                          onClick={() =>
                            setMode(
                              option.value as
                                | "langsung"
                                | "angsuran"
                                | "pinjaman",
                            )
                          }
                          className={`rounded-lg border p-2 text-[11px] font-semibold transition-colors ${
                            selected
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
                      );
                    })}
                  </div>
                </div>

                {/* FORM BAYAR LANGSUNG */}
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
                          onChange={(event) =>
                            setPaymentAmount(event.target.value)
                          }
                          placeholder="Masukkan nominal angsuran"
                          className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                        />
                      )}

                      {mode === "angsuran" && (
                        <p className="text-[11px] text-[#89948C] mt-1">
                          Maksimal pembayaran saat ini: {formatRupiah(remaining)}.
                          Ketentuan minimal mengikuti kebijakan angsuran koperasi.
                        </p>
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
                            onChange={(event) =>
                              setTenorType(
                                event.target.value as
                                  | "kesepakatan"
                                  | "bebas",
                              )
                            }
                            className="w-full rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                          >
                            <option value="kesepakatan">
                              Sesuai Kesepakatan
                            </option>

                            <option value="bebas">
                              Bebas
                            </option>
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
                            onChange={(event) =>
                              setTenor(event.target.value)
                            }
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

                    <div>
                      <label className="block text-xs font-medium text-[#526158] mb-1.5">
                        Kas / Bank Tujuan
                      </label>

                      <select
                        value={cashAccountId}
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

                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      disabled={
                        loading ||
                        !onSubmitSpPayment ||
                        !cashAccountId ||
                        (
                          mode === "angsuran" &&
                          !paymentAmountValid
                        )
                      }
                      onClick={() => void handleSubmitPayment()}
                    >
                      {loading
                        ? "Memproses..."
                        : mode === "langsung"
                          ? "Bayar Langsung"
                          : "Catat Angsuran"}
                    </Button>

                    {!onSubmitSpPayment && (
                      <p className="text-[11px] text-amber-700">
                        Aksi pencatatan transaksi belum terhubung
                        dengan thunk pembayaran Simpanan Pokok.
                      </p>
                    )}
                  </div>
                )}

                {/* FORM PINJAMAN AWAL */}
                {mode === "pinjaman" && (
                  <div className="rounded-xl border border-[#DCE3DE] p-4 space-y-3">
                    <div>
                      <h4 className="font-bold text-sm text-[#17211C]">
                        Pinjaman Awal Penutup SP
                      </h4>

                      <p className="text-xs text-[#7A857F] mt-1">
                        Pengajuan khusus untuk menutup sisa Simpanan
                        Pokok anggota. Jenis pinjaman menggunakan ID 4.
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
                        label="ID Jenis Pinjaman"
                        value={INITIAL_LOAN_TYPE_ID}
                      />

                      <InfoItem
                        label="Minimal Pinjaman"
                        value={
                          initialPinjamanType?.minimal_pinjaman != null
                            ? formatRupiah(initialPinjamanType.minimal_pinjaman)
                            : "Mengikuti konfigurasi database"
                        }
                      />

                      <InfoItem
                        label="Maksimal Pinjaman"
                        value={
                          initialPinjamanType?.maksimal_pinjaman != null
                            ? formatRupiah(initialPinjamanType.maksimal_pinjaman)
                            : "Mengikuti konfigurasi database"
                        }
                      />

                      <InfoItem
                        label="Biaya Administrasi"
                        value={
                          initialPinjamanType?.biaya_administrasi != null
                            ? formatRupiah(initialPinjamanType.biaya_administrasi)
                            : "Mengikuti konfigurasi database"
                        }
                      />

                      <InfoItem
                        label="Periode Biaya"
                        value={
                          initialPinjamanType?.periode_biaya_bulan
                            ? `${initialPinjamanType.periode_biaya_bulan} bulan`
                            : "Mengikuti konfigurasi database"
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

                      <p className="text-[11px] text-[#89948C] mt-1">
                        Nominal mengikuti sisa kewajiban SP agar tidak
                        terjadi kelebihan alokasi.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#526158] mb-1.5">
                        Tenor (Bulan)
                      </label>

                      <input
                        type="number"
                        min={initialPinjamanType?.tenor_minimal || 1}
                        max={initialPinjamanType?.tenor_maksimal || undefined}
                        value={tenor}
                        onChange={(event) =>
                          setTenor(event.target.value)
                        }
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
                        onChange={(event) =>
                          setPinjamanPurpose(event.target.value)
                        }
                        className="w-full resize-none rounded-lg border border-[#DCE3DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#09A46E]"
                      />
                    </div>

                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                      <p className="text-xs text-blue-800 leading-relaxed">
                        Pengajuan dibuat oleh Bendahara. Pinjaman tetap
                        membutuhkan persetujuan Bendahara dan Ketua.
                        Setelah disetujui, pencairan dilakukan melalui
                        menu Manajemen Pencairan.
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

                    {!onCreateInitialPinjaman && (
                      <p className="text-[11px] text-amber-700">
                        Aksi pengajuan pinjaman belum terhubung
                        dengan thunk pembuatan pinjaman.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* PINJAMAN AWAL YANG SUDAH ADA */}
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
              label="Nominal Disetujui"
              value={
                activePinjaman.jumlah_pokok_disetujui != null
                  ? formatRupiah(activePinjaman.jumlah_pokok_disetujui)
                  : "-"
              }
            />

            <InfoItem
              label="Tanggal Pengajuan"
              value={formatDateTime(activePinjaman.diajukan_pada)}
            />

            <InfoItem
              label="Tanggal Pencairan"
              value={formatDateTime(activePinjaman.dicairkan_pada)}
            />

            <div className="border-t border-[#F0F3EF] pt-3">
              <p className="text-xs font-semibold text-[#526158] mb-2">
                Persetujuan Pinjaman
              </p>

              {activePinjaman.persetujuan?.length ? (
                activePinjaman.persetujuan.map((approval) => (
                  <div
                    key={approval.peran_penyetuju}
                    className="flex items-center justify-between gap-3 py-1"
                  >
                    <span className="text-xs text-[#647168] capitalize">
                      {approval.peran_penyetuju}
                    </span>

                    <Badge
                      variant={
                        approval.keputusan === "disetujui"
                          ? "success"
                          : "warning"
                      }
                      size="sm"
                    >
                      {approval.keputusan}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#89948C]">
                  Detail persetujuan belum tersedia dari API.
                </p>
              )}
            </div>
          </div>
        )}

        {!canManagePayment && !isFullyPaid && (
          <p className="text-[11px] text-[#89948C]">
            Anda dapat melihat riwayat pembayaran, tetapi tidak dapat
            mencatat transaksi atau mengajukan pinjaman dari akun ini.
          </p>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   MAIN MODAL COMPONENT
========================================================= */

export default function AnggotaVerificationModal({
  isOpen,
  anggota,
  role,
  cashAccounts,
  onClose,
  onVerifyAnggota,
  onRequestRevision,
  onSubmitSpPayment,
  onCreateInitialPinjaman,
  onActivatePaidAnggota,
}: AnggotaVerificationModalProps) {
  if (!isOpen || !anggota) return null;

  const apiAnggota = getApiAnggota(anggota);
  const status = apiAnggota.status_keanggotaan;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="xl"
      title={
        status === "aktif"
          ? "Profil Keanggotaan"
          : "Manajemen Keanggotaan"
      }
      subtitle={`${apiAnggota.nama_lengkap} (${apiAnggota.nomor_anggota || "-"})`}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* KIRI: DATA IDENTITAS DAN DOKUMEN */}
          <div className="min-w-0">
            <AnggotaIdentityPanel anggota={apiAnggota} />
          </div>

          {/* KANAN: STATUS DAN PROSES */}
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
                  Tindakan yang tersedia menyesuaikan status anggota
                  dan role pengurus yang sedang login.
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

              <Badge
                variant={getStatusVariant(status)}
                size="sm"
              >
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
                  Proses keanggotaan dan kewajiban Simpanan Pokok
                  telah selesai.
                </p>
              </div>
            ) : status === "keluar" ? (
              <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-4">
                <p className="text-xs text-[#647168]">
                  Keanggotaan ini telah berakhir. Tidak ada tindakan
                  verifikasi atau pembayaran yang tersedia.
                </p>
              </div>
            ) : (
              <>
                <KeanggotaanVerificationPanel
                  anggota={apiAnggota}
                  role={role}
                  onVerifyAnggota={onVerifyAnggota}
                  onRequestRevision={onRequestRevision}
                />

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