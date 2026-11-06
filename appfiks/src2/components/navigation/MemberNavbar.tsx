import { NavLink } from "react-router-dom";
import { MEMBER_MENU } from "@/config/navigation";
import type { AnggotaStatus } from "@/types/auth";

export default function AnggotaNavbar({ status }: { status: AnggotaStatus }) {
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3">
        <span className="font-semibold">Koperasi</span>
        <nav className="flex flex-wrap gap-4 text-sm">
          {MEMBER_MENU[status].map((m) => (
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
