
import { useCallback, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ambilKontenCmsAdmin } from "@/store/slices/cmsSlice";

export function useCmsAdminContent() {
  const dispatch = useAppDispatch();

  const {
    kontenAdmin,
    kontenAdminSudahDimuat,
    memuatKontenAdmin,
    error,
  } = useAppSelector((state) => state?.cms);

  useEffect(() => {
    dispatch(ambilKontenCmsAdmin());
  }, [dispatch]);

  const refreshCms = useCallback(async () => {
    return dispatch(
      ambilKontenCmsAdmin({ paksa: true }),
    ).unwrap();
  }, [dispatch]);

  return {
    kontenAdmin,
    kontenAdminSudahDimuat,
    memuatKontenAdmin,
    error,
    refreshCms,
  };
}
