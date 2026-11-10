
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import About from "@/components/landing/About";
import ActivityGallery from "@/components/landing/ActivityGallery";
import ContactOfficeSection from "@/components/landing/ContactOfficeSection";
import CTASection from "@/components/landing/CTASection";
import FAQ from "@/components/landing/FAQ";
import Footer from "@/components/landing/Footer";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import PinjamanCalculatorSection from "@/components/landing/LoanCalculatorSection";
import Navbar from "@/components/landing/Navbar";
import Services from "@/components/landing/Services";
import TrustPillars from "@/components/landing/TrustPillars";
import { SEOHead } from "@/components/landing/SEOHead";

import { useAppDispatch } from "@/store/hooks";
import { ambilKontenCmsPublik } from "@/store/slices/cmsSlice";

type PublicPage = "home" | "login" | "register";

export default function LandingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();

  const [currentPath, setCurrentPath] = useState(
    location.pathname || "/",
  );

  // Ambil konten CMS publik.
  // Cache dan pencegahan request berulang ditangani oleh cmsSlice.
  useEffect(() => {
    void dispatch(ambilKontenCmsPublik());
  }, [dispatch]);

  // Sinkronisasi pathname dari React Router.
  useEffect(() => {
    setCurrentPath(location.pathname || "/");
  }, [location.pathname]);

  // Sinkronisasi clean URL dari Navbar.
  useEffect(() => {
    const handleUrlChange = () => {
      setCurrentPath(window.location.pathname || "/");
    };

    window.addEventListener("cleanroutechange", handleUrlChange);
    window.addEventListener("popstate", handleUrlChange);

    return () => {
      window.removeEventListener("cleanroutechange", handleUrlChange);
      window.removeEventListener("popstate", handleUrlChange);
    };
  }, []);

  const handleNavigate = (page: PublicPage) => {
    switch (page) {
      case "home":
        navigate("/");
        break;

      case "login":
        navigate("/login");
        break;

      case "register":
        navigate("/register");
        break;
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#17211C]">
      {/* SEO Metadata & Schema.org */}
      <SEOHead currentPath={currentPath} />

      <Navbar onNavigate={handleNavigate} />

      <main>
        <Hero onNavigate={handleNavigate} />
        <TrustPillars />
        <About />
        <Services />
        <ActivityGallery />
        <PinjamanCalculatorSection onNavigate={handleNavigate} />
        <HowItWorks onNavigate={handleNavigate} />
        <ContactOfficeSection />
        <CTASection onNavigate={handleNavigate} />
        <FAQ />
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
