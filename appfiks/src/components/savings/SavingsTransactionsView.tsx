import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAnggota } from "@/store/slices/anggotaSlice";
import {
  createSimpananTransaksi,
  fetchSimpanan,
  fetchJenisSimpanan,
  verifySavingsDeposit,
} from "@/store/slices/simpananSlice";
import { fetchAkunKasBank } from "@/store/slices/akuntansiSlice";
import { fetchCashTransaksi, fetchKeuanganOverview } from "@/store/slices/keuanganSlice";
import { hasPermission } from "@/services/rbac";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { useLoading } from "@/context/LoadingContext";
import { SavingsManagementSkeleton } from "@/components/ui/Skeleton";
import {
  BaseTable,
  type BaseTableColumn,
  type BaseTableFilter,
} from "@/components/ui/BaseTable";
import {
  IconPlus,
  IconCheck,
  IconClock,
  IconEye,
  IconShield,
  IconTrendingUp,
  IconSavings,
  IconSimpanan,
} from "@/components/ui/Icons";
import PageHeader from "@/components/common/PageHeader";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";
import type { SimpananTransaksi } from "@/types";

/**
 * Baris mutasi simpanan ter-normalisasi dari relasi Laravel / Redux.
 */
interface NormalizedSavingsRow {
  id: string | number;
  raw: SimpananTransaksi;
  referenceNumber: string;
  savingsAccountNumber: string;
  memberId: string | number;
  memberName: string;
  memberNumber: string;
  typeId: string;
  typeCode: "POKOK" | "WAJIB" | "SUKARELA" | string;
  typeName: string;
  transactionKind: "setor" | "tarik";
  amount: number;
  transactionDate: string;
  period: string;
  paymentMethod: string;
  status: string;
  isPending: boolean;
  isRejected: boolean;
  isVerified: boolean;
  recordedBy: string;
  notes: string;
  proofImageUrl?: string;
}

/**
 * Format periode tahun-bulan menjadi nama bulan dan tahun.
 */
function formatPeriod(value?: string | null): string {
  if (!value) return "-";
  const [year, month] = value.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return value;
  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
}

/**
 * Format label metode pembayaran.
 */
function formatPaymentMethod(value?: string | null): string {
  if (!value) return "KAS TUNAI";
  const upper = value.toUpperCase();
  if (upper === "QRIS") return "QRIS Dinamis";
  if (upper === "TUNAI" || upper === "KAS_TUNAI") return "Kas Tunai";
  if (upper.includes("TRANSFER") || upper === "BANK") return "Transfer Bank";
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function SavingsTransactionsView({
  openDetailId,
  returnTo,
}: {
  openDetailId?: string;
  returnTo?: string;
}) {
  const dispatch = useAppDispatch();
  const simpananList = useAppSelector((state) => state.simpanan.allItems);
  const simpananLoading = useAppSelector((state) => state.simpanan.loadingAll);
  const anggotaList = useAppSelector((state) => state.anggota.allItems);
  const currentUser = useAppSelector((state) => state.autentikasi.currentUser);
  const jenisSimpananList = useAppSelector((state) => state.simpanan.jenisSimpananItems);
  const referensiSavingsTypes = useAppSelector((state) => state.referensi.savingsTypes);
  const akunKasBankList = useAppSelector((state) => state.akuntansi.akunKasBank);

  const navigate = useNavigate();
  const roleStr = String(currentUser.role || "").toLowerCase();
  const canWrite =
    hasPermission(currentUser.role, "savings.create") ||
    roleStr === "admin" ||
    roleStr === "ketua" ||
    roleStr === "bendahara";
  const canVerify =
    hasPermission(currentUser.role, "savings.update") ||
    roleStr === "admin" ||
    roleStr === "ketua" ||
    roleStr === "bendahara";

  const [notice, notify] = useNotice();
  const { withActionLoading } = useLoading();

  // Load data fresh saat pertama dibuka
  useEffect(() => {
    void dispatch(fetchSimpanan());
    void dispatch(fetchJenisSimpanan());
    void dispatch(fetchAkunKasBank());
    if (anggotaList.length === 0) {
      void dispatch(fetchAnggota());
    }
  }, [dispatch, anggotaList.length]);

  // Daftar Jenis Simpanan dinamis dari DB (jenis_simpanan)
  const availableSavingsTypes = useMemo(() => {
    const rawList =
      Array.isArray(jenisSimpananList) && jenisSimpananList.length > 0
        ? jenisSimpananList
        : Array.isArray(referensiSavingsTypes)
          ? referensiSavingsTypes
          : [];

    const mapped = rawList
      .filter((item: any) => item && item.status_aktif !== false)
      .map((item: any) => ({
        id: String(item.id_jenis_simpanan ?? item.id ?? item.kode ?? ""),
        code: String(item.kode ?? item.code ?? "").toUpperCase(),
        name: String(item.nama ?? item.name ?? item.kode ?? "Simpanan"),
        standardAmount: Number(item.nominal_standar ?? item.standardAmount ?? 0) || 0,
        isMandatory: Boolean(item.wajib_dibayar ?? item.isMandatory),
      }))
      .filter((item) => item.code !== "");

    if (mapped.length > 0) return mapped;

    return [
      { id: "1", code: "POKOK", name: "Simpanan Pokok", standardAmount: 1000000, isMandatory: true },
      { id: "2", code: "WAJIB", name: "Simpanan Wajib", standardAmount: 50000, isMandatory: true },
      { id: "3", code: "SUKARELA", name: "Simpanan Sukarela", standardAmount: 0, isMandatory: false },
    ];
  }, [jenisSimpananList, referensiSavingsTypes]);

  const activeCashAccounts = useMemo(
    () => (Array.isArray(akunKasBankList) ? akunKasBankList.filter((a: any) => a?.aktif !== false) : []),
    [akunKasBankList]
  );

  // Tab Navigasi Utama: Mutasi Terverifikasi vs Antrean Verifikasi Setoran (QRIS/Tunai)
  const [mainTab, setMainTab] = useState<"VERIFIED" | "PENDING">("VERIFIED");

  // State Modal Catat Manual Pengurus (Bendahara / Ketua / Admin)
  const [openDepositModal, setOpenDepositModal] = useState(false);
  const [transactionKind, setTransactionKind] = useState<"setor" | "tarik">("setor");
  const [depositKind, setDepositKind] = useState<string>("WAJIB");
  const [selectedAnggotaId, setSelectedAnggotaId] = useState("");
  const [depositMonths, setDepositMonths] = useState(1);
  const [customAmount, setCustomAmount] = useState<number>(50_000);
  const [depositMethod, setDepositMethod] = useState<"TUNAI" | "TRANSFER" | "QRIS">("TUNAI");
  const [selectedCashAccountId, setSelectedCashAccountId] = useState<string>("");
  const [depositError, setDepositError] = useState("");

  // State Preview Bukti Transfer & Reject Modal
  const [previewProofModal, setPreviewProofModal] = useState<string | null>(null);
  const [rejectModalItem, setRejectModalItem] = useState<NormalizedSavingsRow | null>(null);
  const [rejectionReason, setRejectionReason] = useState(
    "Bukti transfer tidak valid atau dana belum masuk rekening kas."
  );

  const [detailRow, setDetailRow] = useState<NormalizedSavingsRow | null>(null);

  // Normalisasi seluruh data transaksi simpanan dari relasi API Laravel & Redux
  const allNormalizedRows: NormalizedSavingsRow[] = useMemo(() => {
    return simpananList.map((s): NormalizedSavingsRow => {
      const id = s.id_transaksi_simpanan || s.id || `TX-${Math.random()}`;
      const simpananRel = s.simpanan;
      const jenisRel = simpananRel?.jenis_simpanan || simpananRel?.jenisSimpanan;
      const anggotaRel = s.anggota;

      // Cari anggota fallback jika belum ter-relasi di objek
      const memberIdVal = anggotaRel?.id_anggota || s.id_anggota || s.memberId;
      const memberObj = anggotaList.find(
        (m) =>
          String(m.id) === String(memberIdVal) ||
          String(m.id_anggota) === String(memberIdVal) ||
          (m.fullName && s.memberName && m.fullName.toLowerCase() === s.memberName.toLowerCase())
      );

      const memberName =
        anggotaRel?.nama_lengkap ||
        s.memberName ||
        s.nama_anggota ||
        memberObj?.fullName ||
        memberObj?.nama_lengkap ||
        (memberIdVal ? `Anggota #${memberIdVal}` : "-");

      const memberNumber =
        anggotaRel?.nomor_anggota ||
        s.memberNumber ||
        memberObj?.memberNumber ||
        memberObj?.nomor_anggota ||
        "";

      // No. Referensi / Bukti Kuitansi
      const referenceNumber =
        s.referenceNumber ||
        s.nomor_referensi ||
        (s.id_transaksi_simpanan ? `TRX-${String(s.id_transaksi_simpanan).padStart(5, "0")}` : undefined) ||
        (s.id && !String(s.id).includes("-") ? `TRX-${String(s.id).padStart(5, "0")}` : undefined) ||
        (typeof s.id === "string" ? s.id : undefined) ||
        simpananRel?.nomor_rekening_simpanan ||
        "-";

      const savingsAccountNumber = simpananRel?.nomor_rekening_simpanan || "-";

      // Kode & Nama Jenis Simpanan
      const rawTypeCode = (
        jenisRel?.kode ||
        s.type ||
        s.jenis_simpanan ||
        ""
      ).toUpperCase();

      let typeCode: "POKOK" | "WAJIB" | "SUKARELA" | string = rawTypeCode;
      if (!typeCode) {
        if (s.id_jenis_simpanan || simpananRel?.id_jenis_simpanan) {
          const matchedJenis = jenisSimpananList.find(
            (j) =>
              String(j.id_jenis_simpanan) ===
              String(s.id_jenis_simpanan || simpananRel?.id_jenis_simpanan)
          );
          if (matchedJenis) typeCode = (matchedJenis.kode || "WAJIB").toUpperCase();
        } else {
          typeCode = "WAJIB";
        }
      }

      const typeName =
        jenisRel?.nama ||
        (jenisSimpananList.find((j) => (j.kode || "").toUpperCase() === typeCode)?.nama) ||
        (typeCode === "POKOK"
          ? "Simpanan Pokok"
          : typeCode === "WAJIB"
          ? "Simpanan Wajib"
          : typeCode === "SUKARELA"
          ? "Simpanan Sukarela"
          : typeCode);

      const typeId = String(
        jenisRel?.id_jenis_simpanan ||
          simpananRel?.id_jenis_simpanan ||
          s.id_jenis_simpanan ||
          typeCode
      );

      // Status
      const st = String(s.status || "").toLowerCase();
      const isPending = st === "menunggu" || st === "pending" || st === "pending_verifikasi";
      const isRejected = st === "ditolak" || st === "rejected";
      const isVerified =
        st === "diterima" || st === "terverifikasi" || st === "confirmed" || (!isPending && !isRejected);

      // Parsing bukti struk & catatan (jika catatan berupa format JSON upload bukti)
      let proofImageUrl = s.proofImageUrl || s.bukti_pembayaran;
      let notes = s.notes || s.catatan || "";
      if (s.catatan && s.catatan.startsWith("{")) {
        try {
          const parsed = JSON.parse(s.catatan);
          if (parsed.proofImage) proofImageUrl = parsed.proofImage;
          if (parsed.notes) notes = parsed.notes;
        } catch {}
      }

      const amount = Number(s.amount ?? s.nominal ?? 0);
      const transactionKind: "setor" | "tarik" =
        String(s.jenis_transaksi || (s as any).transactionType || "setor").toLowerCase() === "tarik"
          ? "tarik"
          : "setor";
      const transactionDate = s.transactionDate || s.tanggal_pembayaran || (s as any).created_at || "";
      const period = s.periode || "";
      const paymentMethod = s.paymentMethod || s.metode_pembayaran || "TUNAI";
      const recordedBy =
        s.recordedBy || (s.dicatat_oleh ? `Petugas #${s.dicatat_oleh}` : "Sistem");

      return {
        id,
        raw: s,
        referenceNumber,
        savingsAccountNumber,
        memberId: memberIdVal || "-",
        memberName,
        memberNumber,
        typeId,
        typeCode,
        typeName,
        transactionKind,
        amount,
        transactionDate,
        period,
        paymentMethod,
        status: s.status || (isPending ? "menunggu" : isRejected ? "ditolak" : "diterima"),
        isPending,
        isRejected,
        isVerified,
        recordedBy,
        notes,
        proofImageUrl: proofImageUrl || undefined,
      };
    });
  }, [simpananList, anggotaList, jenisSimpananList]);

  // Buka detail jika openDetailId diprovide dari route
  useEffect(() => {
    if (openDetailId && allNormalizedRows.length > 0) {
      const found = allNormalizedRows.find((r) => String(r.id) === String(openDetailId));
      if (found) setDetailRow(found);
    }
  }, [openDetailId, allNormalizedRows]);

  // Klasifikasi data berdasarkan Tab
  const pendingRows = useMemo(
    () => allNormalizedRows.filter((r) => r.isPending),
    [allNormalizedRows]
  );
  const verifiedRows = useMemo(
    () => allNormalizedRows.filter((r) => !r.isPending),
    [allNormalizedRows]
  );

  // Data baris aktif sesuai tab
  const activeDataRows = mainTab === "PENDING" ? pendingRows : verifiedRows;

  // Perhitungan Akumulasi KPI (Setor - Tarik)
  const netByRow = (r: NormalizedSavingsRow) =>
    r.transactionKind === "tarik" ? -r.amount : r.amount;

  const totalPokok = verifiedRows
    .filter((r) => r.typeCode === "POKOK" && !r.isRejected)
    .reduce((sum, r) => sum + netByRow(r), 0);

  const totalWajib = verifiedRows
    .filter((r) => r.typeCode === "WAJIB" && !r.isRejected)
    .reduce((sum, r) => sum + netByRow(r), 0);

  const totalAllConfirmed = verifiedRows
    .filter((r) => !r.isRejected)
    .reduce((sum, r) => sum + netByRow(r), 0);

  // Filter jenis simpanan dinamis dari data jenisSimpanan untuk BaseTable
  const tableFilters: BaseTableFilter[] = useMemo(() => {
    const base: BaseTableFilter[] = [
      {
        value: "ALL",
        label: "Semua",
        count: activeDataRows.length,
        all: true,
      },
    ];
    const codesInTypes = new Set<string>();
    availableSavingsTypes.forEach((j) => {
      const code = (j.code || "").toUpperCase();
      if (!code || codesInTypes.has(code)) return;
      codesInTypes.add(code);
      base.push({
        value: code,
        label: j.name?.replace(/^Simpanan\s+/i, "") || code,
        count: activeDataRows.filter((r) => r.typeCode === code).length,
      });
    });
    return base;
  }, [activeDataRows, availableSavingsTypes]);

  // Dynamic values jenis simpanan terpilih
  const selectedJenisObj = useMemo(
    () =>
      availableSavingsTypes.find(
        (j) =>
          (j.code || "").toUpperCase() === depositKind.toUpperCase() ||
          String(j.id) === depositKind
      ),
    [availableSavingsTypes, depositKind]
  );

  const jenisWajib = availableSavingsTypes.find((j) => (j.code || "").toUpperCase() === "WAJIB");
  const monthlySavingsAmount =
    Number(jenisWajib?.standardAmount) || COOPERATIVE_RULES.MONTHLY_SAVINGS || 50_000;

  const jenisPokok = availableSavingsTypes.find((j) => (j.code || "").toUpperCase() === "POKOK");
  const targetSpAmount = Number(jenisPokok?.standardAmount) || 1_000_000;

  // Anggota yang memenuhi syarat sesuai jenis simpanan & arah transaksi
  const eligibleAnggota = useMemo(() => {
    if (depositKind.toUpperCase() === "POKOK" && transactionKind === "setor") {
      // Bisa calon anggota menunggu_sp (setoran awal offline) ATAU anggota aktif yang cicil SP < targetSpAmount
      return anggotaList.filter((m) => {
        const rawSt = String(m.status_keanggotaan || m.status || "").toLowerCase();
        const isWaitingSp = rawSt === "menunggu_sp" || m.status === "PAYMENT_PENDING";
        const isActive = rawSt === "aktif" || m.status === "ACTIVE";
        if (!isWaitingSp && !isActive) return false;
        const paidSp = Number(m.total_simpanan_pokok ?? m.basicSavingsPaid ?? 0);
        return paidSp < targetSpAmount;
      });
    }
    return anggotaList.filter((m) => {
      const rawSt = String(m.status_keanggotaan || m.status || "").toLowerCase();
      return rawSt === "aktif" || m.status === "ACTIVE";
    });
  }, [anggotaList, depositKind, transactionKind, targetSpAmount]);

  // Detail anggota terpilih untuk hitung batas anti-overpay SP
  const selectedMemberObj = useMemo(() =>
    anggotaList.find((m) => String(m.id_anggota || m.id) === String(selectedAnggotaId)),
    [anggotaList, selectedAnggotaId]
  );

  const spRemainingForSelected = useMemo(() => {
    if (!selectedMemberObj) return targetSpAmount;
    const verifiedSp = Number(
      selectedMemberObj.total_simpanan_pokok ?? selectedMemberObj.basicSavingsPaid ?? 0
    );
    const pendingSp = pendingRows
      .filter(
        (r) =>
          String(r.memberId) === String(selectedMemberObj.id_anggota || selectedMemberObj.id) &&
          r.typeCode === "POKOK"
      )
      .reduce((sum, r) => sum + r.amount, 0);
    return Math.max(0, targetSpAmount - (verifiedSp + pendingSp));
  }, [selectedMemberObj, pendingRows, targetSpAmount]);

  // Handler Submit Pencatatan Manual Pengurus (Otomatis Diterima)
  const handleSaveManualDeposit = async () => {
    if (!selectedAnggotaId) return setDepositError("Silakan pilih anggota.");

    const isWajibSetor = depositKind.toUpperCase() === "WAJIB" && transactionKind === "setor";
    const nominal = isWajibSetor
      ? depositMonths * monthlySavingsAmount
      : Number(customAmount || 0);

    if (isWajibSetor && !(depositMonths >= 1 && depositMonths <= 24)) {
      return setDepositError("Jumlah bulan setoran wajib antara 1-24 bulan.");
    }
    if (!isWajibSetor && nominal <= 0) {
      return setDepositError("Nominal transaksi harus lebih dari Rp0.");
    }
    if (depositKind.toUpperCase() === "POKOK" && transactionKind === "setor") {
      if (nominal > spRemainingForSelected) {
        return setDepositError(
          `Melebihi sisa kewajiban Simpanan Pokok (${rp(spRemainingForSelected)}).`
        );
      }
      const rawSt = String(
        selectedMemberObj?.status_keanggotaan || selectedMemberObj?.status || ""
      ).toLowerCase();
      const isWaitingSp =
        rawSt === "menunggu_sp" || selectedMemberObj?.status === "PAYMENT_PENDING";
      if (isWaitingSp && nominal < 100_000) {
        return setDepositError(
          "Setoran awal Simpanan Pokok untuk aktivasi anggota minimal Rp100.000."
        );
      }
    }

    try {
      const today = new Date().toISOString().slice(0, 10);
      await withActionLoading(
        async () => {
          await dispatch(
            createSimpananTransaksi({
              memberId: selectedAnggotaId,
              type: depositKind,
              id_jenis_simpanan: selectedJenisObj?.id
                ? Number(selectedJenisObj.id)
                : undefined,
              jenis_transaksi: transactionKind,
              amount: nominal,
              transactionDate: today,
              method: depositMethod,
              id_akun_kas_bank: selectedCashAccountId ? Number(selectedCashAccountId) : undefined,
              cashAccountId: selectedCashAccountId ? Number(selectedCashAccountId) : undefined,
              status: "diterima",
              notes: `${
                transactionKind === "tarik" ? "Penarikan" : "Setoran"
              } manual pengurus (${selectedJenisObj?.name || depositKind}) via ${depositMethod}`,
            })
          ).unwrap();

          void dispatch(fetchSimpanan());
          void dispatch(fetchAnggota());
          void dispatch(fetchAkunKasBank());
          void dispatch(fetchCashTransaksi());
          void dispatch(fetchKeuanganOverview());
          return true;
        },
        {
          title: `Mencatat ${transactionKind === "tarik" ? "Penarikan" : "Setoran"} Simpanan`,
          description: "Membukukan transaksi simpanan anggota ke kas koperasi...",
          icon: "cash",
          successMessage: depositKind.toUpperCase() === "POKOK" && transactionKind === "setor"
            ? "Simpanan Pokok berhasil dibukukan & status anggota diperbarui."
            : `${transactionKind === "tarik" ? "Penarikan" : "Setoran"} ${selectedJenisObj?.name || depositKind} berhasil dicatat.`,
        }
      );

      notify(
        depositKind.toUpperCase() === "POKOK" && transactionKind === "setor"
          ? "Simpanan Pokok berhasil dibukukan (Otomatis Diterima) & status anggota diperbarui."
          : `${
              transactionKind === "tarik" ? "Penarikan" : "Setoran"
            } ${selectedJenisObj?.name || depositKind} berhasil dicatat dan langsung diterima.`
      );
      setOpenDepositModal(false);
      setSelectedAnggotaId("");
      setDepositError("");
    } catch (caught: unknown) {
      setDepositError(
        caught instanceof Error ? caught.message : "Transaksi simpanan gagal diproses."
      );
    }
  };

  // Handler Verifikasi Setoran oleh Bendahara / Ketua
  const handleApproveDeposit = async (row: NormalizedSavingsRow) => {
    const nominalStr = rp(row.amount);
    if (
      !confirm(
        `Konfirmasi penerimaan ${
          row.transactionKind === "tarik" ? "penarikan" : "setoran"
        } ${row.typeName} senilai ${nominalStr} dari ${row.memberName}? Dana akan dibukukan ke Kas/Bank Koperasi.`
      )
    ) {
      return;
    }

    try {
      await withActionLoading(
        async () => {
          await dispatch(
            verifySavingsDeposit({
              savingsId: String(row.raw.id || row.raw.id_transaksi_simpanan || row.id),
              isApproved: true,
            })
          ).unwrap();

          void dispatch(fetchSimpanan());
          void dispatch(fetchAnggota());
          void dispatch(fetchAkunKasBank());
          void dispatch(fetchCashTransaksi());
          void dispatch(fetchKeuanganOverview());
          return true;
        },
        {
          title: "Menyetujui Setoran Simpanan",
          description: "Membukukan dana masuk ke rekening kas dan mencatat verifikasi transaksi...",
          icon: "verify",
          successMessage: `Transaksi ${row.referenceNumber} berhasil disetujui & dibukukan.`,
        }
      );

      notify(
        `Transaksi ${row.referenceNumber} dari ${row.memberName} berhasil disetujui & dibukukan.`
      );
    } catch (err: any) {
      notify(err.message || "Gagal memverifikasi transaksi.", "error");
    }
  };

  const handleRefresh = async () => {
    await Promise.all([
      dispatch(fetchSimpanan()),
      dispatch(fetchJenisSimpanan()),
      dispatch(fetchAnggota()),
    ]);
  };

  // Handler Tolak Setoran
  const handleExecuteReject = async () => {
    if (!rejectModalItem) return;
    try {
      await withActionLoading(
        async () => {
          await dispatch(
            verifySavingsDeposit({
              savingsId: String(
                rejectModalItem.raw.id || rejectModalItem.raw.id_transaksi_simpanan || rejectModalItem.id
              ),
              isApproved: false,
              rejectionReason,
            })
          ).unwrap();

          void dispatch(fetchSimpanan());
          setRejectModalItem(null);
          return true;
        },
        {
          title: "Menolak Bukti Pembayaran Simpanan",
          description: "Mencatat penolakan setoran dan mengirimkan notifikasi ke anggota...",
          icon: "trash",
          successMessage: `Setoran ${rejectModalItem.referenceNumber} telah ditolak.`,
        }
      );

      notify(`Setoran ${rejectModalItem.referenceNumber} telah ditolak.`);
    } catch (err: any) {
      notify(err.message || "Gagal menolak setoran.", "error");
    }
  };

  // Definisi Kolom BaseTable
  const columns: BaseTableColumn<NormalizedSavingsRow>[] = [
    {
      key: "ref",
      header: "No. Bukti / Referensi",
      render: (row) => (
        <div>
          <span className="font-mono text-xs text-[#09A46E] font-bold whitespace-nowrap block">
            {row.referenceNumber}
          </span>
          {row.raw.id_transaksi_simpanan && (
            <span className="text-[10px] text-[#7A857F] font-mono">
              ID #{row.raw.id_transaksi_simpanan}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "member",
      header: "Nama Anggota",
      render: (row) => (
        <div>
          <div className="font-semibold text-[#17211C] whitespace-nowrap">
            {row.memberName}
          </div>
          <div className="text-[11px] text-[#7A857F]">
            {row.memberNumber ? `No. ${row.memberNumber}` : `ID Anggota: ${row.memberId}`}
          </div>
        </div>
      ),
    },
    {
      key: "rekening",
      header: "Rekening Simpanan",
      render: (row) => (
        <span className="font-mono text-xs text-[#526158] whitespace-nowrap">
          {row.savingsAccountNumber}
        </span>
      ),
    },
    {
      key: "type",
      header: "Jenis Simpanan",
      render: (row) => (
        <div className="whitespace-nowrap">
          <Badge
            variant={
              row.typeCode === "POKOK" ? "info" : row.typeCode === "WAJIB" ? "success" : "neutral"
            }
            size="sm"
          >
            {row.typeName}
          </Badge>
          <div className="text-[10px] text-[#7A857F] mt-0.5 font-medium">
            {row.typeCode}
          </div>
        </div>
      ),
    },
    {
      key: "period",
      header: "Periode",
      render: (row) => (
        <span className="text-xs text-[#526158] whitespace-nowrap">
          {formatPeriod(row.period)}
        </span>
      ),
    },
    {
      key: "date",
      header: "Tanggal Pembayaran",
      render: (row) => (
        <span className="text-xs text-[#526158] whitespace-nowrap">
          {fmtDate(row.transactionDate)}
        </span>
      ),
    },
    {
      key: "method",
      header: "Metode",
      render: (row) => (
        <span className="text-xs text-[#526158] font-medium whitespace-nowrap">
          {formatPaymentMethod(row.paymentMethod)}
        </span>
      ),
    },
    {
      key: "proof",
      header: "Bukti Struk",
      align: "center",
      render: (row) => {
        if (row.proofImageUrl) {
          return (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewProofModal(row.proofImageUrl!);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100 cursor-pointer shadow-2xs shrink-0"
            >
              <IconEye size={13} />
              Lihat Struk
            </button>
          );
        }
        return <span className="text-xs text-[#A0AAA4]">-</span>;
      },
    },
    {
      key: "status",
      header: "Status Verifikasi",
      render: (row) => {
        if (row.isPending) {
          return (
            <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 animate-pulse whitespace-nowrap">
              Belum Diverifikasi
            </span>
          );
        }
        if (row.isRejected) {
          return (
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800 whitespace-nowrap">
              Ditolak
            </span>
          );
        }
        return (
          <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 whitespace-nowrap">
            Terverifikasi
          </span>
        );
      },
    },
    {
      key: "amount",
      header: "Nominal",
      align: "right",
      render: (row) => (
        <span
          className={`font-bold tabular-nums whitespace-nowrap ${
            row.transactionKind === "tarik" ? "text-rose-700" : "text-[#09A46E]"
          }`}
        >
          {row.transactionKind === "tarik" ? "-" : "+"}
          {rp(row.amount)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "center",
      render: (row) => {
        if (row.isPending && canVerify) {
          return (
            <div
              className="flex items-center justify-center gap-1.5 whitespace-nowrap"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => void handleApproveDeposit(row)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
              >
                <IconCheck size={13} />
                Terima
              </button>
              <button
                type="button"
                onClick={() => setRejectModalItem(row)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-red-300 bg-white hover:bg-red-50 text-red-700 text-[11px] font-medium transition-colors cursor-pointer"
              >
                Tolak
              </button>
            </div>
          );
        }

        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDetailRow(row);
            }}
            className="text-xs font-semibold text-[#09A46E] hover:underline cursor-pointer"
          >
            Rincian
          </button>
        );
      },
    },
  ];

  if (simpananLoading && (!simpananList || simpananList.length === 0)) {
    return <SavingsManagementSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header Utama Sesuai Format Modul Admin */}
      <PageHeader
        title="Pengelolaan Transaksi Simpanan"
        description="Buku besar mutasi setoran simpanan pokok, wajib, sukarela, dan verifikasi struk transfer/QRIS anggota."
        actions={
          canWrite && (
            <Button
              size="sm"
              onClick={() => {
                setDepositError("");
                setOpenDepositModal(true);
              }}
              className="flex items-center gap-1.5"
            >
              <IconPlus size={16} />
              Catat Setoran Manual
            </Button>
          )
        }
      />

      {notice}

      {/* KPI StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Simpanan Sah"
          value={rp(totalAllConfirmed)}
          subValue="Akumulasi seluruh transaksi diterima"
          variant="highlight"
          icon={<IconSavings size={22} />}
        />
        <StatCard
          label="Simpanan Pokok Terkumpul"
          value={rp(totalPokok)}
          subValue="Modal dasar kepemilikan anggota"
          icon={<IconShield size={22} />}
        />
        <StatCard
          label="Simpanan Wajib Terkumpul"
          value={rp(totalWajib)}
          subValue={`Akumulasi setoran rutin (@${rp(monthlySavingsAmount)})`}
          icon={<IconTrendingUp size={22} />}
        />
        <StatCard
          label="Antrean Verifikasi"
          value={pendingRows.length}
          subValue={
            pendingRows.length > 0
              ? `${pendingRows.length} setoran menunggu persetujuan`
              : "Semua setoran terverifikasi"
          }
          icon={<IconClock size={22} />}
        />
      </div>

      {/* Main Navigation Tabs: Mutasi Sah vs Antrean Verifikasi */}
      <div className="flex border-b border-[#DCE3DE] gap-4 text-sm font-semibold">
        <button
          type="button"
          onClick={() => setMainTab("VERIFIED")}
          className={`pb-3 px-1 border-b-2 cursor-pointer transition-all flex items-center gap-2 ${
            mainTab === "VERIFIED"
              ? "border-[#075D20] text-[#075D20]"
              : "border-transparent text-[#7A857F] hover:text-[#17211C]"
          }`}
        >
          <span>Mutasi Simpanan Sah</span>
          <span className="text-xs py-0.5 px-2 rounded-full bg-stone-100 text-[#526158]">
            {verifiedRows.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab("PENDING")}
          className={`pb-3 px-1 border-b-2 cursor-pointer transition-all flex items-center gap-2 ${
            mainTab === "PENDING"
              ? "border-amber-600 text-amber-800"
              : "border-transparent text-[#7A857F] hover:text-[#17211C]"
          }`}
        >
          <span>Antrean Verifikasi Bukti Setoran</span>
          {pendingRows.length > 0 ? (
            <span className="text-xs py-0.5 px-2 rounded-full bg-amber-500 text-white font-bold animate-pulse">
              {pendingRows.length} Butuh Verifikasi
            </span>
          ) : (
            <span className="text-xs py-0.5 px-2 rounded-full bg-stone-100 text-[#526158]">
              0
            </span>
          )}
        </button>
      </div>

      {/* BaseTable Seragam Sesuai Standar Modul Lainnya */}
      <BaseTable<NormalizedSavingsRow>
        title={
          mainTab === "PENDING"
            ? "Antrean Verifikasi Bukti Setoran Anggota"
            : "Buku Mutasi Simpanan Koperasi"
        }
        description={
          mainTab === "PENDING"
            ? "Periksa kesesuaian struk transfer / QRIS yang dikirim anggota sebelum dibukukan ke Kas."
            : "Catatan transaksi simpanan pokok, simpanan wajib bulanan, dan simpanan sukarela sah."
        }
        data={activeDataRows}
        columns={columns}
        rowKey={(row) => String(row.id)}
        searchableText={(row) =>
          [
            row.referenceNumber,
            row.memberName,
            row.memberNumber,
            row.savingsAccountNumber,
            row.typeName,
            row.typeCode,
            row.paymentMethod,
            formatPaymentMethod(row.paymentMethod),
            row.status,
            row.notes,
            String(row.amount),
          ].join(" ")
        }
        searchPlaceholder="Cari no. bukti, nama anggota, rekening, catatan..."
        filters={tableFilters}
        getFilterValue={(row) => row.typeCode}
        toolbarLayout="inline"
        showFilterCount={false}
        showTotalCount={false}
        onRefresh={handleRefresh}
        loading={simpananLoading}
        loadingLabel="Memuat data mutasi simpanan..."
        emptyTitle={
          mainTab === "PENDING"
            ? "Semua Setoran Telah Diverifikasi"
            : "Belum Ada Mutasi Simpanan"
        }
        emptyDescription={
          mainTab === "PENDING"
            ? "Tidak ada antrean bukti transfer / QRIS simpanan yang menunggu verifikasi saat ini."
            : "Belum ada transaksi simpanan yang tercatat."
        }
        emptyIcon={
          mainTab === "PENDING" ? (
            <IconCheck size={28} className="text-emerald-700" />
          ) : (
            <IconSimpanan size={28} />
          )
        }
        pageSizeOptions={[10, 25, 50]}
        defaultPageSize={10}
        onRowClick={(row) => setDetailRow(row)}
      />

      {/* Modal Catat Transaksi Simpanan Manual oleh Pengurus */}
      <Modal
        isOpen={openDepositModal}
        onClose={() => setOpenDepositModal(false)}
        title="Catat Transaksi Simpanan Manual (Offline)"
        subtitle="Oleh pengurus koperasi. Transaksi otomatis diterima & langsung membukukan mutasi kas/bank."
        maxWidth="sm"
      >
        <div className="space-y-3.5 text-xs">
          <Field label="Arah Transaksi">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTransactionKind("setor");
                  setDepositError("");
                }}
                className={`py-2 px-3 rounded-xl font-bold border text-xs transition-all cursor-pointer ${
                  transactionKind === "setor"
                    ? "bg-[#075D20] text-white border-[#075D20]"
                    : "bg-white text-[#526158] border-[#DCE3DE] hover:bg-stone-50"
                }`}
              >
                + Setoran (Uang Masuk)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTransactionKind("tarik");
                  setDepositError("");
                }}
                className={`py-2 px-3 rounded-xl font-bold border text-xs transition-all cursor-pointer ${
                  transactionKind === "tarik"
                    ? "bg-rose-700 text-white border-rose-700"
                    : "bg-white text-[#526158] border-[#DCE3DE] hover:bg-stone-50"
                }`}
              >
                - Penarikan (Uang Keluar)
              </button>
            </div>
          </Field>

          <Field label="Jenis Simpanan (Dinamis dari Master Jenis Simpanan)">
            <SelectInput
              value={depositKind}
              onChange={(e) => {
                const newKind = e.target.value;
                setDepositKind(newKind);
                setSelectedAnggotaId("");
                const matched = availableSavingsTypes.find(
                  (j) => (j.code || "").toUpperCase() === newKind.toUpperCase()
                );
                if (newKind.toUpperCase() === "POKOK") {
                  setCustomAmount(100_000);
                } else if (Number(matched?.standardAmount) > 0) {
                  setCustomAmount(Number(matched?.standardAmount));
                }
              }}
            >
              {availableSavingsTypes.map((j) => {
                const code = (j.code || "").toUpperCase();
                return (
                  <option key={j.id || code} value={code}>
                    {j.name || code} ({code})
                    {Number(j.standardAmount) > 0 ? ` — Standar ${rp(Number(j.standardAmount))}` : ""}
                  </option>
                );
              })}
            </SelectInput>
          </Field>

          <Field label="Pilih Anggota">
            <SelectInput
              value={selectedAnggotaId}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedAnggotaId(val);
                if (depositKind.toUpperCase() === "POKOK" && transactionKind === "setor") {
                  const m = anggotaList.find((item) => String(item.id_anggota || item.id) === val);
                  const paid = Number(m?.total_simpanan_pokok ?? m?.basicSavingsPaid ?? 0);
                  setCustomAmount(paid === 0 ? 100_000 : Math.min(100_000, Math.max(0, targetSpAmount - paid)));
                }
              }}
            >
              <option value="">Pilih Anggota...</option>
              {eligibleAnggota.map((m) => {
                const mId = String(m.id_anggota || m.id);
                const rawSt = String(m.status_keanggotaan || m.status || "").toLowerCase();
                const isWaitingSp = rawSt === "menunggu_sp" || m.status === "PAYMENT_PENDING";
                return (
                  <option key={mId} value={mId}>
                    {m.fullName || m.nama_lengkap} (
                    {m.memberNumber || m.nomor_anggota || `ID #${mId}`}
                    {isWaitingSp ? " — Menunggu SP Awal" : ""})
                  </option>
                );
              })}
            </SelectInput>
          </Field>

          {depositKind.toUpperCase() === "WAJIB" && transactionKind === "setor" ? (
            <Field
              label="Jumlah Bulan Setoran"
              hint={`Total ${rp(depositMonths * monthlySavingsAmount)} (@${rp(monthlySavingsAmount)}/bln)`}
            >
              <TextInput
                type="number"
                min={1}
                max={24}
                value={depositMonths}
                onChange={(e) => setDepositMonths(Number(e.target.value))}
              />
            </Field>
          ) : (
            <Field
              label={`Nominal ${
                transactionKind === "tarik" ? "Penarikan" : "Setoran"
              } ${selectedJenisObj?.name || depositKind} (Rp)`}
              hint={
                depositKind.toUpperCase() === "POKOK" && transactionKind === "setor" && selectedAnggotaId
                  ? `Sisa plafon Simpanan Pokok: ${rp(spRemainingForSelected)} (Maks total Rp1.000.000)`
                  : undefined
              }
            >
              <TextInput
                type="number"
                min={10000}
                max={
                  depositKind.toUpperCase() === "POKOK" && transactionKind === "setor"
                    ? spRemainingForSelected
                    : undefined
                }
                step={10000}
                value={customAmount}
                onChange={(e) => setCustomAmount(Number(e.target.value))}
              />
            </Field>
          )}

          {depositKind.toUpperCase() === "POKOK" && transactionKind === "setor" && (
            <p className="p-2.5 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] text-[#526158]">
              Setoran awal minimal <strong>Rp100.000</strong> (total maksimal{" "}
              <strong>Rp1.000.000</strong>). Jika anggota berstatus <em>Menunggu SP</em>, status
              keanggotaan otomatis menjadi <strong>Aktif</strong> dan role menjadi{" "}
              <strong>Anggota</strong>.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Metode Pembayaran">
              <SelectInput
                value={depositMethod}
                onChange={(e) => setDepositMethod(e.target.value as "TUNAI" | "TRANSFER" | "QRIS")}
              >
                <option value="TUNAI">Kas Tunai (Offline Kantor)</option>
                <option value="TRANSFER">Transfer Bank</option>
                <option value="QRIS">QRIS Koperasi</option>
              </SelectInput>
            </Field>

            <Field
              label={
                transactionKind === "tarik"
                  ? "Akun Kas/Bank Asal (Keluar)"
                  : "Akun Kas/Bank Tujuan (Masuk)"
              }
            >
              <SelectInput
                value={selectedCashAccountId}
                onChange={(e) => setSelectedCashAccountId(e.target.value)}
              >
                <option value="">Otomatis (Sesuai Metode)</option>
                {activeCashAccounts.map((acc: any) => (
                  <option key={acc.id_akun_kas_bank} value={String(acc.id_akun_kas_bank)}>
                    {acc.nama_akun || acc.nama || acc.kode} ({acc.jenis})
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>

          {eligibleAnggota.length === 0 && (
            <p className="text-amber-700 font-medium">
              {depositKind.toUpperCase() === "POKOK" && transactionKind === "setor"
                ? "Tidak ada anggota yang menunggu SP atau memiliki sisa kewajiban SP."
                : "Belum ada anggota aktif."}
            </p>
          )}

          <FormError message={depositError} />

          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <Button variant="secondary" size="sm" onClick={() => setOpenDepositModal(false)}>
              Batal
            </Button>
            <Button
              size="sm"
              disabled={!selectedAnggotaId}
              onClick={handleSaveManualDeposit}
            >
              Simpan & Terima Langsung
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Preview Bukti Transfer Full Size */}
      <Modal
        isOpen={!!previewProofModal}
        onClose={() => setPreviewProofModal(null)}
        title="Bukti Struk Transfer / QRIS"
        subtitle="Dokumen transaksi sah yang diunggah anggota untuk diverifikasi"
      >
        <div className="space-y-4">
          <div className="max-h-[60vh] overflow-auto rounded-xl border border-[#DCE3DE] bg-stone-100 p-2 flex items-center justify-center">
            {previewProofModal && (
              <img
                src={previewProofModal}
                alt="Bukti Transfer Penuh"
                className="max-w-full max-h-[50vh] object-contain rounded-lg"
              />
            )}
          </div>
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => setPreviewProofModal(null)}>
              Tutup Pratinjau
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Penolakan Setoran */}
      <Modal
        isOpen={!!rejectModalItem}
        onClose={() => setRejectModalItem(null)}
        title="Tolak Setoran Simpanan"
        subtitle={`No. Referensi: ${rejectModalItem?.referenceNumber || "-"}`}
        maxWidth="sm"
      >
        <div className="space-y-3 text-xs">
          <p className="text-[#526158]">
            Masukkan alasan penolakan setoran untuk anggota{" "}
            <strong>{rejectModalItem?.memberName}</strong>:
          </p>
          <Field label="Alasan Penolakan">
            <TextInput
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Contoh: Bukti transfer buram atau mutasi rekening tidak ditemukan."
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <Button variant="secondary" size="sm" onClick={() => setRejectModalItem(null)}>
              Batal
            </Button>
            <Button variant="danger" size="sm" onClick={handleExecuteReject}>
              Konfirmasi Tolak
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Detail Transaksi */}
      <Modal
        isOpen={!!detailRow}
        onClose={() => {
          setDetailRow(null);
          if (returnTo) navigate(returnTo, { replace: true });
        }}
        title={`Rincian Setoran: ${detailRow?.referenceNumber || "-"}`}
        subtitle={detailRow ? fmtDate(detailRow.transactionDate) : undefined}
        maxWidth="sm"
      >
        {detailRow && (
          <div className="space-y-3 text-xs">
            <DetailRow k="No. Bukti / Referensi" v={detailRow.referenceNumber} />
            <DetailRow k="Nama Anggota" v={detailRow.memberName} />
            <DetailRow k="No. Anggota" v={detailRow.memberNumber || "-"} />
            <DetailRow k="Rekening Simpanan" v={detailRow.savingsAccountNumber} />
            <DetailRow k="Jenis Simpanan" v={`${detailRow.typeName} (${detailRow.typeCode})`} />
            <DetailRow k="Periode Pembayaran" v={formatPeriod(detailRow.period)} />
            <DetailRow k="Metode Pembayaran" v={formatPaymentMethod(detailRow.paymentMethod)} />
            <DetailRow k="Status Verifikasi" v={detailRow.status} />
            <DetailRow k="Nominal Transaksi" v={`+${rp(detailRow.amount)}`} isHighlight />
            <DetailRow k="Dicatat Oleh" v={detailRow.recordedBy} />
            {detailRow.notes && <DetailRow k="Catatan Pengirim" v={detailRow.notes} />}

            {detailRow.proofImageUrl && (
              <div className="pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreviewProofModal(detailRow.proofImageUrl || null)}
                  className="w-full flex items-center justify-center gap-1.5"
                >
                  <IconEye size={14} />
                  Lihat Foto Bukti Transfer
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

const DetailRow = ({
  k,
  v,
  isHighlight = false,
}: {
  k: string;
  v: string;
  isHighlight?: boolean;
}) => (
  <div className="flex justify-between items-center border-b border-[#F0F3EF] py-1.5">
    <span className="text-[#7A857F]">{k}</span>
    <span
      className={`font-semibold ${
        isHighlight ? "text-[#09A46E] font-bold font-mono text-sm" : "text-[#17211C]"
      }`}
    >
      {v}
    </span>
  </div>
);
