import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { isAdminNavLocked } from './utils/adminAuth';
import {
  applyDocumentLanguageClass,
  ensureGoogleTranslateReady,
  getSavedScopeLang,
  getScopeFromPathname,
  restoreSiteGoogTransCookie,
  triggerGoogleTranslateCombo,
} from './utils/languageScope';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import ServicesPage from './pages/ServicesPage';
import HazdoxPage from './pages/HazdoxPage';
import TrainingPage from './pages/TrainingPage';
import SdsCompliancePage from './pages/SdsCompliancePage';
import ConsultingPage from './pages/ConsultingPage';
import LegalPage from './pages/LegalPage';
import ComplianceProductsPage from './pages/ComplianceProductsPage';
import KitsPage from './pages/KitsPage';
import UpcomingPage from './pages/UpcomingPage';
import LibraryPage from './pages/LibraryPage';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import ContactPage from './pages/ContactPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  const location = useLocation();
  const prevScopeRef = useRef(getScopeFromPathname(location.pathname));

  // Keep Admin Dashboard and Public Website languages strictly isolated on SPA transitions
  useEffect(() => {
    const nextScope = getScopeFromPathname(location.pathname);
    if (prevScopeRef.current === nextScope) return;
    prevScopeRef.current = nextScope;

    const targetLang = getSavedScopeLang(nextScope);
    applyDocumentLanguageClass(targetLang);

    const isTranslated =
      document.documentElement.classList.contains('translated-ltr') ||
      document.documentElement.classList.contains('translated-rtl');

    if (targetLang === 'en') {
      if (isTranslated) {
        if (nextScope === 'site') restoreSiteGoogTransCookie();
        window.location.reload();
      }
      return;
    }

    ensureGoogleTranslateReady(targetLang);
    if (!triggerGoogleTranslateCombo(targetLang)) {
      window.location.reload();
    } else if (nextScope === 'admin') {
      window.setTimeout(restoreSiteGoogTransCookie, 350);
    }
  }, [location.pathname]);

  useEffect(() => {
    const enforceAdminLock = () => {
      if (isAdminNavLocked() && !window.location.pathname.startsWith('/admin')) {
        window.location.replace('/admin');
      }
    };

    enforceAdminLock();
    window.addEventListener('pageshow', enforceAdminLock);
    window.addEventListener('popstate', enforceAdminLock);
    return () => {
      window.removeEventListener('pageshow', enforceAdminLock);
      window.removeEventListener('popstate', enforceAdminLock);
    };
  }, [location.pathname]);

  if (isAdminNavLocked() && !location.pathname.startsWith('/admin')) {
    window.location.replace('/admin');
    return null;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/hazdox" element={<HazdoxPage />} />
        <Route path="/training" element={<TrainingPage />} />
        <Route path="/sds-compliance" element={<SdsCompliancePage />} />
        <Route path="/consulting" element={<ConsultingPage />} />
        <Route path="/legal" element={<LegalPage />} />
        <Route path="/compliance-products" element={<ComplianceProductsPage />} />
        <Route path="/kits" element={<KitsPage />} />
        <Route path="/upcoming" element={<UpcomingPage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      {/* Standalone Admin Portal — Separate Shell (No Public Navbar/Footer) */}
      <Route path="/admin/*" element={<AdminDashboardPage />} />
    </Routes>
  );
}
