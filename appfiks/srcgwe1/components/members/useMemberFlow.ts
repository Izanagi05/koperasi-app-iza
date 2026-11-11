import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  activateAnggotaAfterBasicSimpanan,
  fetchAnggota,
  fetchAnggotaStatusHistory,
  verifyAnggota,
} from "@/store/slices/anggotaSlice";
import { fetchSimpanan } from "@/store/slices/simpananSlice";
import {
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "@/store/slices/keuanganSlice";
import { hasPermission } from "@/services/rbac";

export function useAnggotaFlow() {
  const dispatch = useAppDispatch();
  const { allItems, detailMember, documentsByMemberId } = useAppSelector(
    (state) => state.anggota,
  );
  const role = useAppSelector((state) => state.autentikasi.currentRole);
  const anggota = allItems.slice();
  if (detailMember && !anggota.some((anggota) => anggota.id === detailMember.id)) {
    anggota.push(detailMember);
  }

  const docsOf = (anggotaId: string) =>
    documentsByMemberId[anggotaId] ?? [];

  const verify = async (anggotaId: string) => {
    await dispatch(verifyAnggota({ memberId: anggotaId })).unwrap();
    await dispatch(fetchAnggotaStatusHistory(anggotaId)).unwrap();
  };

  const activate = async (anggotaId: string) => {
    await dispatch(
      activateAnggotaAfterBasicSimpanan({
        memberId: anggotaId,
        payment: {
          receiptNumber: `SP-${Date.now().toString().slice(-6)}`,
          date: new Date().toISOString().slice(0, 10),
        },
      }),
    ).unwrap();
    void dispatch(fetchAnggota());
    void dispatch(fetchSimpanan());
    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());
    await dispatch(fetchAnggotaStatusHistory(anggotaId)).unwrap();
  };

  return {
    anggota,
    members: anggota,
    docsOf,
    verify,
    activate,
    canVerify: hasPermission(role, "members.verify"),
    canReceiveCash: hasPermission(role, "savings.create"),
  };
}
