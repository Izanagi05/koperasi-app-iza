import { useState, useEffect } from 'react'
import { LoadingProvider } from './context/LoadingContext'
import { AppProvider, useApp } from './context/AppContext'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import TrustPillars from './components/TrustPillars'
import About from './components/About'
import Services from './components/Services'
import ActivityGallery from './components/ActivityGallery'
import LoanCalculatorSection from './components/LoanCalculatorSection'
import ContactOfficeSection from './components/ContactOfficeSection'
import HowItWorks from './components/HowItWorks'
import CTASection from './components/CTASection'
import FAQ from './components/FAQ'
import Footer from './components/Footer'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import { IdleSessionModal } from './components/ui/IdleSessionModal'
import { SEOHead } from './components/SEOHead'
import { PublicLandingSkeleton, LoginSkeleton, RegisterSkeleton } from './components/ui/Skeleton'

// Member Portal Components
import { MemberLayout, MemberTab } from './pages/member/MemberLayout'
import { MemberDashboard } from './pages/member/MemberDashboard'
import { MemberSavingsPage } from './pages/member/MemberSavingsPage'
import { MemberLoanPage } from './pages/member/MemberLoanPage'
import { MemberTransactionsPage } from './pages/member/MemberTransactionsPage'

// Admin Portal Components
import { AdminLayout, AdminModule } from './pages/admin/AdminLayout'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { MemberManagement } from './pages/admin/MemberManagement'
import { SavingsManagement } from './pages/admin/SavingsManagement'
import { LoanManagement } from './pages/admin/LoanManagement'
import { CashManagement } from './pages/admin/CashManagement'
import { FinancialReports } from './pages/admin/FinancialReports'
import { AuditTrailPage } from './pages/admin/AuditTrailPage'
import InventoryManagement from './pages/admin/InventoryManagement'
import CmsManagement from './pages/admin/CmsManagement'
import { OfficerManagement } from './pages/admin/OfficerManagement'

export type ViewMode = 'public' | 'login' | 'register' | 'member' | 'admin'

function AppContent() {
  const { currentUser, refreshCmsContent } = useApp()
  const [view, setView] = useState<ViewMode>('public')
  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname || '/')
  const [isViewTransitioning, setIsViewTransitioning] = useState(true)

  // Smooth, eye-pleasing skeleton load on initial mount and view switch
  useEffect(() => {
    setIsViewTransitioning(true)
    const timer = setTimeout(() => {
      setIsViewTransitioning(false)
    }, 280)
    return () => clearTimeout(timer)
  }, [view])

  // Sub-tabs for Member Portal
  const [memberTab, setMemberTab] = useState<MemberTab>('dashboard')

  // Sub-modules for Admin Portal
  const [adminModule, setAdminModule] = useState<AdminModule>('dashboard')

  // Selalu sinkronkan konten CMS landing page ketika pengguna berada di halaman publik
  useEffect(() => {
    if (view === 'public') {
      refreshCmsContent().catch(() => {})
    }
  }, [view])

  // Sync with Clean URL Slugs & Hash for seamless bookmarking, SEO, and automation
  useEffect(() => {
    const handleUrlSync = () => {
      const pathname = window.location.pathname
      const hash = window.location.hash.replace(/^#\/?/, '')
      setCurrentPath(pathname)

      // 1. Hash Routing Check (#/member, #/admin, #/public, #/login, #/register)
      const parts = hash.split('/')
      const mainView = parts[0]?.split('?')[0]
      const sub = parts[1]?.split('?')[0]

      if (['public', 'login', 'register', 'member', 'admin'].includes(mainView)) {
        if (mainView === 'public' && pathname !== '/') {
          window.history.replaceState({}, '', '/')
          setCurrentPath('/')
        }
        if (['member', 'admin'].includes(mainView) && !localStorage.getItem('migrantcare_token')) {
          setView('login')
          window.location.hash = '#/login'
          return
        }
        setView(mainView as ViewMode)
        if (mainView === 'admin' && sub) {
          const validAdminModules: AdminModule[] = [
            'dashboard', 'members', 'savings', 'loans', 'cash', 'inventory', 'cms', 'officers', 'reports', 'audit'
          ]
          if (validAdminModules.includes(sub as AdminModule)) {
            setAdminModule(sub as AdminModule)
          }
        }
        if (mainView === 'member' && sub) {
          const validMemberTabs: MemberTab[] = ['dashboard', 'savings', 'loans', 'transactions']
          if (validMemberTabs.includes(sub as MemberTab)) {
            setMemberTab(sub as MemberTab)
          }
        }
        return
      }

      // 2. Clean Slugs / Pathname Routing
      if (pathname === '/portal/masuk') {
        setView('login')
        return
      }
      if (pathname === '/portal/daftar') {
        setView('register')
        return
      }
      if (pathname.startsWith('/anggota')) {
        if (!localStorage.getItem('migrantcare_token')) {
          setView('login')
          window.location.hash = '#/login'
          return
        }
        setView('member')
        if (pathname.includes('/simpanan')) setMemberTab('savings')
        else if (pathname.includes('/pinjaman')) setMemberTab('loans')
        else if (pathname.includes('/transaksi')) setMemberTab('transactions')
        else setMemberTab('dashboard')
        return
      }
      if (pathname.startsWith('/kelola')) {
        if (!localStorage.getItem('migrantcare_token')) {
          setView('login')
          window.location.hash = '#/login'
          return
        }
        setView('admin')
        if (pathname.includes('/pengurus')) setAdminModule('officers')
        else if (pathname.includes('/anggota')) setAdminModule('members')
        else if (pathname.includes('/simpanan')) setAdminModule('savings')
        else if (pathname.includes('/pinjaman')) setAdminModule('loans')
        else if (pathname.includes('/buku-kas')) setAdminModule('cash')
        else if (pathname.includes('/inventaris')) setAdminModule('inventory')
        else if (pathname.includes('/konten-web')) setAdminModule('cms')
        else if (pathname.includes('/laporan-rat')) setAdminModule('reports')
        else if (pathname.includes('/audit')) setAdminModule('audit')
        else setAdminModule('dashboard')
        return
      }

      // 3. Public Clean Slugs Scroll Target
      const slugTargetMap: Record<string, string> = {
        '/tentang-koperasi': '#tentang',
        '/layanan-simpan-pinjam': '#layanan',
        '/galeri-kegiatan': '#galeri',
        '/simulasi-pinjaman': '#simulasi',
        '/alur-keanggotaan': '#keanggotaan',
        '/kantor-dan-kontak': '#kontak',
      }
      if (slugTargetMap[pathname]) {
        setView('public')
        setTimeout(() => {
          const el = document.querySelector(slugTargetMap[pathname])
          if (el) el.scrollIntoView({ behavior: 'smooth' })
        }, 150)
        return
      } else if (pathname === '/' || pathname === '') {
        setView('public')
      }
    }

    handleUrlSync()
    window.addEventListener('hashchange', handleUrlSync)
    window.addEventListener('popstate', handleUrlSync)
    window.addEventListener('cleanroutechange', handleUrlSync)
    return () => {
      window.removeEventListener('hashchange', handleUrlSync)
      window.removeEventListener('popstate', handleUrlSync)
      window.removeEventListener('cleanroutechange', handleUrlSync)
    }
  }, [])

  // Helper navigation from existing public page triggers
  const handlePublicNavigate = (page: 'home' | 'login' | 'register') => {
    if (page === 'home') {
      setView('public')
      window.history.pushState({}, '', '/')
      setCurrentPath('/')
      window.location.hash = '#/public'
    } else if (page === 'login') {
      setView('login')
      window.history.pushState({}, '', '/portal/masuk')
      setCurrentPath('/portal/masuk')
      window.location.hash = '#/login'
    } else if (page === 'register') {
      setView('register')
      window.history.pushState({}, '', '/portal/daftar')
      setCurrentPath('/portal/daftar')
      window.location.hash = '#/register'
    }
  }

  // Determine current display based on view mode
  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#17211C]">
      {/* Dynamic SEO Metadata & Schema.org JSON-LD */}
      <SEOHead currentPath={currentPath} />

      {/* OWASP A07: Inactivity Idle Timer (Auto-logout 15 Menit) */}
      <IdleSessionModal onSessionExpired={() => handlePublicNavigate('login')} />
      {/* 1. Public Landing Page */}
      {view === 'public' && (
        isViewTransitioning ? (
          <PublicLandingSkeleton />
        ) : (
          <div className="animate-in fade-in duration-200">
            <Navbar onNavigate={handlePublicNavigate} />

            <main>
              <Hero onNavigate={handlePublicNavigate} />
              <TrustPillars />
              <About />
              <Services />
              <ActivityGallery />
              <LoanCalculatorSection onNavigate={handlePublicNavigate} />
              <HowItWorks onNavigate={handlePublicNavigate} />
              <ContactOfficeSection />
              <CTASection onNavigate={handlePublicNavigate} />
              <FAQ />
            </main>

            <Footer onNavigate={handlePublicNavigate} />
          </div>
        )
      )}

      {/* 2. Login Page */}
      {view === 'login' && (
        isViewTransitioning ? (
          <LoginSkeleton />
        ) : (
          <div className="animate-in fade-in duration-200">
            <LoginPage
              onNavigate={(p, targetRole) => {
                if (p === 'home') {
                  setView('public')
                  window.location.hash = '#/public'
                } else if (p === 'register') {
                  setView('register')
                  window.location.hash = '#/register'
                } else {
                  const role = targetRole || currentUser.role
                  if (role === 'anggota' || role === 'calon_anggota') {
                    setView('member')
                    window.history.pushState({}, '', '/anggota')
                    setCurrentPath('/anggota')
                    window.location.hash = '#/member'
                  } else {
                    setView('admin')
                    window.history.pushState({}, '', '/kelola')
                    setCurrentPath('/kelola')
                    window.location.hash = '#/admin'
                  }
                }
              }}
            />
          </div>
        )
      )}

      {/* 3. Register Page */}
      {view === 'register' && (
        isViewTransitioning ? (
          <RegisterSkeleton />
        ) : (
          <div className="animate-in fade-in duration-200">
            <RegisterPage
              onNavigate={(p) => {
                if (p === 'home') {
                  setView('public')
                  window.location.hash = '#/public'
                } else if (p === 'login') {
                  setView('login')
                  window.location.hash = '#/login'
                } else {
                  setView('register')
                  window.location.hash = '#/register'
                }
              }}
            />
          </div>
        )
      )}

      {/* 4. Member Portal */}
      {view === 'member' && (
        <MemberLayout
          currentTab={memberTab}
          onSelectTab={setMemberTab}
          onExitToPublic={() => {
            window.history.pushState({}, '', '/')
            setCurrentPath('/')
            setView('public')
            window.location.hash = '#/public'
            window.dispatchEvent(new Event('cleanroutechange'))
          }}
        >
          {memberTab === 'dashboard' && <MemberDashboard onNavigateTab={setMemberTab} />}
          {memberTab === 'savings' && <MemberSavingsPage />}
          {memberTab === 'loans' && <MemberLoanPage />}
          {memberTab === 'transactions' && <MemberTransactionsPage />}
        </MemberLayout>
      )}

      {/* 5. Admin Portal */}
      {view === 'admin' && (
        <AdminLayout
          currentModule={adminModule}
          onSelectModule={setAdminModule}
          onExitToPublic={() => {
            window.history.pushState({}, '', '/')
            setCurrentPath('/')
            setView('public')
            window.location.hash = '#/public'
            window.dispatchEvent(new Event('cleanroutechange'))
          }}
        >
          {adminModule === 'dashboard' && <AdminDashboard onNavigateModule={setAdminModule} />}
          {adminModule === 'members' && <MemberManagement />}
          {adminModule === 'savings' && <SavingsManagement />}
          {adminModule === 'loans' && <LoanManagement />}
          {adminModule === 'cash' && <CashManagement />}
          {adminModule === 'inventory' && <InventoryManagement />}
          {adminModule === 'cms' && <CmsManagement />}
          {adminModule === 'officers' && <OfficerManagement />}
          {adminModule === 'reports' && <FinancialReports />}
          {adminModule === 'audit' && <AuditTrailPage />}
        </AdminLayout>
      )}
    </div>
  )
}

export default function App() {
  return (
    <LoadingProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </LoadingProvider>
  )
}
