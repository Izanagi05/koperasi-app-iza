import { Badge, type BadgeVariant } from "@/components/ui/Badge";

const MAP: Record<string, { v: BadgeVariant; l?: string }> = {
  DRAFT: { v: "neutral", l: "Draf" },
  POSTED: { v: "success", l: "Diposting" },
  CANCELLED: { v: "danger", l: "Dibatalkan" },
  OPEN: { v: "success", l: "Terbuka" },
  CLOSED: { v: "neutral", l: "Ditutup" },
  LOCKED: { v: "danger", l: "Dikunci" },
  PENDING_VERIFICATION: { v: "warning", l: "Menunggu Verifikasi" },
  PENDING_APPROVAL: { v: "warning", l: "Menunggu Persetujuan" },
  VERIFIED: { v: "info", l: "Terverifikasi" },
  APPROVED: { v: "success", l: "Disetujui" },
  PAID: { v: "emerald", l: "Dibayar" },
  RECEIVED: { v: "info", l: "Diterima" },
  COMPLETED: { v: "info", l: "Selesai" },
  ACTIVE: { v: "success", l: "Aktif" },
  INACTIVE: { v: "neutral", l: "Nonaktif" },
  REVIEWED: { v: "info", l: "Ditinjau" },
  CALCULATING: { v: "warning", l: "Dihitung" },
  PENDING: { v: "warning", l: "Menunggu" },
  ACCEPTED: { v: "success", l: "Diterima" },
  REJECTED: { v: "danger", l: "Ditolak" },
  UNPAID: { v: "warning", l: "Belum Dibayar" },
  PARTIALLY_PAID: { v: "info", l: "Dibayar Sebagian" },
  PUBLISHED: { v: "success", l: "Terbit" },
  INCOME: { v: "success", l: "Masuk" },
  EXPENSE: { v: "danger", l: "Keluar" },
  TRANSFER: { v: "info", l: "Mutasi" },
  SUBMITTED: { v: "warning", l: "Diajukan" },
  UNDER_REVIEW: { v: "info", l: "Ditinjau" },
  DISBURSED: { v: "emerald", l: "Dicairkan" },
  EXTENDED: { v: "warning", l: "Diperpanjang" },
  PAID_OFF: { v: "emerald", l: "Lunas" },
  PAYMENT_PENDING: { v: "warning", l: "Menunggu Simpanan Pokok" },
};

export default function StatusBadge({ status, size = "sm" }: { status: string; size?: "sm" | "md" }) {
  const m = MAP[status] ?? { v: "neutral" as BadgeVariant };
  return (
    <Badge variant={m.v} size={size}>
      {m.l ?? status}
    </Badge>
  );
}
