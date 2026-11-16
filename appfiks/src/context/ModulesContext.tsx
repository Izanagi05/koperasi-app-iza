/**
 * Facade kompatibilitas untuk konsistensi pemanggilan slice Redux dan RBAC.
 * Seluruh data dibaca langsung dari Redux store secara seragam.
 */
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useRbac } from "@/hooks/useRbac";
export { useFinancialStatements } from "@/hooks/useFinancialStatements";

export function useModules() {
  const dispatch = useAppDispatch();
  const { role, actor, can } = useRbac();

  const akuntansi = useAppSelector((s) => s.akuntansi);
  const keuangan = useAppSelector((s) => s.keuangan);
  const persediaan = useAppSelector((s) => s.persediaan);
  const aset = useAppSelector((s) => s.aset);
  const shu = useAppSelector((s) => s.shu);
  const konten = useAppSelector((s) => s.konten);
  const referensi = useAppSelector((s) => s.referensi);

  return {
    actor,
    role,
    can,
    dispatch,
    akuntansi,
    keuangan,
    persediaan,
    aset,
    accounting: akuntansi,
    finance: keuangan,
    stock: persediaan,
    inventaris: aset,
    shu,
    konten,
    referensi,
  };
}
