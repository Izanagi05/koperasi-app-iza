import { useEffect, useRef } from "react";
import { RouterProvider } from "react-router-dom";
import { router } from "@/router";
import AuthBootstrap from "@/components/auth/AuthBootstrap";
import { LoadingProvider } from "@/context/LoadingContext";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAnggotaDetail } from "@/store/slices/anggotaSlice";
import { fetchSimpanan } from "@/store/slices/simpananSlice";
import { fetchPinjaman, fetchPinjamanSaya } from "@/store/slices/pinjamanSlice";
import {
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "@/store/slices/keuanganSlice";

function AppDataBootstrap() {
  const dispatch = useAppDispatch();
  const { sessionInitialized, isAuthenticated, currentUser: currentPengguna } = useAppSelector(
    (state) => state.autentikasi,
  );
  const requestedSession = useRef<string | null>(null);

  useEffect(() => {
    if (!sessionInitialized || !isAuthenticated) {
      requestedSession.current = null;
      return;
    }

    const sessionKey = `${currentPengguna.id}:${currentPengguna.memberId ?? ""}`;
    if (requestedSession.current === sessionKey) return;
    requestedSession.current = sessionKey;

    const anggotaRole =
      currentPengguna.role === "anggota" || currentPengguna.role === "calon_anggota";
    const anggotaQuery = currentPengguna.memberId
      ? { memberId: currentPengguna.memberId }
      : undefined;

    if (anggotaRole && currentPengguna.memberId) {
      void dispatch(fetchAnggotaDetail(currentPengguna.memberId));
    }

    void dispatch(fetchSimpanan(anggotaQuery));
    if (anggotaRole) {
      void dispatch(fetchPinjamanSaya());
    } else {
      void dispatch(fetchPinjaman());
    }

    if (!anggotaRole) {
      void dispatch(fetchCashTransaksi());
      void dispatch(fetchKeuanganOverview());
    }
  }, [currentPengguna, dispatch, isAuthenticated, sessionInitialized]);

  return null;
}

export default function App() {
  return (
    <AuthBootstrap>
      <LoadingProvider>
        <AppDataBootstrap />
        <RouterProvider router={router} />
      </LoadingProvider>
    </AuthBootstrap>
  );
}
