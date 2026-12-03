import { Navigate, Route, Routes } from 'react-router-dom';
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
import CareersPage from './pages/CareersPage';
import ContactPage from './pages/ContactPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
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
        <Route path="/careers" element={<CareersPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      {/* Standalone Admin Portal — Separate Shell (No Public Navbar/Footer) */}
      <Route path="/admin/*" element={<AdminDashboardPage />} />
    </Routes>
  );
}
