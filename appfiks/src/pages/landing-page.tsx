import About from "@/components/landing/About";
import ContactOfficeSection from "@/components/landing/ContactOfficeSection";
import CTASection from "@/components/landing/CTASection";
import FAQ from "@/components/landing/FAQ";
import Footer from "@/components/landing/Footer";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import PinjamanCalculatorSection from "@/components/landing/LoanCalculatorSection";
// import LoanCalculatorSection from "@/components/landing/LoanCalculatorSection";
import Navbar from "@/components/landing/Navbar";
import Services from "@/components/landing/Services";
import TrustPillars from "@/components/landing/TrustPillars";
import { useNavigate } from "react-router-dom";


type PublicPage = "home" | "login" | "register";

export default function LandingPage() {
  const navigate = useNavigate();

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
      <Navbar onNavigate={handleNavigate} />

      <main>
        <Hero onNavigate={handleNavigate} />
        <TrustPillars />
        <About />
        <Services />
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