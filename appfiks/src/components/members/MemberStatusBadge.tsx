import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import type { AnggotaStatus } from "@/types";

const MAP: Partial<Record<AnggotaStatus, { l: string; v: BadgeVariant }>> = {
  PENDING_VERIFICATION: { l: "Menunggu Verifikasi Berkas", v: "warning" },
  PAYMENT_PENDING: { l: "Menunggu Simpanan Pokok", v: "info" },
  ACTIVE: { l: "Aktif", v: "success" },
  INACTIVE: { l: "Nonaktif", v: "neutral" },
  menunggu_verifikasi: { l: "Menunggu Verifikasi", v: "warning" },
  menunggu_revisi: { l: "Menunggu Revisi", v: "warning" },
  menunggu_sp: { l: "Menunggu Simpanan Pokok", v: "info" },
  aktif: { l: "Aktif", v: "success" },
  keluar: { l: "Keluar", v: "neutral" },
  calon: { l: "Calon Anggota", v: "warning" },
  anggota: { l: "Anggota", v: "success" },
};

export default function AnggotaStatusBadge({ status }: { status: AnggotaStatus }) {
  const item = MAP[status] ?? { l: String(status), v: "neutral" as BadgeVariant };
  return <Badge variant={item.v} size="sm">{item.l}</Badge>;
}
