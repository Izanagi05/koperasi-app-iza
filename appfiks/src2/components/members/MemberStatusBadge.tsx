import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import type { MemberStatus } from "@/types";

const MAP: Record<MemberStatus, { l: string; v: BadgeVariant }> = {
  PENDING_VERIFICATION: { l: "Menunggu Verifikasi Berkas", v: "warning" },
  PAYMENT_PENDING: { l: "Menunggu Simpanan Pokok", v: "info" },
  ACTIVE: { l: "Aktif", v: "success" },
  INACTIVE: { l: "Nonaktif", v: "neutral" },
};

export default function MemberStatusBadge({ status }: { status: MemberStatus }) {
  return <Badge variant={MAP[status].v} size="sm">{MAP[status].l}</Badge>;
}
