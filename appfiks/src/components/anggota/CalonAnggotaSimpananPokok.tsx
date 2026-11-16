import { useEffect, useMemo, useState } from "react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchJenisSimpanan,
  fetchSimpanan,
  fetchSimpananAccounts,
  submitSavingsDeposit,
} from "@/store/slices/simpananSlice";

import type { SimpananTransaksi } from "@/types";
import { rp, fmtDate } from "@/utils/format";

// Shape setoran_awal_sp dari auth state
interface SetoranAwal {
  id_transaksi_simpanan: number;
  id_simpanan: number;
  nominal: string;
  tanggal_pembayaran: string;
  metode_pembayaran: string;
  bukti_pembayaran: string | null;
  jenis_transaksi: string;
  status: "menunggu" | "diterima" | "ditolak";
  catatan: string | null;
}

interface Props {
  memberId: string;
  memberName: string;
  registrationNumber: string;
  canSubmit: boolean;
  alreadyPaid?: boolean;
  fallbackAmount: number;
  setoranAwal: SetoranAwal | null;
}

type PaymentMethod = "TRANSFER" | "QRIS" | "TUNAI";

function normalizeStatus(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

function getTransactionStatus(transaction: any): string {
  return normalizeStatus(
    transaction.status ??
    transaction.status_transaksi ??
    transaction.status_pembayaran,
  );
}

function getTransactionId(transaction: any): string {
  return String(
    transaction.id_transaksi_simpanan ??
    transaction.id ??
    transaction.id_transaksi ??
    "",
  );
}

function getTransactionAmount(transaction: any): number {
  return Number(transaction.nominal ?? transaction.amount ?? 0);
}

function getTransactionDate(transaction: any): string {
  return (
    transaction.tanggal_pembayaran ??
    transaction.transactionDate ??
    transaction.created_at ??
    ""
  );
}

function getStatusLabel(status: string): string {
  if (["menunggu", "pending", "pending_verifikasi"].includes(status)) {
    return "Menunggu verifikasi";
  }

  if (["diterima", "accepted", "confirmed", "berhasil"].includes(status)) {
    return "Pembayaran diterima";
  }

  if (["ditolak", "rejected"].includes(status)) {
    return "Pembayaran ditolak";
  }

  return status || "Belum diketahui";
}

export default function CalonAnggotaSimpananPokok({
  memberId,
  memberName,
  registrationNumber,
  canSubmit,
  alreadyPaid = false,
  fallbackAmount,
  setoranAwal,
}: Props) {
  const dispatch = useAppDispatch();

  const {
    allItems,
    accounts,
    jenisSimpananItems,
    loadingAll,
    loadingAccounts,
    loadingJenisSimpanan,
    error,
    jenisSimpananError,
  } = useAppSelector((state) => state.simpanan);

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("TRANSFER");

  const [proofFile, setProofFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // ✅ Cek dari setoran_awal_sp di auth state dulu (tanpa perlu tunggu fetch)
  const setoranAwalStatus = setoranAwal
    ? normalizeStatus(setoranAwal.status)
    : null;

  const hasSetoranAwal = setoranAwal !== null;
  const setoranAwalPending = setoranAwalStatus === "menunggu";
  const setoranAwalDiterima = setoranAwalStatus === "diterima";
  const setoranAwalDitolak = setoranAwalStatus === "ditolak";

  useEffect(() => {
    if (!memberId) return;

    void dispatch(fetchSimpanan({ memberId }));
    void dispatch(fetchSimpananAccounts({ memberId }));
    void dispatch(fetchJenisSimpanan());
  }, [dispatch, memberId]);

  const pokokType = useMemo(
    () =>
      jenisSimpananItems.find(
        (item) => String(item.kode).toUpperCase() === "POKOK",
      ),
    [jenisSimpananItems],
  );

  const pokokAccount = useMemo(() => {
    if (!pokokType) return undefined;

    return accounts.find((account: any) => {
      const accountMemberId = String(
        account.id_anggota ?? account.memberId ?? "",
      );

      const accountTypeId = String(account.id_jenis_simpanan ?? "");

      const belongsToMember =
        !accountMemberId || accountMemberId === String(memberId);

      return (
        belongsToMember &&
        accountTypeId === String(pokokType.id_jenis_simpanan)
      );
    });
  }, [accounts, memberId, pokokType]);

  const savingsAccountId =
    (pokokAccount as any)?.id_simpanan ??
    (pokokAccount as any)?.id ??
    undefined;

  const savingsTypeId = pokokType?.id_jenis_simpanan;

  // Setoran awal Simpanan Pokok minimal Rp 100.000 untuk aktivasi anggota (target penuh Rp 1.000.000)
  const amount = fallbackAmount > 0 ? fallbackAmount : 100_000;

  const pokokTransactions = useMemo(() => {
    return (allItems as any[]).filter((transaction) => {
      const transactionMemberId = String(
        transaction.id_anggota ?? transaction.memberId ?? "",
      );

      if (transactionMemberId !== String(memberId)) return false;

      const transactionAccountId = String(
        transaction.id_simpanan ?? transaction.savingsAccountId ?? "",
      );

      if (savingsAccountId && transactionAccountId) {
        return transactionAccountId === String(savingsAccountId);
      }

      const transactionTypeId = String(
        transaction.id_jenis_simpanan ?? "",
      );

      if (savingsTypeId && transactionTypeId) {
        return transactionTypeId === String(savingsTypeId);
      }

      const transactionType = String(
        transaction.type ?? transaction.kode_jenis_simpanan ?? "",
      ).toUpperCase();

      return transactionType === "POKOK";
    });
  }, [allItems, memberId, savingsAccountId, savingsTypeId]);

  const sortedTransactions = useMemo(
    () =>
      [...pokokTransactions].sort((a: any, b: any) => {
        const dateA = new Date(getTransactionDate(a) || 0).getTime();
        const dateB = new Date(getTransactionDate(b) || 0).getTime();
        return dateB - dateA;
      }),
    [pokokTransactions],
  );

  // ✅ Untuk tampilan status & riwayat: tetap pakai sortedTransactions dari redux
  // tapi pendingTransaction diprioritaskan dari setoranAwal jika ada
  const acceptedTransaction = sortedTransactions.find((t: any) =>
    ["diterima", "accepted", "confirmed", "berhasil"].includes(
      getTransactionStatus(t),
    ),
  );

  const pendingTransaction = sortedTransactions.find((t: any) =>
    ["menunggu", "pending", "pending_verifikasi"].includes(
      getTransactionStatus(t),
    ),
  );

  const rejectedTransaction = sortedTransactions.find((t: any) =>
    ["ditolak", "rejected"].includes(getTransactionStatus(t)),
  );

  const isPaid = alreadyPaid || setoranAwalDiterima || Boolean(acceptedTransaction);

  // ✅ Sudah ada pengajuan jika setoranAwal ada (menunggu/diterima/ditolak)
  // atau ada di redux; form upload disembunyikan jika ada pengajuan pending/diterima
  const hasPendingSubmission =
    setoranAwalPending ||
    (!hasSetoranAwal && Boolean(pendingTransaction));

  const hasRejectedSubmission =
    setoranAwalDitolak ||
    (!hasSetoranAwal && Boolean(rejectedTransaction) && !pendingTransaction);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setFormError("");
    setSuccessMessage("");

    const file = event.target.files?.[0] ?? null;

    if (!file) {
      setProofFile(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setProofFile(null);
      setFormError("Bukti pembayaran harus berupa JPG, PNG, atau WEBP.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProofFile(null);
      setFormError("Ukuran bukti pembayaran maksimal 5 MB.");
      event.target.value = "";
      return;
    }

    setProofFile(file);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setFormError("");
    setSuccessMessage("");

    if (!canSubmit) {
      setFormError(
        "Pembayaran belum dapat dilakukan karena pendaftaran belum terverifikasi.",
      );
      return;
    }

    if (!memberId) {
      setFormError("ID anggota tidak ditemukan. Silakan login ulang.");
      return;
    }

    if (!proofFile) {
      setFormError("Silakan pilih bukti pembayaran terlebih dahulu.");
      return;
    }

    if (paymentMethod === "TUNAI") {
      setFormError(
        "Pembayaran tunai dilakukan langsung kepada kasir koperasi.",
      );
      return;
    }

    try {
      setSubmitting(true);

      const result = await dispatch(
        submitSavingsDeposit({
          memberId,
          memberName,
          type: "POKOK" as SimpananTransaksi["type"],
          amount,
          paymentMethod,
          id_jenis_simpanan: savingsTypeId,
          id_simpanan: savingsAccountId,
          proofImage: proofFile,
          notes,
          isPending: true,
        }),
      ).unwrap();

      setSuccessMessage(result.message);
      setProofFile(null);
      setNotes("");

      void dispatch(fetchSimpanan({ memberId }));
    } catch (submitError) {
      setFormError(
        typeof submitError === "string"
          ? submitError
          : "Gagal mengirim bukti pembayaran. Silakan coba kembali.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!memberId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Data anggota tidak ditemukan. Silakan login ulang untuk melihat
        informasi pembayaran.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Info nominal & nomor registrasi */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500">
            Kewajiban Simpanan Pokok
          </p>

          <p className="mt-1 text-2xl font-bold text-[#17211C]">
            {rp(amount)}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {pokokType?.nama ?? "Simpanan Pokok"}
          </p>
        </div>

        <div className="rounded-lg bg-white px-3 py-2 text-xs text-gray-600">
          <p className="font-semibold text-gray-800">Nomor Registrasi</p>
          <p className="mt-1 font-mono text-sm font-bold text-emerald-800">
            {registrationNumber || "-"}
          </p>
        </div>
      </div>

      {loadingJenisSimpanan || loadingAccounts ? (
        <p className="text-sm text-gray-500">
          Memuat informasi rekening simpanan...
        </p>
      ) : null}

      {!loadingJenisSimpanan && !pokokType && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Data jenis Simpanan Pokok belum ditemukan pada master jenis
          simpanan.
        </div>
      )}

      {/* ✅ Status: sudah diterima */}
      {isPaid && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-semibold text-emerald-800">
            <span className="mr-2">✓</span>
            Simpanan Pokok sudah diterima
          </p>

          <p className="mt-1 text-sm text-emerald-700">
            Pembayaran Simpanan Pokok Anda telah dikonfirmasi oleh bendahara.
          </p>
        </div>
      )}

      {/* ✅ Status: pengajuan sedang menunggu verifikasi
           — ditampilkan sebagai pengganti form upload */}
      {!isPaid && hasPendingSubmission && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <p className="font-semibold text-blue-900">
            Bukti pembayaran sedang diverifikasi
          </p>

          <p className="mt-1 text-sm text-blue-800">
            Pengajuan pembayaran telah tercatat. Silakan menunggu
            pemeriksaan bendahara.
          </p>

          <div className="mt-3 rounded-lg border border-blue-200 bg-white p-3 text-xs text-blue-800">
            <div className="grid grid-cols-2 gap-y-1">
              <span className="text-gray-500">Nominal</span>
              <span className="font-semibold">
                {rp(
                  setoranAwal
                    ? Number(setoranAwal.nominal)
                    : getTransactionAmount(pendingTransaction),
                )}
              </span>

              <span className="text-gray-500">Metode</span>
              <span className="font-semibold">
                {setoranAwal
                  ? setoranAwal.metode_pembayaran
                  : (pendingTransaction?.metode_pembayaran ?? "-")}
              </span>

              <span className="text-gray-500">Tanggal</span>
              <span className="font-semibold">
                {fmtDate(
                  setoranAwal
                    ? setoranAwal.tanggal_pembayaran
                    : getTransactionDate(pendingTransaction),
                )}
              </span>

              <span className="text-gray-500">No. Transaksi</span>
              <span className="font-mono font-semibold">
                {setoranAwal
                  ? String(setoranAwal.id_transaksi_simpanan)
                  : getTransactionId(pendingTransaction)}
              </span>
            </div>
          </div>

          <p className="mt-3 text-xs text-blue-700">
            Bukti pembayaran Anda sedang diperiksa. Fitur lainnya akan
            terbuka setelah bendahara menerima pembayaran.
          </p>
        </div>
      )}

      {/* ✅ Status: ditolak — tampilkan form lagi agar bisa kirim ulang */}
      {!isPaid && hasRejectedSubmission && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-800">
            Bukti pembayaran ditolak
          </p>

          <p className="mt-1 text-sm text-red-700">
            Silakan periksa kembali bukti pembayaran dan kirim ulang bukti
            yang benar.
          </p>

          {(setoranAwal?.catatan ??
            (rejectedTransaction as any)?.catatan ??
            (rejectedTransaction as any)?.notes) ? (
            <p className="mt-2 text-sm text-red-700">
              Catatan bendahara:{" "}
              {setoranAwal?.catatan ??
                (rejectedTransaction as any)?.catatan ??
                (rejectedTransaction as any)?.notes}
            </p>
          ) : null}
        </div>
      )}

      {/* 🔒 Status: Form pembayaran didisable jika masih menunggu verifikasi pengurus */}
      {!isPaid && !hasPendingSubmission && !canSubmit && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-200/80 text-amber-900 font-bold shrink-0 text-sm">
              🔒
            </span>
            <div>
              <p className="font-bold text-sm text-amber-950">
                Form Pembayaran Dinonaktifkan (Menunggu Verifikasi Sekretaris)
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                Data pendaftaran dan berkas e-KTP Anda sedang dalam proses verifikasi oleh pengurus.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/90 border border-amber-200 text-xs text-amber-900 space-y-2">
            <div className="font-semibold text-amber-950">Alur Pembukaan Formulir Pembayaran:</div>
            <ol className="list-decimal list-inside space-y-1 text-[#526158]">
              <li>Sekretaris atau Ketua memeriksa dan mencocokkan kelengkapan data pendaftaran & berkas e-KTP.</li>
              <li>Formulis pembayaran Simpanan Pokok akan terbuka jika data pendaftaran sudah diverifikasi oleh admin </li>
              <li>Formulir pembayaran Simpanan Pokok awal <strong>Rp 100.000</strong> (Transfer Bank, QRIS, atau Setor Tunai di Kantor) akan otomatis terbuka dan aktif.</li>
            </ol>
          </div>

          <p className="text-[11px] text-amber-700 font-medium flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            Harap menunggu proses verifikasi berkas oleh Sekretaris / Ketua koperasi.
          </p>
        </div>
      )}

      {/* ✅ Form upload — hanya aktif & terbuka jika belum ada pengajuan pending/diterima DAN sudah diverifikasi sekretaris (canSubmit = true) */}
      {!isPaid && !hasPendingSubmission && canSubmit && (
        <>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
            <p className="font-semibold text-xs sm:text-sm text-emerald-900 flex items-center gap-2">
              <span className="text-emerald-700 font-bold">✓</span>
              Berkas Terverifikasi — Form Pembayaran Simpanan Pokok Telah Terbuka
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              Data pendaftaran Anda telah disetujui. Silakan selesaikan setoran awal Simpanan Pokok Rp 100.000 untuk mengaktifkan akun keanggotaan Anda.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#17211C]">
              Pilih metode pembayaran
            </h4>

            <p className="mt-1 text-xs text-gray-500">
              Pilih transfer online untuk mengirim bukti pembayaran, atau
              tunai untuk membayar langsung di kantor koperasi.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(["TRANSFER", "QRIS", "TUNAI"] as PaymentMethod[]).map(
              (method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(method);
                    setFormError("");
                    setSuccessMessage("");
                  }}
                  className={`rounded-xl border p-3 text-left transition ${paymentMethod === method
                      ? "border-emerald-600 bg-emerald-50"
                      : "border-[#DCE3DE] bg-white hover:bg-gray-50"
                    }`}
                >
                  <span className="block text-sm font-bold text-[#17211C]">
                    {method === "TRANSFER"
                      ? "Transfer Bank"
                      : method === "QRIS"
                        ? "QRIS"
                        : "Tunai di Kantor"}
                  </span>
                  <span className="mt-1 block text-xs text-gray-500">
                    {method === "TRANSFER"
                      ? "Unggah bukti transfer"
                      : method === "QRIS"
                        ? "Unggah bukti pembayaran QRIS"
                        : "Bayar langsung kepada kasir"}
                  </span>
                </button>
              ),
            )}
          </div>

          {paymentMethod === "TUNAI" ? (
            <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <div>
                <p className="text-sm font-bold text-blue-900">
                  Tunjukkan nomor registrasi kepada kasir
                </p>

                <p className="mt-1 text-sm text-blue-800">
                  Datang ke kantor koperasi dan sampaikan bahwa Anda akan
                  membayar Simpanan Pokok. Petugas kasir akan mencari data
                  pendaftaran berdasarkan nomor berikut.
                </p>
              </div>

              <div className="rounded-xl border border-blue-200 bg-white p-4 text-center">
                <p className="text-xs font-medium text-gray-500">
                  NOMOR REGISTRASI
                </p>

                <p className="mt-2 break-all font-mono text-2xl font-bold tracking-wide text-blue-900">
                  {registrationNumber || "-"}
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  Nama: {memberName}
                </p>
              </div>

              <div className="text-sm text-blue-800">
                Nominal yang harus dibayarkan:{" "}
                <strong>{rp(amount)}</strong>.
              </div>

              <p className="text-xs text-blue-700">
                Tidak perlu mengunggah bukti pembayaran tunai melalui halaman
                ini. Petugas akan mencatat dan memverifikasi pembayaran dari
                sistem kasir.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-xl border border-[#DCE3DE] p-4">
                <p className="text-sm font-bold text-[#17211C]">
                  Pembayaran melalui{" "}
                  {paymentMethod === "QRIS" ? "QRIS" : "Transfer Bank"}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  Silakan lakukan pembayaran ke rekening resmi koperasi
                  sesuai informasi pembayaran yang diberikan pengurus.
                  Setelah membayar, unggah bukti transaksi di bawah ini.
                </p>

                <div className="mt-3 flex items-center justify-between rounded-lg bg-gray-50 p-3">
                  <span className="text-sm text-gray-600">
                    Total pembayaran
                  </span>
                  <strong className="text-base text-[#17211C]">
                    {rp(amount)}
                  </strong>
                </div>
              </div>

              <div>
                <label
                  htmlFor="bukti-pembayaran-pokok"
                  className="mb-2 block text-sm font-semibold text-[#17211C]"
                >
                  Bukti pembayaran
                </label>

                <input
                  id="bukti-pembayaran-pokok"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="block w-full rounded-xl border border-[#DCE3DE] bg-white p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-800"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Format JPG, PNG, atau WEBP. Ukuran maksimal 5 MB.
                </p>

                {proofFile && (
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    File dipilih: {proofFile.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="catatan-pembayaran-pokok"
                  className="mb-2 block text-sm font-semibold text-[#17211C]"
                >
                  Catatan (opsional)
                </label>

                <textarea
                  id="catatan-pembayaran-pokok"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="Contoh: Transfer dari rekening atas nama..."
                  className="w-full rounded-xl border border-[#DCE3DE] p-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              {successMessage && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  {successMessage}
                </div>
              )}

              {!savingsAccountId && !loadingAccounts && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  Rekening Simpanan Pokok belum ditemukan. Pengurus perlu
                  memastikan rekening Simpanan Pokok sudah dibuat untuk
                  anggota ini.
                </div>
              )}

              <button
                type="submit"
                disabled={
                  submitting ||
                  !canSubmit ||
                  !proofFile ||
                  !savingsAccountId ||
                  Boolean(pendingTransaction)
                }
                className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "Mengirim bukti pembayaran..."
                  : "Kirim Bukti Pembayaran"}
              </button>

              <p className="text-xs text-gray-500">
                Setelah dikirim, status pembayaran menjadi menunggu verifikasi
                bendahara. Simpanan Pokok belum dianggap lunas sebelum
                bendahara menerima pembayaran.
              </p>
            </form>
          )}
        </>
      )}

      {loadingAll && (
        <p className="text-xs text-gray-500">Memuat riwayat transaksi...</p>
      )}

      {(error || jenisSimpananError) && (
        <p className="text-xs text-red-600">{error || jenisSimpananError}</p>
      )}

      {sortedTransactions.length > 0 && (
        <div className="border-t border-[#DCE3DE] pt-4">
          <h4 className="mb-3 text-sm font-bold text-[#17211C]">
            Riwayat Pembayaran Simpanan Pokok
          </h4>

          <div className="space-y-3">
            {sortedTransactions.slice(0, 5).map((transaction: any) => {
              const status = getTransactionStatus(transaction);
              const isAccepted = [
                "diterima",
                "accepted",
                "confirmed",
                "berhasil",
              ].includes(status);
              const isRejected = ["ditolak", "rejected"].includes(status);

              return (
                <div
                  key={getTransactionId(transaction)}
                  className="flex flex-col gap-2 rounded-xl border border-[#DCE3DE] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-bold text-[#17211C]">
                      {rp(getTransactionAmount(transaction))}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {getTransactionDate(transaction)
                        ? fmtDate(getTransactionDate(transaction))
                        : "-"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Metode:{" "}
                      {transaction.metode_pembayaran ??
                        transaction.paymentMethod ??
                        "-"}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${isAccepted
                        ? "bg-emerald-100 text-emerald-800"
                        : isRejected
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                  >
                    {getStatusLabel(status)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}