
import React, { useEffect, useState } from "react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutPengguna } from "@/store/slices/autentikasiSlice";
import { resolveImageUrl } from "@/utils/imageUrl";

type Page = "home" | "login" | "register";

interface NavbarProps {
  onNavigate: (page: Page) => void;
  activePage?: Page;
}

export interface NavLinkItem {
  label: string;
  href: string;
  slug: string;
}

const navLinks: NavLinkItem[] = [
  { label: "Beranda", href: "#hero", slug: "/" },
  {
    label: "Tentang",
    href: "#tentang",
    slug: "/tentang-koperasi",
  },
  {
    label: "Layanan",
    href: "#layanan",
    slug: "/layanan-simpan-pinjam",
  },
  {
    label: "Galeri",
    href: "#galeri",
    slug: "/galeri-kegiatan",
  },
  {
    label: "Simulasi Pinjaman",
    href: "#simulasi",
    slug: "/simulasi-pinjaman",
  },
  {
    label: "Alur Pendaftaran",
    href: "#keanggotaan",
    slug: "/alur-keanggotaan",
  },
  {
    label: "Lokasi & Kontak",
    href: "#kontak",
    slug: "/kantor-dan-kontak",
  },
];

export default function Navbar({ onNavigate }: NavbarProps) {
  const dispatch = useAppDispatch();

  // CMS dari Redux
  const logoUrl = useAppSelector(
    (state) => state.cms.kontenPublik?.logoUrl,
  );

  // Authentication dari Redux
  // Mengikuti struktur AdminSidebar
 const pengguna = useAppSelector(
  (state) => state.autentikasi.currentUser,
);

const isAuthenticated = useAppSelector(
  (state) => state.autentikasi.isAuthenticated,
);

  // Local UI State
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] =
    useState<string>("#hero");

  const logo = resolveImageUrl(logoUrl, "/assets/logo.png");

  const isMember = ["anggota", "calon_anggota"].includes(
    pengguna?.role ?? "",
  );

  // Scroll spy
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      const sectionIds = [
        "#hero",
        "#tentang",
        "#layanan",
        "#galeri",
        "#simulasi",
        "#keanggotaan",
        "#kontak",
      ];

      const scrollPosition = window.scrollY + 140;

      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const id = sectionIds[i];
        const element = document.querySelector(id);

        if (element) {
          const top = (element as HTMLElement).offsetTop;

          if (scrollPosition >= top) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Navigasi menu
  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    slug: string,
  ) => {
    e.preventDefault();

    setMobileOpen(false);
    setActiveSection(href);

    // Perbarui URL dengan clean semantic slug
    if (window.location.pathname !== slug) {
      window.history.pushState({}, "", slug);
      window.dispatchEvent(new Event("cleanroutechange"));
    }

    if (href === "#" || href === "#hero") {
      if ((window as any).lenis) {
        (window as any).lenis.scrollTo(0, { duration: 1.1 });
      } else {
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      }

      return;
    }

    const targetElement = document.querySelector(href);

    if (targetElement) {
      if ((window as any).lenis) {
        (window as any).lenis.scrollTo(targetElement, { offset: -70, duration: 1.1 });
      } else {
        targetElement.scrollIntoView({
          behavior: "smooth",
        });
      }
    }
  };

  // Logout melalui Redux
  // Mengikuti pola logout pada AdminSidebar
  const handleLogout = () => {
    setMobileOpen(false);

    void dispatch(logoutPengguna());

    onNavigate("home");
  };

  // Navigasi dashboard
  const handleDashboard = () => {
    const target = isMember ? "member" : "admin";

    window.location.hash = `#/${target}`;
    setMobileOpen(false);
  };

  return (
    <header className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-4 sm:px-6 pointer-events-none transition-all duration-300">
      <div className="max-w-[1280px] mx-auto pointer-events-auto">
        {/* Floating Capsule Dock */}
        <nav
          className={`rounded-full px-4 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between transition-all duration-300 border ${
            scrolled
              ? "bg-white/95 backdrop-blur-xl border-stone-300/80 shadow-md"
              : "bg-white/85 backdrop-blur-lg border-stone-200/90 shadow-sm"
          }`}
        >
          {/* Left: Brand Logo */}
          <button
            onClick={() => {
              onNavigate("home");
              setActiveSection("#hero");

              if ((window as any).lenis) {
                (window as any).lenis.scrollTo(0, { duration: 1.1 });
              } else {
                window.scrollTo({
                  top: 0,
                  behavior: "smooth",
                });
              }
            }}
            className="flex items-center focus:outline-none cursor-pointer group text-left shrink-0"
            aria-label="Kembali ke Beranda"
          >
            <img
              src={logo}
              alt="Logo Koperasi Peduli Buruh Migran Indramayu"
              className="h-9 sm:h-10 md:h-11 w-auto max-w-[200px] sm:max-w-[250px] md:max-w-[300px] object-contain group-hover:scale-105 transition-transform"
            />
          </button>

          {/* Center: Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-7 xl:gap-8">
            {navLinks.map((item) => {
              const isActive = activeSection === item.href;

              return (
                <a
                  key={item.label}
                  href={item.slug}
                  onClick={(e) =>
                    handleLinkClick(e, item.href, item.slug)
                  }
                  className={`group relative py-1 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "text-emerald-800 font-bold"
                      : "text-stone-600 hover:text-stone-950"
                  }`}
                >
                  <span>{item.label}</span>

                  <span
                    className={`absolute bottom-0 left-0 h-[2px] rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-full bg-emerald-700"
                        : "w-0 bg-emerald-600/70 group-hover:w-full"
                    }`}
                  />
                </a>
              );
            })}
          </div>

          {/* Right: Authentication Actions */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <button
                  id="navbar-btn-dashboard"
                  onClick={handleDashboard}
                  className="hidden lg:inline-flex group text-xs font-extrabold px-4 sm:px-5 py-2 rounded-full text-white bg-emerald-800 hover:bg-emerald-700 shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer items-center gap-2"
                >
                  <span>
                    {isMember
                      ? "Portal Anggota"
                      : "Dashboard Pengurus"}
                  </span>

                  <div className="w-5 h-5 rounded-full bg-emerald-950 flex items-center justify-center text-emerald-300">
                    <span className="text-[10px] font-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">
                      ↗
                    </span>
                  </div>
                </button>

                <button
                  id="navbar-btn-logout"
                  onClick={handleLogout}
                  className="hidden lg:inline-flex text-xs font-bold text-red-700 hover:text-white hover:bg-red-600 px-3.5 py-2 rounded-full border border-red-200 hover:border-red-600 transition-all cursor-pointer items-center gap-1.5"
                >
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <>
                <button
                  id="navbar-btn-login"
                  onClick={() => onNavigate("login")}
                  className="hidden lg:inline-flex text-xs font-bold text-stone-700 hover:text-stone-950 px-3.5 py-2 rounded-full hover:bg-stone-100 transition-all cursor-pointer"
                >
                  Masuk
                </button>

                <button
                  id="navbar-btn-register"
                  onClick={() => onNavigate("register")}
                  className="hidden lg:inline-flex group text-xs font-extrabold px-4 sm:px-5 py-2 rounded-full text-white bg-stone-950 hover:bg-emerald-700 shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer items-center gap-2"
                >
                  <span>Daftar Jadi Anggota</span>

                  <div className="w-5 h-5 rounded-full bg-stone-800 group-hover:bg-emerald-800 flex items-center justify-center text-emerald-300 transition-colors">
                    <span className="text-[10px] font-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">
                      ↗
                    </span>
                  </div>
                </button>
              </>
            )}

            {/* Mobile Menu Hamburger */}
            <button
              className="lg:hidden p-2 rounded-full hover:bg-stone-100 transition-colors cursor-pointer text-stone-700 ml-1"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 6.75h16.5M3.75 12h16.5M12 17.25h8.25"
                  />
                </svg>
              )}
            </button>
          </div>
        </nav>

        {/* Mobile Dropdown */}
        {mobileOpen && (
          <div className="lg:hidden mt-2 p-5 rounded-3xl bg-white/98 backdrop-blur-xl border border-stone-200/90 shadow-2xl animate-fade-in">
            <div className="flex flex-col gap-1 mb-4">
              {navLinks.map((item) => {
                const isActive = activeSection === item.href;

                return (
                  <a
                    key={item.label}
                    href={item.slug}
                    onClick={(e) =>
                      handleLinkClick(e, item.href, item.slug)
                    }
                    className={`text-xs font-bold py-2.5 px-3 rounded-xl transition-all ${
                      isActive
                        ? "bg-emerald-50 text-emerald-800"
                        : "text-stone-800 hover:text-emerald-800 hover:bg-stone-50"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>

            <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row gap-2">
              {isAuthenticated ? (
                <>
                  <button
                    onClick={handleDashboard}
                    className="flex-1 py-2.5 rounded-full text-xs font-extrabold bg-emerald-800 hover:bg-emerald-700 text-white text-center shadow-xs cursor-pointer transition-colors flex items-center justify-center gap-2"
                  >
                    <span>
                      {isMember
                        ? "Portal Anggota"
                        : "Dashboard Pengurus"}
                    </span>

                    <span className="text-emerald-300 text-xs font-bold">
                      ↗
                    </span>
                  </button>

                  <button
                    onClick={handleLogout}
                    className="flex-1 py-2.5 rounded-full text-xs font-bold border border-red-200 text-red-700 hover:bg-red-50 text-center cursor-pointer transition-colors"
                  >
                    Keluar (Logout)
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      onNavigate("login");
                      setMobileOpen(false);
                    }}
                    className="flex-1 py-2.5 rounded-full text-xs font-bold border border-stone-300 text-stone-800 hover:bg-stone-50 text-center cursor-pointer transition-colors"
                  >
                    Masuk
                  </button>

                  <button
                    onClick={() => {
                      onNavigate("register");
                      setMobileOpen(false);
                    }}
                    className="flex-1 py-2.5 rounded-full text-xs font-extrabold bg-stone-950 hover:bg-emerald-700 text-white text-center shadow-xs cursor-pointer transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Daftar Jadi Anggota</span>

                    <span className="text-emerald-300 text-xs font-bold">
                      ↗
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
