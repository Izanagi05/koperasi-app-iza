import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { FormError, Field, TextArea } from "./Field";

/**
 * Modal konfirmasi. `onConfirm` mengembalikan pesan galat (string) bila gagal, atau undefined bila sukses.
 * Set `askReason` untuk meminta alasan (mis. pembatalan).
 */
export default function ConfirmModal({
  isOpen,
  onClose,
  title,
  message,
  confirmLabel = "Ya, Lanjutkan",
  danger = false,
  askReason = false,
  onConfirm,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  askReason?: boolean;
  onConfirm: (reason: string) => string | undefined | void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const close = () => {
    setReason("");
    setError("");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={close} title={title} maxWidth="sm">
      <div className="space-y-4 text-xs">
        <p className="text-[#526158] leading-relaxed">{message}</p>
        {askReason && (
          <Field label="Alasan">
            <TextArea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Tuliskan alasan..." />
          </Field>
        )}
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" size="sm" onClick={close}>
            Batal
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            size="sm"
            onClick={() => {
              const err = onConfirm(reason);
              if (err) setError(err);
              else close();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
