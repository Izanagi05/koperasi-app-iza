import { useEffect, type ReactNode } from "react";
import { useAppDispatch } from "@/store/hooks";
import { autentikasiActions } from "@/store/slices/autentikasiSlice";

export default function AuthBootstrap({
  children,
}: {
  children: ReactNode;
}) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const handleUnauthorized = () => {
      try {
        sessionStorage.removeItem("koperasi_auth_session");
      } catch {}
      dispatch(autentikasiActions.clearSession());
    };

    window.addEventListener("koperasi:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener("koperasi:unauthorized", handleUnauthorized);
    };
  }, [dispatch]);

  // Halaman publik langsung dirender tanpa memblokir atau menampilkan teks "Memeriksa sesi...".
  // Pemeriksaan sesi hanya dilakukan di guards halaman admin dan member.
  return <>{children}</>;
}
