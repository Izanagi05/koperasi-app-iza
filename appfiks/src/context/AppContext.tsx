import type { FC, ReactNode } from "react";
import { Provider } from "react-redux";
import type {
  CashTransaksi,
  Pinjaman,
  Anggota,
  SimpananTransaksi,
  Pengguna,
} from "../types";
import type { LogAuditTrailRecord } from "../types/cooperative-modules";
import { store } from "../store";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import {
  activateAnggotaAfterBasicSimpanan,
  createAnggota,
  verifyAnggota,
} from "../store/slices/anggotaSlice";
import {
  createSimpananTransaksi,
  fetchSimpanan,
} from "../store/slices/simpananSlice";
import {
  applyForPinjaman,
  approvePinjamanApplication,
  disbursePinjaman as disbursePinjamanThunk,
  extendPinjamanTerm,
  payPinjamanInstallment,
  reviewPinjamanApplication,
} from "../store/slices/pinjamanSlice";
import {
  createCashTransaksi,
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "../store/slices/keuanganSlice";

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY_OVERVIEW = {
  totalAset: 0,
  totalSimpanan: 0,
  totalPiutang: 0,
  saldoKas: 0,
  pendapatanAdmin: 0,
  activeMembersCount: 0,
  activeLoansCount: 0,
};

export interface AppContextType {
  currentUser: Pengguna;
  members: Anggota[];
  savings: SimpananTransaksi[];
  loans: Pinjaman[];
  cashTransactions: CashTransaksi[];
  auditLogs: LogAuditTrailRecord[];
  registerNewMember: (
    anggotaData: Omit<
      Anggota,
      "id" | "memberNumber" | "status" | "registrationDate" | "simpananPokokPaid"
    >,
  ) => Promise<Anggota>;
  verifyMemberPhysical: (anggotaId: string) => Promise<Anggota>;
  paySimpananPokok: (anggotaId: string) => Promise<Anggota>;
  depositSimpananWajib: (anggotaId: string, amount: number) => Promise<SimpananTransaksi>;
  submitLoanApplication: (pinjamanData: {
    principalAmount: number;
    tenorMonths: number;
    purpose: string;
  }) => Promise<Pinjaman>;
  reviewLoan: (pinjamanId: string) => Promise<Pinjaman>;
  approveLoan: (pinjamanId: string) => Promise<Pinjaman>;
  disburseLoan: (pinjamanId: string) => Promise<Pinjaman>;
  payInstallment: (pinjamanId: string, installmentId: string) => Promise<Pinjaman>;
  extendLoan: (pinjamanId: string) => Promise<Pinjaman>;
  addCashTransaction: (
    data: Omit<CashTransaksi, "id" | "referenceNumber" | "recordedBy">,
  ) => Promise<CashTransaksi>;
  getMemberSavingsSummary: (anggotaId: string) => {
    pokok: number;
    wajib: number;
    total: number;
  };
  getCooperativeFinancialOverview: () => typeof EMPTY_OVERVIEW;
  currentPengguna: Pengguna;
  anggota: Anggota[];
  simpanan: SimpananTransaksi[];
  pinjaman: Pinjaman[];
  cashTransaksi: CashTransaksi[];
  getAnggotaSimpananSummary: AppContextType["getMemberSavingsSummary"];
  submitPinjamanApplication: AppContextType["submitLoanApplication"];
}

export const AppProvider: FC<{ children: ReactNode }> = ({ children }) => (
  <Provider store={store}>{children}</Provider>
);

export function useApp(): AppContextType {
  const dispatch = useAppDispatch();
  const currentPengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const anggotaState = useAppSelector((state) => state.anggota);
  const simpanan = useAppSelector((state) => state.simpanan.allItems);
  const pinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const cashTransaksi = useAppSelector((state) => state.keuangan.cashTransactions);
  const logAuditLogs = useAppSelector((state) => state.logAudit.records);
  const overview = useAppSelector((state) => state.keuangan.overview);

  const anggota = anggotaState.allItems.slice();
  if (
    anggotaState.detailMember &&
    !anggota.some((anggota) => anggota.id === anggotaState.detailMember?.id)
  ) {
    anggota.push(anggotaState.detailMember);
  }

  const registerNewAnggota: AppContextType["registerNewMember"] = (anggotaData: any) =>
    dispatch(createAnggota(anggotaData as any)).unwrap() as any;

  const verifyAnggotaPhysical: AppContextType["verifyMemberPhysical"] = (
    anggotaId,
  ) => dispatch(verifyAnggota({ memberId: anggotaId })).unwrap();

  const paySimpananPokok: AppContextType["paySimpananPokok"] = async (
    anggotaId,
  ) => {
    const receiptNumber = `SP-${Date.now().toString().slice(-6)}`;
    const anggota = await dispatch(
      activateAnggotaAfterBasicSimpanan({
        memberId: anggotaId,
        payment: { receiptNumber, date: today() },
      }),
    ).unwrap();
    void dispatch(fetchSimpanan());
    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());
    return anggota;
  };

  const depositSimpananWajib: AppContextType["depositSimpananWajib"] = async (
    anggotaId,
    amount,
  ) => {
    const transaksi = await dispatch(
      createSimpananTransaksi({
        memberId: anggotaId,
        type: "WAJIB",
        amount,
        transactionDate: today(),
        method: "TUNAI",
      }),
    ).unwrap();
    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());
    return transaksi;
  };

  const submitPinjamanApplication: AppContextType["submitLoanApplication"] = (
    pinjamanData,
  ) => {
    if (!currentPengguna.memberId) {
      return Promise.reject(
        new Error("Profil anggota belum terhubung ke akun yang sedang login."),
      );
    }

    return dispatch(
      applyForPinjaman({ ...pinjamanData, memberId: currentPengguna.memberId }),
    ).unwrap();
  };

  const reviewPinjaman: AppContextType["reviewLoan"] = (pinjamanId) =>
    dispatch(reviewPinjamanApplication({ loanId: pinjamanId })).unwrap();

  const approvePinjaman: AppContextType["approveLoan"] = (pinjamanId) =>
    dispatch(approvePinjamanApplication({ loanId: pinjamanId })).unwrap();

  const disbursePinjaman: AppContextType["disburseLoan"] = async (pinjamanId) => {
    const pinjaman: any = await dispatch(
      disbursePinjamanThunk({ loanId: pinjamanId, tanggal_pencairan: today(), metode_pencairan: 'TUNAI' } as any),
    ).unwrap();
    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());
    return pinjaman;
  };

  const payInstallment: AppContextType["payInstallment"] = async (
    pinjamanId,
    installmentId,
  ) => {
    const pinjaman = await dispatch(
      payPinjamanInstallment({
        loanId: pinjamanId,
        installmentId,
        date: today(),
        method: "TUNAI",
      }),
    ).unwrap();
    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());
    return pinjaman;
  };

  const extendPinjaman: AppContextType["extendLoan"] = async (pinjamanId) => {
    const pinjaman = await dispatch(extendPinjamanTerm({ loanId: pinjamanId })).unwrap();
    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());
    return pinjaman;
  };

  const addCashTransaksi: AppContextType["addCashTransaction"] = (
    data,
  ) =>
    dispatch(createCashTransaksi(data))
      .unwrap()
      .then((transaksi) => {
        void dispatch(fetchKeuanganOverview());
        return transaksi;
      });

  const getAnggotaSimpananSummary = (anggotaId: string) => {
    const entries = simpanan.filter((item) => item.memberId === anggotaId);
    const pokok = entries
      .filter((item) => item.type === "POKOK")
      .reduce((sum, item) => sum + item.amount, 0);
    const wajib = entries
      .filter((item) => item.type === "WAJIB")
      .reduce((sum, item) => sum + item.amount, 0);
    return { pokok, wajib, total: pokok + wajib };
  };

  const getCooperativeFinancialOverview = () =>
    overview ?? EMPTY_OVERVIEW;

  return {
    currentUser: currentPengguna,
    members: anggota,
    savings: simpanan,
    loans: pinjaman,
    cashTransactions: cashTransaksi,
    auditLogs: logAuditLogs,
    registerNewMember: registerNewAnggota,
    verifyMemberPhysical: verifyAnggotaPhysical,
    paySimpananPokok,
    depositSimpananWajib,
    submitLoanApplication: submitPinjamanApplication,
    reviewLoan: reviewPinjaman,
    approveLoan: approvePinjaman,
    disburseLoan: disbursePinjaman,
    payInstallment,
    extendLoan: extendPinjaman,
    addCashTransaction: addCashTransaksi,
    getMemberSavingsSummary: getAnggotaSimpananSummary,
    getCooperativeFinancialOverview,
    currentPengguna,
    anggota,
    simpanan,
    pinjaman,
    cashTransaksi,
    getAnggotaSimpananSummary,
    submitPinjamanApplication,
  };
}
