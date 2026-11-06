import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import ConfirmModal from "@/components/common/ConfirmModal";
import StatusBadge from "@/components/common/StatusBadge";
import { fmtDate, rp } from "@/utils/format";
import type { KeuanganTransaksi } from "@/types/cooperative-modules";

type Dialog = "verify" | "post" | "cancel" | null;

export default function DetailTransaksiKeuanganModal({
  transaction,
  categoryName,
  accountDescription,
  currentUserId,
  canWrite,
  onClose,
  onVerify,
  onPost,
  onCancel,
}: {
  transaction?: KeuanganTransaksi;
  categoryName: (id: string) => string;
  accountDescription: (transaction: KeuanganTransaksi) => string;
  currentUserId: string;
  canWrite: boolean;
  onClose: () => void;
  onVerify: () => Promise<string | void>;
  onPost: () => Promise<string | void>;
  onCancel: () => Promise<string | void>;
}) {
  const [dialog, setDialog] = useState<Dialog>(null);

  if (!transaction) return null;

  return (
    <>
      <Modal
        isOpen
        onClose={onClose}
        title={transaction.referenceNumber}
        subtitle={fmtDate(transaction.date)}
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <NilaiDetail
              label="Jenis"
              value={
                transaction.direction === "INCOME"
                  ? "Pemasukan"
                  : transaction.direction === "EXPENSE"
                    ? "Pengeluaran"
                    : "Mutasi"
              }
            />
            <NilaiDetail
              label="Status"
              value={<StatusBadge status={transaction.status} />}
            />
            <NilaiDetail
              label="Kategori"
              value={categoryName(transaction.categoryId)}
            />
            <NilaiDetail
              label="Kas / Bank"
              value={accountDescription(transaction)}
            />
            <NilaiDetail
              label="Metode"
              value={transaction.paymentMethod ?? "-"}
            />
            <NilaiDetail label="Nominal" value={rp(transaction.amount)} />
            <NilaiDetail label="Sumber" value={transaction.sourceModule ?? "-"} />
            <NilaiDetail label="Dicatat oleh" value={transaction.createdBy} />
            <NilaiDetail
              label="Diverifikasi oleh"
              value={transaction.verifiedBy ?? "-"}
            />
            <NilaiDetail
              label="Tanggal Verifikasi"
              value={transaction.verifiedAt ? fmtDate(transaction.verifiedAt) : "-"}
            />
          </div>
          <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-3">
            {transaction.description || "-"}
          </div>
          {canWrite && (
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              {["PENDING_VERIFICATION", "DRAFT"].includes(transaction.status) && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setDialog("verify")}
                >
                  Verifikasi
                </Button>
              )}
              {transaction.status === "VERIFIED" && (
                <Button size="sm" onClick={() => setDialog("post")}>
                  Tandai Dibukukan
                </Button>
              )}
              {transaction.status !== "CANCELLED" && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setDialog("cancel")}
                >
                  Batalkan
                </Button>
              )}
            </div>
          )}
          {transaction.createdBy === currentUserId &&
            transaction.status === "PENDING_VERIFICATION" && (
              <p className="text-[11px] text-amber-700">
                Transaksi ini dicatat oleh akun Anda; pastikan verifikasi
                dilakukan sesuai kebijakan pemisahan tugas.
              </p>
            )}
        </div>
      </Modal>

      <ConfirmModal
        isOpen={dialog === "verify"}
        onClose={() => setDialog(null)}
        title="Verifikasi Transaksi"
        message="Pastikan bukti dan nominal sudah sesuai."
        confirmLabel="Verifikasi"
        onConfirm={onVerify}
      />
      <ConfirmModal
        isOpen={dialog === "post"}
        onClose={() => setDialog(null)}
        title="Tandai Transaksi Dibukukan"
        message="Status transaksi akan diubah menjadi dibukukan. Endpoint ini tidak membuat jurnal secara otomatis."
        confirmLabel="Ubah Status"
        onConfirm={onPost}
      />
      <ConfirmModal
        isOpen={dialog === "cancel"}
        onClose={() => setDialog(null)}
        title="Batalkan Transaksi"
        danger
        message="Status transaksi akan diubah menjadi dibatalkan."
        confirmLabel="Batalkan"
        onConfirm={onCancel}
      />
    </>
  );
}

function NilaiDetail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#7A857F]">
        {label}
      </div>
      <div className="font-semibold text-[#17211C]">{value}</div>
    </div>
  );
}
