import { useEffect, type ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ensureAuthSession } from "@/store/authSession";
import { autentikasiActions } from "@/store/slices/autentikasiSlice";

export default function AuthBootstrap({
  children,
}: {
  children: ReactNode;
}) {
  const dispatch = useAppDispatch();
  const sessionInitialized = useAppSelector(
    (state) => state.autentikasi.sessionInitialized,
  );

  useEffect(() => {
    const handleUnauthorized = () => {
      dispatch(autentikasiActions.clearSession());
    };

    window.addEventListener("koperasi:unauthorized", handleUnauthorized);
    void ensureAuthSession();

    return () => {
      window.removeEventListener("koperasi:unauthorized", handleUnauthorized);
    };
  }, [dispatch]);

  if (!sessionInitialized) {
    return <div className="p-6">Memeriksa sesi...</div>;
  }

  return children;
}
