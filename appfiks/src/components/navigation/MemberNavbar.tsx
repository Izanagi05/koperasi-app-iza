import { NavLink } from "react-router-dom";
import { MEMBER_MENU } from "@/config/navigation";
import type { AnggotaStatus } from "@/types/auth";
import { useAppSelector } from "@/store/hooks";
import { resolveImageUrl } from "@/utils/imageUrl";

export default function AnggotaNavbar({ status }: { status: AnggotaStatus | string }) {
  const cmsKonten = useAppSelector((state) => state.cms.kontenPublik);
  const logoSrc = cmsKonten?.logoUrl ? resolveImageUrl(cmsKonten.logoUrl) : null;
  const siteTitle = cmsKonten?.siteTitle || "Koperasi";

  // Map any AnggotaStatus to the two supported menu keys
  const menuKey: 'calon' | 'anggota' = 
    (status === 'anggota' || status === 'ACTIVE' || status === 'aktif') 
      ? 'anggota' 
      : 'calon';
  const menuItems = MEMBER_MENU[menuKey] ?? [];
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3">
        <NavLink to="/" className="flex items-center gap-2">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={siteTitle}
              className="h-8 w-auto max-w-[120px] object-contain"
            />
          ) : (
            <span className="font-semibold text-[#17211C]">{siteTitle}</span>
          )}
        </NavLink>
        <nav className="flex flex-wrap gap-4 text-sm">
          {menuItems.map((m) => (
            <NavLink
              key={m.to}
              to={m.to}
              className={({ isActive }) => (isActive ? "font-semibold" : "text-gray-600")}
            >
              {m.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
