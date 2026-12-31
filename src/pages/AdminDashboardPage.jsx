import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import {
  clearAdminSession,
  getAdminAuthHeaders,
  getAdminToken,
  getRememberedPreference,
  getStoredAdminUser,
  saveAdminSession,
  setAdminNavLocked,
  updateStoredAdminUser,
} from '../utils/adminAuth';
import { apiUrl } from '../utils/api';
import AdminAuthView from '../components/admin/AdminAuthView';
import AdminHeader from '../components/admin/AdminHeader';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminToast from '../components/admin/AdminToast';
import BlogPostDetailModal from '../components/admin/BlogPostDetailModal';
import BlogPostModal from '../components/admin/BlogPostModal';
import BlogPostsTab from '../components/admin/BlogPostsTab';
import CategoryManagerModal from '../components/admin/CategoryManagerModal';
import ClientModal from '../components/admin/ClientModal';
import ClientsTab from '../components/admin/ClientsTab';
import DashboardOverviewTab from '../components/admin/DashboardOverviewTab';
import DeleteConfirmModal from '../components/admin/DeleteConfirmModal';
import IndustryManagerModal from '../components/admin/IndustryManagerModal';
import InquiriesTab from '../components/admin/InquiriesTab';
import InquiryDetailModal from '../components/admin/InquiryDetailModal';
import LibraryFormDetailModal from '../components/admin/LibraryFormDetailModal';
import LibraryFormModal from '../components/admin/LibraryFormModal';
import LibraryFormsTab from '../components/admin/LibraryFormsTab';
import LogoutConfirmModal from '../components/admin/LogoutConfirmModal';
import RestoreConfirmModal from '../components/admin/RestoreConfirmModal';
import SettingsTab from '../components/admin/SettingsTab';
import TrainingCourseDetailModal from '../components/admin/TrainingCourseDetailModal';
import TrainingCourseModal from '../components/admin/TrainingCourseModal';
import TrainingCoursesTab from '../components/admin/TrainingCoursesTab';
import TrainingSectionManagerModal from '../components/admin/TrainingSectionManagerModal';
import UserModal from '../components/admin/UserModal';
import UsersTab from '../components/admin/UsersTab';
import {
  buildClientsBackupSql,
  buildLocalBackupSql,
  formatBackupFilename,
  formatClientsBackupFilename,
  getUtf8ByteLength,
  loadLocalSavedBackups,
  saveLocalSavedBackups,
  triggerSqlDownload,
} from '../components/admin/adminBackup';
import {
  ACTIVE_TAB_LABELS,
  BLOG_CATEGORY_OPTIONS,
  CATEGORY_OPTIONS,
  CLIENT_SECTOR_OPTIONS,
  EMPTY_CLIENT,
  EMPTY_FORM,
  EMPTY_POST,
  EMPTY_TRAINING_COURSE,
  EMPTY_USER,
  buildFormsChartData,
  isWithinRange,
  mergeCategories,
  prettifyCategorySlug,
  resolveUserPermissions,
} from '../components/admin/adminConstants';
import {
  loadLocalClientsFallback,
  loadLocalIndustriesFallback,
  normalizeClientUrl,
  normalizeSectorSlug,
  saveLocalClientsFallback,
  saveLocalIndustriesFallback,
} from '../utils/clientsData';
import {
  DEFAULT_TRAINING_SECTIONS,
  loadLocalTrainingCoursesFallback,
  loadLocalTrainingSectionsFallback,
  normalizeTrainingCategory,
  normalizeTrainingSectionSlug,
  prettifyTrainingSectionSlug,
  saveLocalTrainingCoursesFallback,
  saveLocalTrainingSectionsFallback,
} from '../data/trainingData';
import '../styles/admin.css';

const ADMIN_ACTIVE_TAB_KEY = 'shipmate_admin_active_tab';
const VALID_ADMIN_TABS = new Set(Object.keys(ACTIVE_TAB_LABELS));

function readInitialAdminTab() {
  try {
    const params = new URLSearchParams(window.location.search);
    const queryTab = params.get('tab');
    if (queryTab && VALID_ADMIN_TABS.has(queryTab)) return queryTab;
  } catch {
    // ignore URL parse error
  }
  try {
    const sessTab = window.sessionStorage.getItem(ADMIN_ACTIVE_TAB_KEY);
    if (sessTab && VALID_ADMIN_TABS.has(sessTab)) return sessTab;
    const localTab = window.localStorage.getItem(ADMIN_ACTIVE_TAB_KEY);
    if (localTab && VALID_ADMIN_TABS.has(localTab)) return localTab;
  } catch {
    // ignore storage read error
  }
  return 'dashboard';
}

export default function AdminDashboardPage() {
  useDocumentTitle('Admin Portal — ShipMate CMS');
  const { theme, toggleTheme } = useTheme();

  // Auth & Login State
  const [currentUser, setCurrentUser] = useState(() => getStoredAdminUser());
  const isAdmin = currentUser?.role === 'Admin';
  const currentPermissions = useMemo(() => resolveUserPermissions(currentUser), [currentUser]);
  const canCreate = isAdmin || currentPermissions.create;
  const canEdit = isAdmin || currentPermissions.edit;
  const canDelete = isAdmin || currentPermissions.delete;
  const [rememberMe, setRememberMe] = useState(() => getRememberedPreference().remember);
  const [loginUser, setLoginUser] = useState(() => getRememberedPreference().username || '');
  const [loginPass, setLoginPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [loginSuccess, setLoginSuccess] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Forgot Password & 6-Digit Verification Flow State
  const [authView, setAuthView] = useState('login');
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotId, setForgotId] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirmPass, setForgotConfirmPass] = useState('');
  const [showForgotPass, setShowForgotPass] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotErr, setForgotErr] = useState('');
  const [forgotInfo, setForgotInfo] = useState(null);

  // Navigation & Core Data State
  const [activeTab, setActiveTabState] = useState(() => readInitialAdminTab());
  const setActiveTab = useCallback((nextTab) => {
    const resolved = VALID_ADMIN_TABS.has(nextTab) ? nextTab : 'dashboard';
    setActiveTabState(resolved);
    try {
      window.sessionStorage.setItem(ADMIN_ACTIVE_TAB_KEY, resolved);
      window.localStorage.setItem(ADMIN_ACTIVE_TAB_KEY, resolved);
    } catch {
      // ignore storage write error
    }
    if (window.location.pathname.startsWith('/admin')) {
      const nextUrl = resolved === 'dashboard' ? '/admin' : `/admin?tab=${encodeURIComponent(resolved)}`;
      window.history.replaceState(window.history.state || {}, '', nextUrl);
    }
  }, []);
  const [rangePill, setRangePill] = useState('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [forms, setForms] = useState([]);
  const [trainingCourses, setTrainingCourses] = useState([]);
  const [trainingSections, setTrainingSections] = useState(null);
  const [posts, setPosts] = useState([]);
  const [clients, setClients] = useState([]);
  const [clientIndustries, setClientIndustries] = useState(null);
  const [users, setUsers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [rawLibraryCategories, setRawLibraryCategories] = useState([]);
  const [rawBlogCategories, setRawBlogCategories] = useState([]);
  const [categoryModalScope, setCategoryModalScope] = useState(null); // 'library' | 'blog' | null
  const [savingCategory, setSavingCategory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const lastNavBlockToastRef = useRef(0);

  // Inquiries Inbox & Email API Settings State
  const [inquirySearch, setInquirySearch] = useState('');
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState('all');
  const [inquiryTypeFilter, setInquiryTypeFilter] = useState('all');
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [emailSettings, setEmailSettings] = useState({
    recipient_email: 'steve@shipmate.com',
    provider: 'mailto',
    smtp_host: '',
    smtp_port: 587,
    smtp_secure: false,
    smtp_user: '',
    smtp_pass: '',
    from_email: '',
    resend_api_key: '',
    auto_redirect: true,
  });
  const [savingEmailSettings, setSavingEmailSettings] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [backingUpDb, setBackingUpDb] = useState(false);
  const [backingUpClients, setBackingUpClients] = useState(false);

  // Database Backup & Restore State
  const [savedBackups, setSavedBackups] = useState([]);
  const [dbSizeBytes, setDbSizeBytes] = useState(0);
  const [loadingBackups, setLoadingBackups] = useState(false);
  const [savingBackup, setSavingBackup] = useState(false);
  const [downloadingBackupId, setDownloadingBackupId] = useState(null);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [restoringDb, setRestoringDb] = useState(false);

  // Library Forms Filter + Modal State
  const [formFilterCat, setFormFilterCat] = useState('all');
  const [formSearch, setFormSearch] = useState('');
  const [selectedForm, setSelectedForm] = useState(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingFormId, setEditingFormId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [imgMode, setImgMode] = useState('url');
  const [pdfMode, setPdfMode] = useState('url');
  const [imageFile, setImageFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [savingForm, setSavingForm] = useState(false);

  // Blog Posts Filter + Modal State
  const [postFilterCat, setPostFilterCat] = useState('all');
  const [postSearch, setPostSearch] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [postState, setPostState] = useState(EMPTY_POST);
  const [postImgMode, setPostImgMode] = useState('url');
  const [postImageFile, setPostImageFile] = useState(null);
  const [savingPost, setSavingPost] = useState(false);

  // Sample Clients & Industries Filter + Modal State
  const [clientFilterSector, setClientFilterSector] = useState('all');
  const [clientSearch, setClientSearch] = useState('');
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClientId, setEditingClientId] = useState(null);
  const [clientState, setClientState] = useState(EMPTY_CLIENT);
  const [savingClient, setSavingClient] = useState(false);
  const [industryModalOpen, setIndustryModalOpen] = useState(false);
  const [savingIndustry, setSavingIndustry] = useState(false);

  // Training Courses & Sections Filter + Modal State
  const [courseFilterCat, setCourseFilterCat] = useState('all');
  const [courseSearch, setCourseSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseState, setCourseState] = useState(EMPTY_TRAINING_COURSE);
  const [coursePdfMode, setCoursePdfMode] = useState('url');
  const [coursePdfFile, setCoursePdfFile] = useState(null);
  const [savingCourse, setSavingCourse] = useState(false);
  const [trainingSectionModalOpen, setTrainingSectionModalOpen] = useState(false);
  const [savingTrainingSection, setSavingTrainingSection] = useState(false);

  // Users Filter + Modal State
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userState, setUserState] = useState(EMPTY_USER);
  const [savingUser, setSavingUser] = useState(false);

  // Shared Delete & Logout Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const anyModalOpen =
    formModalOpen ||
    courseModalOpen ||
    trainingSectionModalOpen ||
    postModalOpen ||
    clientModalOpen ||
    industryModalOpen ||
    userModalOpen ||
    logoutModalOpen ||
    Boolean(categoryModalScope) ||
    Boolean(selectedForm) ||
    Boolean(selectedCourse) ||
    Boolean(selectedPost) ||
    Boolean(selectedInquiry) ||
    Boolean(deleteTarget) ||
    Boolean(restoreTarget);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setFormModalOpen(false);
        setCourseModalOpen(false);
        setTrainingSectionModalOpen(false);
        setPostModalOpen(false);
        setClientModalOpen(false);
        setIndustryModalOpen(false);
        setUserModalOpen(false);
        setLogoutModalOpen(false);
        setCategoryModalScope(null);
        setSelectedForm(null);
        setSelectedCourse(null);
        setSelectedPost(null);
        setSelectedInquiry(null);
        setDeleteTarget(null);
        setRestoreTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = anyModalOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [anyModalOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((text, isError = false) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, isError });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5000);
  }, []);

  const expireLocalSession = useCallback((message = 'Your session expired. Please sign in again.') => {
    clearAdminSession();
    setCurrentUser(null);
    setLoginPass('');
    setLoginErr(message);
  }, []);

  const adminFetch = useCallback(
    async (url, options = {}) => {
      const res = await fetch(apiUrl(url), {
        ...options,
        headers: getAdminAuthHeaders(options.headers || {}),
      });
      if (res.status === 401) {
        let errMsg = 'Your session expired or was signed out. Please sign in again.';
        try {
          const clone = await res.clone().json();
          if (clone?.error) errMsg = clone.error;
        } catch {
          // ignore JSON parse failure
        }
        expireLocalSession(errMsg);
      }
      return res;
    },
    [expireLocalSession]
  );

  // Validate stored auth token on initial page load
  useEffect(() => {
    const token = getAdminToken();
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(apiUrl('/api/admin/me'), {
          headers: getAdminAuthHeaders(),
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && data.ok && data.user) {
          updateStoredAdminUser(data.user);
          setCurrentUser(data.user);
        } else if (res.status === 401 || res.status === 403) {
          expireLocalSession(data.error || 'Session expired. Please sign in again.');
        }
      } catch {
        // Keep current state if API server is temporarily unreachable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [expireLocalSession]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [fRes, tcHttp, bRes, clHttp, cRes, uRes, iRes, eRes] = await Promise.all([
        fetch(apiUrl('/api/library/forms')).then((r) => r.json()).catch(() => ({ ok: false, forms: [] })),
        fetch(apiUrl('/api/training/courses')).catch(() => null),
        fetch(apiUrl('/api/blog/posts')).then((r) => r.json()).catch(() => ({ ok: false, posts: [] })),
        fetch(apiUrl('/api/clients')).catch(() => null),
        fetch(apiUrl('/api/categories')).then((r) => r.json()).catch(() => ({ ok: false })),
        adminFetch('/api/users').then((r) => r.json()).catch(() => ({ ok: false, users: [] })),
        adminFetch('/api/inquiries/hazdox').then((r) => r.json()).catch(() => ({ ok: false, inquiries: [] })),
        isAdmin
          ? adminFetch('/api/settings/email').then((r) => r.json()).catch(() => ({ ok: false }))
          : fetch(apiUrl('/api/settings/email/public')).then((r) => r.json()).catch(() => ({ ok: false })),
      ]);
      const nextForms = fRes.ok && Array.isArray(fRes.forms)
        ? [...fRes.forms].sort((a, b) => Number(b.id) - Number(a.id))
        : null;
      let nextTrainingCourses = null;
      let nextTrainingSections = null;
      if (tcHttp && tcHttp.ok) {
        const tcData = await tcHttp.json().catch(() => ({}));
        if (tcData.ok && Array.isArray(tcData.courses)) {
          nextTrainingCourses = [...tcData.courses].sort((a, b) => Number(b.id) - Number(a.id));
        }
        if (tcData.ok && Array.isArray(tcData.sections)) {
          nextTrainingSections = [...tcData.sections].sort(
            (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
          );
        } else {
          nextTrainingSections = [...loadLocalTrainingSectionsFallback()].sort(
            (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
          );
        }
      } else if (!tcHttp || tcHttp.status === 404) {
        nextTrainingCourses = [...loadLocalTrainingCoursesFallback()].sort(
          (a, b) => Number(b.id) - Number(a.id)
        );
        nextTrainingSections = [...loadLocalTrainingSectionsFallback()].sort(
          (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
        );
      }
      const nextPosts = bRes.ok && Array.isArray(bRes.posts)
        ? [...bRes.posts].sort((a, b) => Number(b.id) - Number(a.id))
        : null;
      let nextClients = null;
      let nextIndustries = null;
      if (clHttp && clHttp.ok) {
        const clData = await clHttp.json().catch(() => ({}));
        if (clData.ok && Array.isArray(clData.clients)) {
          nextClients = [...clData.clients].sort((a, b) => Number(b.id) - Number(a.id));
        }
        if (clData.ok && Array.isArray(clData.industries)) {
          nextIndustries = [...clData.industries].sort((a, b) => Number(b.id) - Number(a.id));
        }
      } else if (!clHttp || clHttp.status === 404) {
        nextClients = [...loadLocalClientsFallback()].sort((a, b) => Number(b.id) - Number(a.id));
        nextIndustries = [...loadLocalIndustriesFallback()].sort((a, b) => Number(b.id) - Number(a.id));
      }
      const nextUsers = uRes.ok && Array.isArray(uRes.users) ? uRes.users : null;
      const nextInquiries = iRes.ok && Array.isArray(iRes.inquiries) ? iRes.inquiries : null;

      if (nextForms) setForms(nextForms);
      if (nextTrainingCourses) setTrainingCourses(nextTrainingCourses);
      if (nextTrainingSections) setTrainingSections(nextTrainingSections);
      if (nextPosts) setPosts(nextPosts);
      if (nextClients) setClients(nextClients);
      if (nextIndustries) setClientIndustries(nextIndustries);
      if (cRes.ok) {
        if (Array.isArray(cRes.library)) {
          setRawLibraryCategories([...cRes.library].sort((a, b) => Number(b.id) - Number(a.id)));
        }
        if (Array.isArray(cRes.blog)) {
          setRawBlogCategories([...cRes.blog].sort((a, b) => Number(b.id) - Number(a.id)));
        }
      }
      if (nextUsers) setUsers(nextUsers);
      if (nextInquiries) setInquiries(nextInquiries);

      let resolvedEmailSettings = null;
      if (eRes.ok && eRes.settings) {
        const normalizedProvider =
          eRes.settings.provider === 'smtp'
            ? 'smtp'
            : eRes.settings.provider === 'resend' && eRes.settings.smtp_host
              ? 'smtp'
              : 'mailto';
        resolvedEmailSettings = { ...eRes.settings, provider: normalizedProvider };
        setEmailSettings((prev) => ({ ...prev, ...resolvedEmailSettings }));
      } else if (eRes.ok && eRes.recipient_email) {
        resolvedEmailSettings = { recipient_email: eRes.recipient_email };
        setEmailSettings((prev) => ({ ...prev, recipient_email: eRes.recipient_email }));
      }

      if (isAdmin) {
        setLoadingBackups(true);
        try {
          const bkRes = await adminFetch('/api/database/backups');
          if (bkRes.ok) {
            const bkData = await bkRes.json().catch(() => ({}));
            if (bkData.ok) {
              setSavedBackups(Array.isArray(bkData.backups) ? bkData.backups : []);
              if (Number.isFinite(Number(bkData.dbSizeBytes))) {
                setDbSizeBytes(Number(bkData.dbSizeBytes));
              }
            }
          } else if (bkRes.status === 404) {
            setSavedBackups(loadLocalSavedBackups());
            const estSql = buildLocalBackupSql({
              forms: nextForms || [],
              posts: nextPosts || [],
              industries: nextIndustries || [],
              clients: nextClients || [],
              users: nextUsers || [],
              inquiries: nextInquiries || [],
              emailSettings: resolvedEmailSettings || {},
            });
            setDbSizeBytes(getUtf8ByteLength(estSql));
          }
        } catch {
          setSavedBackups(loadLocalSavedBackups());
        } finally {
          setLoadingBackups(false);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [adminFetch, isAdmin]);

  useEffect(() => {
    if (currentUser) fetchAll();
  }, [currentUser, fetchAll]);

  // Lock Chrome Back / Forward arrows while signed into the Admin Portal
  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted && !getAdminToken()) {
        setCurrentUser(null);
      }
    };
    window.addEventListener('pageshow', handlePageShow);

    if (!currentUser) {
      setAdminNavLocked(false);
      return () => {
        window.removeEventListener('pageshow', handlePageShow);
      };
    }

    setAdminNavLocked(true);
    const getCurrentAdminUrl = () =>
      window.location.pathname.startsWith('/admin')
        ? `${window.location.pathname}${window.location.search}`
        : '/admin';
    const initialUrl = getCurrentAdminUrl();

    // Replace current entry & push sentinel so Forward arrow is cleared and Back stays in /admin
    window.history.replaceState({ ...(window.history.state || {}), admNavLock: 'base' }, '', initialUrl);
    window.history.pushState({ ...(window.history.state || {}), admNavLock: 'active' }, '', initialUrl);

    const handlePopState = () => {
      if (!getAdminToken()) return;
      if (window.location.pathname.startsWith('/admin')) {
        window.history.pushState({ ...(window.history.state || {}), admNavLock: 'active' }, '', getCurrentAdminUrl());
      }
      const now = Date.now();
      if (now - lastNavBlockToastRef.current > 2500) {
        lastNavBlockToastRef.current = now;
        showToast('Browser Back/Forward is disabled while logged in. Use Sign Out to exit.');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [currentUser, showToast]);

  // ==================== AUTH HANDLERS ====================
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginErr('');
    setLoginSuccess('');
    setLoggingIn(true);
    try {
      const res = await fetch(apiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUser.trim(),
          password: loginPass,
          remember: rememberMe,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.token) {
        saveAdminSession({
          token: data.token,
          user: data.user,
          remember: rememberMe,
        });
        setAdminNavLocked(true);
        const lockedUrl = window.location.pathname.startsWith('/admin')
          ? `${window.location.pathname}${window.location.search}`
          : '/admin';
        window.history.replaceState({ ...(window.history.state || {}), admNavLock: 'base' }, '', lockedUrl);
        window.history.pushState({ ...(window.history.state || {}), admNavLock: 'active' }, '', lockedUrl);
        setLoginPass('');
        setShowLoginPass(false);
        setCurrentUser(data.user);
      } else {
        setLoginErr(data.error || 'Invalid credentials.');
      }
    } catch {
      setLoginErr('Cannot reach API server. Check that your Cloudflare Worker or local API server is running.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const token = getAdminToken();
      if (token) {
        await fetch(apiUrl('/api/admin/logout'), {
          method: 'POST',
          headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
        });
      }
    } catch {
      // Still clear client token even if server is offline
    } finally {
      clearAdminSession({ clearRemember: true });
      setAdminNavLocked(false);
      try {
        window.sessionStorage.removeItem(ADMIN_ACTIVE_TAB_KEY);
        window.localStorage.removeItem(ADMIN_ACTIVE_TAB_KEY);
      } catch {
        // ignore storage clear error
      }
      setActiveTabState('dashboard');
      // Clear forward history so browser Back/Forward cannot re-open the signed-out dashboard
      window.history.replaceState({ admSignedOut: true }, '', '/admin');
      window.history.pushState({ admSignedOut: 'guard' }, '', '/admin');
      setLogoutModalOpen(false);
      setCurrentUser(null);
      setLoginUser('');
      setLoginPass('');
      setShowLoginPass(false);
      setRememberMe(false);
      setLoginErr('');
      setLoginSuccess('You have been signed out successfully.');
      setAuthView('login');
      setLoggingOut(false);
    }
  };

  const openForgotPassword = () => {
    setAuthView('forgot');
    setForgotStep(1);
    const maybeEmail = loginUser.trim();
    setForgotId(maybeEmail.includes('@') ? maybeEmail : '');
    setForgotCode('');
    setForgotNewPass('');
    setForgotConfirmPass('');
    setShowForgotPass(false);
    setForgotErr('');
    setForgotInfo(null);
    setLoginErr('');
    setLoginSuccess('');
  };

  const backToLogin = () => {
    setAuthView('login');
    setForgotErr('');
    setForgotCode('');
    setForgotNewPass('');
    setForgotConfirmPass('');
    setShowForgotPass(false);
  };

  const handleRequestResetCode = async (e) => {
    if (e) e.preventDefault();
    setForgotErr('');
    const email = forgotId.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setForgotErr('Please enter a valid registered email address (do not enter a username).');
      return;
    }
    setForgotLoading(true);
    try {
      const res = await fetch(apiUrl('/api/admin/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not send verification code.');
      }
      setForgotId(email);
      setForgotInfo(data);
      setForgotCode('');
      setForgotStep(2);
    } catch (err) {
      setForgotErr(err.message || 'Cannot reach API server.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleVerifyResetCode = async (e) => {
    e.preventDefault();
    setForgotErr('');
    const cleanCode = forgotCode.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setForgotErr('Please enter the 6-digit verification code.');
      return;
    }
    setForgotLoading(true);
    try {
      const res = await fetch(apiUrl('/api/admin/verify-reset-code'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotId.trim().toLowerCase(), code: cleanCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Invalid verification code.');
      }
      setForgotCode(cleanCode);
      setForgotStep(3);
    } catch (err) {
      setForgotErr(err.message || 'Verification failed.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setForgotErr('');
    if (forgotNewPass.length < 6) {
      setForgotErr('New password must be at least 6 characters long.');
      return;
    }
    if (forgotNewPass !== forgotConfirmPass) {
      setForgotErr('Passwords do not match.');
      return;
    }
    setForgotLoading(true);
    try {
      const res = await fetch(apiUrl('/api/admin/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotId.trim().toLowerCase(),
          code: forgotCode.trim(),
          newPassword: forgotNewPass,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not reset password.');
      }
      setLoginUser(data.email || forgotId.trim().toLowerCase());
      setLoginPass('');
      setShowLoginPass(false);
      setLoginErr('');
      setLoginSuccess(data.message || 'Password updated successfully! Sign in with your new password.');
      setAuthView('login');
      setForgotStep(1);
      setForgotCode('');
      setForgotNewPass('');
      setForgotConfirmPass('');
      setForgotInfo(null);
    } catch (err) {
      setForgotErr(err.message || 'Failed to update password.');
    } finally {
      setForgotLoading(false);
    }
  };

  // ==================== CATEGORY HANDLERS ====================
  const handleAddCategory = async (scope, label, shortLabel = '') => {
    setSavingCategory(true);
    try {
      const res = await adminFetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope, label, short_label: shortLabel }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to create category.');
      }
      const created = data.category;
      if (scope === 'library') {
        setRawLibraryCategories((prev) => {
          const base = prev.length > 0 ? prev : CATEGORY_OPTIONS;
          return [created, ...base.filter((c) => (c.value || c.slug) !== created.value)];
        });
      } else {
        setRawBlogCategories((prev) => {
          const base = prev.length > 0 ? prev : BLOG_CATEGORY_OPTIONS;
          return [created, ...base.filter((c) => (c.value || c.slug) !== created.value)];
        });
      }
      showToast(`Added category "${created.label}"`);
      return created;
    } catch (err) {
      showToast(err.message || 'Failed to create category.', true);
      return null;
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    try {
      const res = await adminFetch(`/api/categories/${cat.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to delete category.');
      }
      if (cat.scope === 'library') {
        setRawLibraryCategories((prev) => prev.filter((c) => c.id !== cat.id));
      } else {
        setRawBlogCategories((prev) => prev.filter((c) => c.id !== cat.id));
      }
      showToast(`Deleted category "${cat.label}"`);
    } catch (err) {
      showToast(err.message || 'Failed to delete category.', true);
    }
  };

  // ==================== LIBRARY FORM HANDLERS ====================
  const openCreateFormModal = () => {
    setEditingFormId(null);
    setFormState({
      ...EMPTY_FORM,
      category: libraryCategories[0]?.value || EMPTY_FORM.category,
      sort_order: forms.length + 1,
    });
    setImageFile(null);
    setPdfFile(null);
    setImgMode('url');
    setPdfMode('url');
    setFormModalOpen(true);
  };

  const openEditFormModal = (item) => {
    setEditingFormId(item.id);
    setFormState({
      title: item.title,
      category: item.category,
      meta: item.meta,
      image_url: item.image_url || item.src || '',
      pdf_url: item.pdf_url || item.pdf || '',
      sort_order: item.sort_order ?? 0,
    });
    setImageFile(null);
    setPdfFile(null);
    setImgMode('url');
    setPdfMode('url');
    setFormModalOpen(true);
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    setSavingForm(true);
    try {
      const fd = new FormData();
      fd.append('title', formState.title.trim());
      fd.append('category', formState.category);
      fd.append('meta', formState.meta.trim());
      fd.append('sort_order', String(formState.sort_order || 0));
      if (imgMode === 'file' && imageFile) fd.append('imageFile', imageFile);
      else fd.append('image_url', formState.image_url.trim());
      if (pdfMode === 'file' && pdfFile) fd.append('pdfFile', pdfFile);
      else fd.append('pdf_url', formState.pdf_url.trim());

      const res = await adminFetch(
        editingFormId ? `/api/library/forms/${editingFormId}` : '/api/library/forms',
        { method: editingFormId ? 'PUT' : 'POST', body: fd }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save form.');
      showToast(editingFormId ? `Updated "${data.form.title}"` : `Added "${data.form.title}"`);
      setFormModalOpen(false);
      await fetchAll();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSavingForm(false);
    }
  };

  // ==================== DATABASE BACKUP & RESTORE HANDLERS ====================
  const handleBackupDatabase = async () => {
    if (!isAdmin) {
      showToast('Only Admin users can back up the database.', true);
      return;
    }
    setBackingUpDb(true);
    try {
      const defaultFilename = formatBackupFilename(new Date());
      const res = await adminFetch('/api/database/backup');
      if (res.status === 404) {
        const localSql = buildLocalBackupSql({ forms, posts, industries: clientIndustries || [], clients, users, inquiries, emailSettings });
        triggerSqlDownload(localSql, defaultFilename);
        setDbSizeBytes(getUtf8ByteLength(localSql));
        showToast(`Database backup downloaded (${defaultFilename})`);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Database backup failed.');
      const filename = data.filename || defaultFilename;
      triggerSqlDownload(data.sql, filename);
      if (Number.isFinite(Number(data.size_bytes))) {
        setDbSizeBytes((prev) => prev || Number(data.size_bytes));
      }
      showToast(`Database backup downloaded (${filename})`);
    } catch (err) {
      showToast(err.message || 'Database backup failed.', true);
    } finally {
      setBackingUpDb(false);
    }
  };

  const handleBackupClients = async () => {
    if (!isAdmin) {
      showToast('Only Admin users can back up the Client List.', true);
      return;
    }
    setBackingUpClients(true);
    try {
      const filename = formatClientsBackupFilename(new Date());
      let exportClients = clients;
      let exportIndustries = clientSectorOptions;

      try {
        const res = await fetch(apiUrl('/api/clients'));
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data.ok && Array.isArray(data.clients)) exportClients = data.clients;
          if (data.ok && Array.isArray(data.industries)) exportIndustries = data.industries;
        }
      } catch {
        // Fallback to current loaded clients state
      }

      const sql = buildClientsBackupSql({ industries: exportIndustries, clients: exportClients });
      triggerSqlDownload(sql, filename);
      showToast(`Client backup downloaded (${filename} • ${exportClients.length} clients)`);
    } catch (err) {
      showToast(err.message || 'Client backup failed.', true);
    } finally {
      setBackingUpClients(false);
    }
  };

  const handleSaveBackupNow = async () => {
    if (!isAdmin) {
      showToast('Only Admin users can create database backups.', true);
      return;
    }
    setSavingBackup(true);
    try {
      const res = await adminFetch('/api/database/backups', { method: 'POST' });
      if (res.status === 404) {
        const now = new Date();
        const sql = buildLocalBackupSql({ forms, posts, industries: clientIndustries || [], clients, users, inquiries, emailSettings });
        const sizeBytes = getUtf8ByteLength(sql);
        const localEntry = {
          id: `local-${Date.now()}`,
          filename: formatBackupFilename(now),
          size_bytes: sizeBytes,
          created_at: now.toISOString(),
          counts: {
            library_forms: forms.length,
            blog_posts: posts.length,
            client_industries: clientSectorOptions.length,
            sample_clients: clients.length,
            hazdox_inquiries: inquiries.length,
            admin_users: users.length,
          },
          sql_content: sql,
          is_local: true,
        };
        const updated = [localEntry, ...loadLocalSavedBackups()];
        saveLocalSavedBackups(updated);
        setSavedBackups(updated);
        setDbSizeBytes(sizeBytes);
        showToast(`Saved backup snapshot (${localEntry.filename})`);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save database backup.');
      if (data.backup) {
        setSavedBackups((prev) => [data.backup, ...prev.filter((b) => b.id !== data.backup.id)]);
      }
      if (Number.isFinite(Number(data.dbSizeBytes))) {
        setDbSizeBytes(Number(data.dbSizeBytes));
      }
      showToast(`Saved backup (${data.backup?.filename || 'database snapshot'})`);
    } catch (err) {
      showToast(err.message || 'Failed to save database backup.', true);
    } finally {
      setSavingBackup(false);
    }
  };

  const handleDownloadSavedBackup = async (backup) => {
    if (!backup) return;
    setDownloadingBackupId(backup.id);
    try {
      if (backup.is_local && backup.sql_content) {
        triggerSqlDownload(backup.sql_content, backup.filename);
        showToast(`Downloaded backup (${backup.filename})`);
        return;
      }
      const res = await adminFetch(`/api/database/backups/${backup.id}/download`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || typeof data.sql !== 'string') {
        throw new Error(data.error || 'Failed to download saved backup.');
      }
      triggerSqlDownload(data.sql, data.filename || backup.filename);
      showToast(`Downloaded backup (${data.filename || backup.filename})`);
    } catch (err) {
      showToast(err.message || 'Failed to download backup.', true);
    } finally {
      setDownloadingBackupId(null);
    }
  };

  const handleSelectRestoreFile = async (file) => {
    if (!isAdmin) {
      showToast('Only Admin users can restore the database.', true);
      return;
    }
    try {
      const sql = await file.text();
      if (!sql.trim()) {
        showToast('Selected backup file is empty.', true);
        return;
      }
      setRestoreTarget({
        mode: 'file',
        filename: file.name,
        sql,
        sizeBytes: file.size || getUtf8ByteLength(sql),
      });
    } catch {
      showToast('Could not read the selected backup file.', true);
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setRestoringDb(true);
    try {
      const payload =
        restoreTarget.mode === 'saved'
          ? restoreTarget.backup?.is_local
            ? { sql: restoreTarget.backup.sql_content, filename: restoreTarget.backup.filename }
            : { backupId: restoreTarget.backup.id }
          : { sql: restoreTarget.sql, filename: restoreTarget.filename };

      const res = await adminFetch('/api/database/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 404) {
        throw new Error(
          'Database restore endpoint is not deployed on the remote API yet. Deploy cloudflare-api or start the local server to enable live restores.'
        );
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Database restore failed.');

      const sourceLabel = data.restoredFrom || restoreTarget.filename || restoreTarget.backup?.filename;
      setRestoreTarget(null);
      showToast(`Database restored successfully from ${sourceLabel}`);
      await fetchAll();
    } catch (err) {
      showToast(err.message || 'Database restore failed.', true);
    } finally {
      setRestoringDb(false);
    }
  };

  // ==================== BLOG POST HANDLERS ====================
  const openCreatePostModal = () => {
    setEditingPostId(null);
    setPostState({
      ...EMPTY_POST,
      category: blogCategories[0]?.value || EMPTY_POST.category,
      author: currentUser?.full_name || 'Steve Hunt',
      published_date: new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    });
    setPostImageFile(null);
    setPostImgMode('url');
    setPostModalOpen(true);
  };

  const openEditPostModal = (post) => {
    setEditingPostId(post.id);
    setPostState({
      title: post.title,
      author: post.author,
      published_date: post.published_date || post.date || '',
      category: post.category,
      read_time: post.readTime || '4 min read',
      image_url: post.image_url || post.img || '',
      source_url: post.sourceUrl || '',
      excerpt: post.excerpt || '',
      content_text: post.content_text || '',
    });
    setPostImageFile(null);
    setPostImgMode('url');
    setPostModalOpen(true);
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    const plainExcerpt = String(postState.excerpt || '').replace(/<[^>]*>/g, '').trim();
    if (!plainExcerpt) {
      showToast('Short Excerpt is required.', true);
      return;
    }
    setSavingPost(true);
    try {
      const fd = new FormData();
      fd.append('title', postState.title.trim());
      fd.append('author', postState.author.trim());
      fd.append('published_date', postState.published_date.trim());
      fd.append('category', postState.category);
      if (blogCategoryLabelMap[postState.category]) {
        fd.append('category_label', blogCategoryLabelMap[postState.category]);
      }
      fd.append('read_time', postState.read_time.trim() || '4 min read');
      fd.append('excerpt', postState.excerpt.trim());
      fd.append('content_text', postState.content_text.trim());
      fd.append('source_url', postState.source_url.trim());
      if (postImgMode === 'file' && postImageFile) fd.append('imageFile', postImageFile);
      else fd.append('image_url', postState.image_url.trim());

      const res = await adminFetch(
        editingPostId ? `/api/blog/posts/${editingPostId}` : '/api/blog/posts',
        { method: editingPostId ? 'PUT' : 'POST', body: fd }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save blog post.');
      showToast(
        editingPostId
          ? `Updated blog post "${data.post.title}"`
          : `Published blog post "${data.post.title}"`
      );
      setPostModalOpen(false);
      await fetchAll();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSavingPost(false);
    }
  };

  // ==================== CLIENT INDUSTRIES (INSERT / UPDATE / DELETE) ====================
  const handleAddIndustry = async (label, sortOrder = 0) => {
    const cleanLabel = String(label || '').trim();
    const slug = normalizeSectorSlug(cleanLabel);
    if (!cleanLabel || !slug) {
      showToast('Industry name is required.', true);
      return null;
    }
    setSavingIndustry(true);
    try {
      const res = await adminFetch('/api/client-industries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: cleanLabel, slug, sort_order: Number(sortOrder) || 0 }),
      });
      if (res.status === 404) {
        const current = loadLocalIndustriesFallback();
        if (current.some((i) => (i.slug || i.value) === slug || (i.label || '').toLowerCase() === cleanLabel.toLowerCase())) {
          throw new Error(`Industry "${cleanLabel}" already exists.`);
        }
        const nextId = current.reduce((max, i) => Math.max(max, Number(i.id) || 0), 0) + 1;
        const nextOrder =
          Number(sortOrder) > 0
            ? Number(sortOrder)
            : current.reduce((max, i) => Math.max(max, Number(i.sort_order) || 0), 0) + 1;
        const created = {
          id: nextId,
          slug,
          value: slug,
          label: cleanLabel,
          sector: cleanLabel,
          sort_order: nextOrder,
        };
        const updated = [created, ...current].sort((a, b) => Number(b.id) - Number(a.id));
        saveLocalIndustriesFallback(updated);
        setClientIndustries(updated);
        showToast(`Added industry "${cleanLabel}"`);
        return created;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to add industry.');
      showToast(`Added industry "${data.industry.label}"`);
      await fetchAll();
      return data.industry;
    } catch (err) {
      showToast(err.message || 'Failed to add industry.', true);
      return null;
    } finally {
      setSavingIndustry(false);
    }
  };

  const handleUpdateIndustry = async (industry, nextLabel, nextOrder = 0) => {
    const cleanLabel = String(nextLabel || '').trim();
    if (!cleanLabel) {
      showToast('Industry name is required.', true);
      return null;
    }
    setSavingIndustry(true);
    try {
      const res = await adminFetch(`/api/client-industries/${industry.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: cleanLabel, sort_order: Number(nextOrder) || 0 }),
      });
      if (res.status === 404) {
        const currentInds = loadLocalIndustriesFallback();
        const slug = industry.slug || industry.value;
        if (
          currentInds.some(
            (i) => i.id !== industry.id && (i.label || '').toLowerCase() === cleanLabel.toLowerCase()
          )
        ) {
          throw new Error(`Industry "${cleanLabel}" already exists.`);
        }
        const nextInds = currentInds
          .map((i) =>
            i.id === industry.id
              ? { ...i, label: cleanLabel, sector: cleanLabel, sort_order: Number(nextOrder) || 0 }
              : i
          )
          .sort((a, b) => Number(b.id) - Number(a.id));
        const nextCls = loadLocalClientsFallback()
          .map((c) => (c.sector_id === slug ? { ...c, sector_label: cleanLabel } : c))
          .sort((a, b) => Number(b.id) - Number(a.id));
        saveLocalIndustriesFallback(nextInds);
        saveLocalClientsFallback(nextCls);
        setClientIndustries(nextInds);
        setClients(nextCls);
        showToast(`Updated industry to "${cleanLabel}"`);
        return { ...industry, label: cleanLabel, sort_order: Number(nextOrder) || 0 };
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to update industry.');
      showToast(`Updated industry to "${data.industry.label}"`);
      await fetchAll();
      return data.industry;
    } catch (err) {
      showToast(err.message || 'Failed to update industry.', true);
      return null;
    } finally {
      setSavingIndustry(false);
    }
  };

  // ==================== SAMPLE CLIENT LIST HANDLERS ====================
  const openCreateClientModal = () => {
    const defaultSectorId =
      clientFilterSector !== 'all'
        ? clientFilterSector
        : clientSectorOptions[0]?.value || CLIENT_SECTOR_OPTIONS[0].value;
    const matchedSector = clientSectorOptions.find((s) => s.value === defaultSectorId);
    setEditingClientId(null);
    setClientState({
      ...EMPTY_CLIENT,
      sector_id: defaultSectorId,
      sector_label: matchedSector?.label || prettifyCategorySlug(defaultSectorId),
      sort_order: clients.length + 1,
    });
    setClientModalOpen(true);
  };

  const openEditClientModal = (client) => {
    setEditingClientId(client.id);
    setClientState({
      name: client.name || '',
      sector_id: client.sector_id || 'aerospace',
      sector_label: client.sector_label || prettifyCategorySlug(client.sector_id || 'aerospace'),
      website_url: client.website_url || '',
      sort_order: client.sort_order ?? 0,
    });
    setClientModalOpen(true);
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    const cleanName = String(clientState.name || '').trim();
    const cleanSectorId = normalizeSectorSlug(clientState.sector_id || clientState.sector_label);
    const cleanSectorLabel =
      String(clientState.sector_label || '').trim() || prettifyCategorySlug(cleanSectorId);
    const cleanUrl = normalizeClientUrl(clientState.website_url);
    if (!cleanName) {
      showToast('Client name is required.', true);
      return;
    }
    if (!cleanSectorId || !cleanSectorLabel) {
      showToast('Industry sector is required.', true);
      return;
    }
    setSavingClient(true);
    try {
      const payload = {
        name: cleanName,
        sector_id: cleanSectorId,
        sector_label: cleanSectorLabel,
        website_url: cleanUrl,
        sort_order: Number(clientState.sort_order) || 0,
      };
      const res = await adminFetch(
        editingClientId ? `/api/clients/${editingClientId}` : '/api/clients',
        {
          method: editingClientId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      if (res.status === 404) {
        const currentList = loadLocalClientsFallback();
        const currentInds = loadLocalIndustriesFallback();
        if (!currentInds.some((i) => (i.slug || i.value) === cleanSectorId)) {
          const nextIndId = currentInds.reduce((max, i) => Math.max(max, Number(i.id) || 0), 0) + 1;
          const nextIndOrder = currentInds.reduce((max, i) => Math.max(max, Number(i.sort_order) || 0), 0) + 1;
          const nextInds = [
            {
              id: nextIndId,
              slug: cleanSectorId,
              value: cleanSectorId,
              label: cleanSectorLabel,
              sector: cleanSectorLabel,
              sort_order: nextIndOrder,
            },
            ...currentInds,
          ].sort((a, b) => Number(b.id) - Number(a.id));
          saveLocalIndustriesFallback(nextInds);
          setClientIndustries(nextInds);
        }
        let nextList;
        if (editingClientId) {
          nextList = currentList
            .map((c) =>
              c.id === editingClientId ? { ...c, ...payload, updated_at: new Date().toISOString() } : c
            )
            .sort((a, b) => Number(b.id) - Number(a.id));
        } else {
          const nextId = currentList.reduce((max, c) => Math.max(max, Number(c.id) || 0), 0) + 1;
          nextList = [
            {
              id: nextId,
              ...payload,
              sort_order: payload.sort_order || currentList.length + 1,
              created_at: new Date().toISOString(),
            },
            ...currentList,
          ].sort((a, b) => Number(b.id) - Number(a.id));
        }
        saveLocalClientsFallback(nextList);
        setClients(nextList);
        showToast(editingClientId ? `Updated client "${cleanName}"` : `Added client "${cleanName}"`);
        setClientModalOpen(false);
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save client.');
      showToast(
        editingClientId
          ? `Updated client "${data.client.name}"`
          : `Added client "${data.client.name}"`
      );
      setClientModalOpen(false);
      await fetchAll();
    } catch (err) {
      showToast(err.message || 'Failed to save client.', true);
    } finally {
      setSavingClient(false);
    }
  };

  // ==================== USER HANDLERS ====================
  const openCreateUserModal = () => {
    setEditingUserId(null);
    setUserState(EMPTY_USER);
    setUserModalOpen(true);
  };

  const openEditUserModal = (u) => {
    setEditingUserId(u.id);
    setUserState({
      full_name: u.full_name,
      username: u.username,
      email: u.email,
      password: '',
      role: u.role,
      status: u.status,
      permissions: resolveUserPermissions(u),
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      const res = await adminFetch(
        editingUserId ? `/api/users/${editingUserId}` : '/api/users',
        {
          method: editingUserId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(userState),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save user.');
      showToast(
        editingUserId
          ? `Updated user "${data.user.full_name}"`
          : `Created user "${data.user.full_name}"`
      );
      if (currentUser && data.user?.id === currentUser.id) {
        updateStoredAdminUser(data.user);
        setCurrentUser(data.user);
      }
      setUserModalOpen(false);
      await fetchAll();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSavingUser(false);
    }
  };

  // ==================== INQUIRY & EMAIL API HANDLERS ====================
  const handleUpdateInquiryStatus = async (inquiryId, nextStatus) => {
    try {
      const res = await adminFetch(`/api/inquiries/hazdox/${inquiryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to update status.');
      setInquiries((prev) => prev.map((inq) => (inq.id === inquiryId ? data.inquiry : inq)));
      if (selectedInquiry?.id === inquiryId) setSelectedInquiry(data.inquiry);
      showToast(`Inquiry #${inquiryId} marked as ${nextStatus}.`);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleSaveEmailSettings = async (e) => {
    e.preventDefault();
    setSavingEmailSettings(true);
    try {
      const res = await adminFetch('/api/settings/email', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailSettings),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save email settings.');
      setEmailSettings(data.settings);
      showToast(`Saved Email API settings (Recipient: ${data.settings.recipient_email}).`);
      await fetchAll();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSavingEmailSettings(false);
    }
  };

  const applyGmailSmtpPreset = () => {
    setEmailSettings((prev) => ({
      ...prev,
      provider: 'smtp',
      smtp_host: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_secure: false,
      smtp_user: prev.smtp_user || (/@gmail\.com$/i.test(prev.recipient_email) ? prev.recipient_email : ''),
      from_email: prev.from_email || prev.recipient_email || '',
    }));
    showToast('Filled Gmail SMTP settings (smtp.gmail.com:587). Paste your 16-character Google App Password and click Save.');
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    try {
      const res = await adminFetch('/api/settings/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: emailSettings.recipient_email }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Test email failed.');
      showToast(data.message || `Test email sent to ${emailSettings.recipient_email}!`);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setTestingEmail(false);
    }
  };

  // ==================== TRAINING SECTIONS (INSERT / UPDATE / DELETE) ====================
  const handleAddTrainingSection = async ({ label, sort_order = 0, eyebrow = '', description = '' }) => {
    const cleanLabel = String(label || '').trim();
    const slug = normalizeTrainingSectionSlug(cleanLabel);
    const cleanEyebrow = String(eyebrow || '').trim();
    const cleanDescription = String(description || '').trim();
    if (!cleanLabel || !slug) {
      showToast('Training section name is required.', true);
      return null;
    }
    setSavingTrainingSection(true);
    try {
      const res = await adminFetch('/api/training/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: cleanLabel,
          slug,
          eyebrow: cleanEyebrow,
          description: cleanDescription,
          sort_order: Number(sort_order) || 0,
        }),
      });
      if (res.status === 404) {
        const current = loadLocalTrainingSectionsFallback();
        if (
          current.some(
            (s) =>
              (s.slug || s.value) === slug ||
              (s.label || '').toLowerCase() === cleanLabel.toLowerCase()
          )
        ) {
          throw new Error(`Training section "${cleanLabel}" already exists.`);
        }
        const nextId = current.reduce((max, s) => Math.max(max, Number(s.id) || 0), 0) + 1;
        const nextOrder =
          Number(sort_order) > 0
            ? Number(sort_order)
            : current.reduce((max, s) => Math.max(max, Number(s.sort_order) || 0), 0) + 1;
        const created = {
          id: nextId,
          slug,
          value: slug,
          label: cleanLabel,
          short: cleanLabel.split(/\s+/).slice(0, 2).join(' '),
          eyebrow: cleanEyebrow,
          description: cleanDescription,
          sort_order: nextOrder,
        };
        const updated = [...current, created].sort(
          (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
        );
        saveLocalTrainingSectionsFallback(updated);
        setTrainingSections(updated);
        showToast(`Added training section "${cleanLabel}"`);
        return created;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to add training section.');
      showToast(`Added training section "${data.section.label}"`);
      await fetchAll();
      return data.section;
    } catch (err) {
      showToast(err.message || 'Failed to add training section.', true);
      return null;
    } finally {
      setSavingTrainingSection(false);
    }
  };

  const handleUpdateTrainingSection = async (section, { label, sort_order = 0, eyebrow = '', description = '' }) => {
    const cleanLabel = String(label || '').trim();
    const cleanEyebrow = String(eyebrow || '').trim();
    const cleanDescription = String(description || '').trim();
    if (!cleanLabel) {
      showToast('Training section name is required.', true);
      return null;
    }
    setSavingTrainingSection(true);
    try {
      const targetId = section.id ?? 0;
      const res = await adminFetch(`/api/training/sections/${targetId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: cleanLabel,
          eyebrow: cleanEyebrow,
          description: cleanDescription,
          sort_order: Number(sort_order) || 0,
        }),
      });
      if (res.status === 404) {
        const current = loadLocalTrainingSectionsFallback();
        const slug = section.slug || section.value;
        if (
          current.some(
            (s) =>
              (s.id !== section.id && (s.slug || s.value) !== slug) &&
              (s.label || '').toLowerCase() === cleanLabel.toLowerCase()
          )
        ) {
          throw new Error(`Training section "${cleanLabel}" already exists.`);
        }
        const matchedExisting = current.some((s) => s.id === section.id || (s.slug || s.value) === slug);
        const nextSections = (
          matchedExisting
            ? current.map((s) =>
                s.id === section.id || (s.slug || s.value) === slug
                  ? {
                      ...s,
                      label: cleanLabel,
                      eyebrow: cleanEyebrow,
                      description: cleanDescription,
                      sort_order: Number(sort_order) || 0,
                    }
                  : s
              )
            : [
                ...current,
                {
                  id: current.reduce((max, s) => Math.max(max, Number(s.id) || 0), 0) + 1,
                  slug,
                  value: slug,
                  label: cleanLabel,
                  eyebrow: cleanEyebrow,
                  description: cleanDescription,
                  sort_order: Number(sort_order) || 0,
                },
              ]
        ).sort(
          (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
        );
        saveLocalTrainingSectionsFallback(nextSections);
        setTrainingSections(nextSections);
        showToast(`Updated training section to "${cleanLabel}"`);
        return { ...section, label: cleanLabel, eyebrow: cleanEyebrow, description: cleanDescription, sort_order: Number(sort_order) || 0 };
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to update training section.');
      showToast(`Updated training section to "${data.section.label}"`);
      await fetchAll();
      return data.section;
    } catch (err) {
      showToast(err.message || 'Failed to update training section.', true);
      return null;
    } finally {
      setSavingTrainingSection(false);
    }
  };

  // ==================== TRAINING COURSES HANDLERS ====================
  const openCreateCourseModal = () => {
    setEditingCourseId(null);
    const defaultCat =
      courseFilterCat !== 'all'
        ? courseFilterCat
        : trainingSectionOptions[0]?.value || 'dg-transport';
    const maxOrder = trainingCourses.reduce((max, c) => Math.max(max, Number(c.sort_order || 0)), 0);
    setCourseState({
      ...EMPTY_TRAINING_COURSE,
      category: defaultCat,
      sort_order: maxOrder + 1,
    });
    setCoursePdfMode('file');
    setCoursePdfFile(null);
    setCourseModalOpen(true);
  };

  const openEditCourseModal = (course) => {
    setEditingCourseId(course.id);
    setCourseState({
      title: course.title || '',
      category: normalizeTrainingCategory(course.category),
      badge_label: course.badge_label || 'COURSE SYLLABUS PDF',
      pdf_url: course.pdf_url || course.pdf || '',
      sort_order: Number(course.sort_order || 0),
    });
    setCoursePdfMode('file');
    setCoursePdfFile(null);
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    const cleanTitle = courseState.title.trim();
    const cleanCategory = normalizeTrainingCategory(courseState.category);
    const cleanBadge = (courseState.badge_label || 'COURSE SYLLABUS PDF').trim() || 'COURSE SYLLABUS PDF';
    const cleanPdfUrl = courseState.pdf_url.trim();
    if (!cleanTitle) {
      showToast('Course title is required.', true);
      return;
    }
    if (coursePdfMode === 'url' && !cleanPdfUrl) {
      showToast('Please provide a Course Syllabus PDF URL or saved path.', true);
      return;
    }
    if (coursePdfMode === 'file' && !coursePdfFile && !editingCourseId && !cleanPdfUrl) {
      showToast('Please select a PDF file to upload.', true);
      return;
    }
    if (coursePdfMode === 'file' && coursePdfFile) {
      const isPdf =
        coursePdfFile.type === 'application/pdf' ||
        /\.pdf$/i.test(coursePdfFile.name || '');
      if (!isPdf) {
        showToast('Please upload a valid PDF (.pdf) file.', true);
        return;
      }
      if (coursePdfFile.size > 1.5 * 1024 * 1024) {
        showToast('PDF file must be 1.5 MB or smaller.', true);
        return;
      }
    }

    setSavingCourse(true);
    try {
      const fd = new FormData();
      fd.append('title', cleanTitle);
      fd.append('category', cleanCategory);
      fd.append('badge_label', cleanBadge);
      fd.append('sort_order', String(Number(courseState.sort_order) || 0));
      if (coursePdfMode === 'file' && coursePdfFile) {
        fd.append('pdfFile', coursePdfFile);
      } else {
        fd.append('pdf_url', cleanPdfUrl);
      }

      const res = await adminFetch(
        editingCourseId ? `/api/training/courses/${editingCourseId}` : '/api/training/courses',
        { method: editingCourseId ? 'PUT' : 'POST', body: fd }
      );
      if (res.status === 404) {
        // Local storage fallback if API endpoint not deployed
        const existing = loadLocalTrainingCoursesFallback();
        if (editingCourseId) {
          const updatedList = existing
            .map((c) =>
              c.id === editingCourseId
                ? { ...c, title: cleanTitle, category: cleanCategory, badge_label: cleanBadge, pdf_url: cleanPdfUrl || c.pdf_url, sort_order: Number(courseState.sort_order) || c.sort_order }
                : c
            )
            .sort((a, b) => Number(b.id) - Number(a.id));
          saveLocalTrainingCoursesFallback(updatedList);
          setTrainingCourses(updatedList);
          showToast(`Updated "${cleanTitle}"`);
        } else {
          const nextId = existing.reduce((m, c) => Math.max(m, Number(c.id || 0)), 0) + 1;
          const created = {
            id: nextId,
            title: cleanTitle,
            category: cleanCategory,
            badge_label: cleanBadge,
            pdf_url: cleanPdfUrl,
            sort_order: Number(courseState.sort_order) || existing.length + 1,
          };
          const updatedList = [created, ...existing].sort((a, b) => Number(b.id) - Number(a.id));
          saveLocalTrainingCoursesFallback(updatedList);
          if (courseSearch) setCourseSearch('');
          if (courseFilterCat !== 'all' && courseFilterCat !== cleanCategory) setCourseFilterCat('all');
          setTrainingCourses(updatedList);
          showToast(`Added "${cleanTitle}"`);
        }
        setCourseModalOpen(false);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save training course.');
      if (!editingCourseId) {
        if (courseSearch) setCourseSearch('');
        if (courseFilterCat !== 'all' && courseFilterCat !== cleanCategory) setCourseFilterCat('all');
        if (data.course) {
          setTrainingCourses((prev) =>
            [data.course, ...prev.filter((c) => c.id !== data.course.id)].sort((a, b) => Number(b.id) - Number(a.id))
          );
        }
      }
      showToast(editingCourseId ? `Updated "${data.course.title}"` : `Added "${data.course.title}"`);
      setCourseModalOpen(false);
      await fetchAll();
    } catch (err) {
      showToast(err.message || 'Failed to save training course.', true);
    } finally {
      setSavingCourse(false);
    }
  };

  // ==================== UNIFIED DELETE HANDLER ====================
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { type, item } = deleteTarget;
      if (type === 'backup' && item.is_local) {
        const remaining = loadLocalSavedBackups().filter((b) => b.id !== item.id);
        saveLocalSavedBackups(remaining);
        setSavedBackups(remaining);
        showToast(`Deleted saved backup "${item.filename}"`);
        setDeleteTarget(null);
        return;
      }
      const endpoint =
        type === 'form'
          ? `/api/library/forms/${item.id}`
          : type === 'training'
            ? `/api/training/courses/${item.id}`
            : type === 'training-section'
              ? `/api/training/sections/${item.id}`
              : type === 'post'
              ? `/api/blog/posts/${item.id}`
              : type === 'client'
                ? `/api/clients/${item.id}`
                : type === 'industry'
                  ? `/api/client-industries/${item.id}`
                  : type === 'inquiry'
                    ? `/api/inquiries/hazdox/${item.id}`
                    : type === 'backup'
                      ? `/api/database/backups/${item.id}`
                      : `/api/users/${item.id}`;
      const res = await adminFetch(endpoint, { method: 'DELETE' });
      if (type === 'training' && res.status === 404) {
        const remaining = loadLocalTrainingCoursesFallback()
          .filter((c) => c.id !== item.id)
          .sort((a, b) => Number(b.id) - Number(a.id));
        saveLocalTrainingCoursesFallback(remaining);
        setTrainingCourses(remaining);
        showToast(`Deleted training course "${item.title}"`);
        setDeleteTarget(null);
        return;
      }
      if (type === 'training-section' && res.status === 404) {
        const slug = item.slug || item.value;
        const remainingSections = loadLocalTrainingSectionsFallback().filter(
          (s) => s.id !== item.id && (s.slug || s.value) !== slug
        );
        const remainingCourses = trainingCourses.filter((c) => c.category !== slug);
        saveLocalTrainingSectionsFallback(remainingSections);
        saveLocalTrainingCoursesFallback(remainingCourses);
        setTrainingSections(remainingSections);
        setTrainingCourses(remainingCourses);
        if (courseFilterCat === slug) setCourseFilterCat('all');
        showToast(`Deleted training section "${item.label}"`);
        setDeleteTarget(null);
        return;
      }
      if (type === 'client' && res.status === 404) {
        const remaining = loadLocalClientsFallback().filter((c) => c.id !== item.id);
        saveLocalClientsFallback(remaining);
        setClients(remaining);
        showToast(`Deleted client "${item.name}"`);
        setDeleteTarget(null);
        return;
      }
      if (type === 'industry' && res.status === 404) {
        const slug = item.slug || item.value;
        const remainingInds = loadLocalIndustriesFallback().filter((i) => i.id !== item.id && (i.slug || i.value) !== slug);
        const remainingCls = loadLocalClientsFallback().filter((c) => c.sector_id !== slug);
        saveLocalIndustriesFallback(remainingInds);
        saveLocalClientsFallback(remainingCls);
        setClientIndustries(remainingInds);
        setClients(remainingCls);
        if (clientFilterSector === slug) setClientFilterSector('all');
        showToast(`Deleted industry "${item.label || item.sector}"`);
        setDeleteTarget(null);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed.');
      showToast(
        type === 'form'
          ? `Deleted "${item.title}"`
          : type === 'training'
            ? `Deleted training course "${item.title}"`
            : type === 'training-section'
              ? `Deleted training section "${item.label}"`
              : type === 'post'
            ? `Deleted blog post "${item.title}"`
            : type === 'client'
              ? `Deleted client "${item.name}"`
              : type === 'industry'
                ? `Deleted industry "${item.label || item.sector}"`
                : type === 'inquiry'
                  ? `Deleted HazDox inquiry from "${item.full_name}"`
                  : type === 'backup'
                    ? `Deleted saved backup "${item.filename}"`
                    : `Deleted user "${item.full_name}"`
      );
      if (type === 'industry' && clientFilterSector === (item.slug || item.value)) {
        setClientFilterSector('all');
      }
      if (type === 'training-section' && courseFilterCat === (item.slug || item.value)) {
        setCourseFilterCat('all');
      }
      if (type === 'inquiry' && selectedInquiry?.id === item.id) setSelectedInquiry(null);
      if (type === 'backup') {
        setSavedBackups((prev) => prev.filter((b) => b.id !== item.id));
        if (Number.isFinite(Number(data.dbSizeBytes))) {
          setDbSizeBytes(Number(data.dbSizeBytes));
        }
        setDeleteTarget(null);
        return;
      }
      setDeleteTarget(null);
      await fetchAll();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setDeleting(false);
    }
  };

  // ==================== DERIVED ANALYTICS & FILTERS ====================
  const libraryCategories = useMemo(
    () => mergeCategories(CATEGORY_OPTIONS, rawLibraryCategories, forms),
    [rawLibraryCategories, forms]
  );

  const blogCategories = useMemo(
    () => mergeCategories(BLOG_CATEGORY_OPTIONS, rawBlogCategories, posts),
    [rawBlogCategories, posts]
  );

  const libraryCategoryLabelMap = useMemo(
    () => Object.fromEntries(libraryCategories.map((c) => [c.value, c.label])),
    [libraryCategories]
  );

  const blogCategoryLabelMap = useMemo(
    () => Object.fromEntries(blogCategories.map((c) => [c.value, c.label])),
    [blogCategories]
  );

  const categoryStats = useMemo(
    () => libraryCategories.map((c) => ({ ...c, count: forms.filter((f) => f.category === c.value).length })),
    [libraryCategories, forms]
  );

  const scopedForms = useMemo(() => forms.filter((f) => isWithinRange(f, rangePill)), [forms, rangePill]);
  const scopedPosts = useMemo(() => posts.filter((p) => isWithinRange(p, rangePill)), [posts, rangePill]);
  const scopedClients = useMemo(() => clients.filter((c) => isWithinRange(c, rangePill)), [clients, rangePill]);
  const scopedUsers = useMemo(() => users.filter((u) => isWithinRange(u, rangePill)), [users, rangePill]);
  const scopedInquiries = useMemo(
    () => inquiries.filter((i) => isWithinRange(i, rangePill)),
    [inquiries, rangePill]
  );

  const dashboardCategoryStats = useMemo(
    () => libraryCategories.map((c) => ({ ...c, count: scopedForms.filter((f) => f.category === c.value).length })),
    [libraryCategories, scopedForms]
  );

  const dashboardChartData = useMemo(
    () => buildFormsChartData(scopedForms, rangePill, libraryCategories),
    [scopedForms, rangePill, libraryCategories]
  );

  const dashboardRankedCategories = useMemo(
    () => [...dashboardCategoryStats].sort((a, b) => b.count - a.count),
    [dashboardCategoryStats]
  );

  const dashboardRoleStats = useMemo(() => {
    const total = Math.max(1, scopedUsers.length);
    return ['Admin', 'Editor', 'Viewer'].map((role) => {
      const count = scopedUsers.filter((u) => u.role === role).length;
      return { role, count, pct: scopedUsers.length ? Math.round((count / total) * 100) : 0 };
    });
  }, [scopedUsers]);

  const dashboardActiveUsersCount = useMemo(
    () => scopedUsers.filter((u) => u.status === 'Active').length,
    [scopedUsers]
  );
  const dashboardNewInquiriesCount = useMemo(
    () => scopedInquiries.filter((i) => i.status === 'New').length,
    [scopedInquiries]
  );

  const filteredForms = useMemo(() => {
    const q = formSearch.trim().toLowerCase();
    return forms.filter((item) => {
      const catOk = formFilterCat === 'all' || item.category === formFilterCat;
      const qOk = !q || item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [forms, formFilterCat, formSearch]);

  const trainingSectionOptions = useMemo(() => {
    const base =
      trainingSections !== null
        ? trainingSections.map((sec) => ({
            id: sec.id,
            slug: sec.slug || sec.value,
            value: sec.slug || sec.value,
            label: sec.label,
            eyebrow: sec.eyebrow || '',
            description: sec.description || '',
            sort_order: Number(sec.sort_order ?? 0),
          }))
        : DEFAULT_TRAINING_SECTIONS.map((sec) => ({ ...sec }));
    const map = new Map(base.map((s) => [s.value, s]));
    trainingCourses.forEach((c) => {
      if (c?.category && !map.has(c.category)) {
        map.set(c.category, {
          id: null,
          slug: c.category,
          value: c.category,
          label: prettifyTrainingSectionSlug(c.category),
          eyebrow: '',
          description: '',
          sort_order: 999,
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
    );
  }, [trainingSections, trainingCourses]);

  const trainingSectionLabelMap = useMemo(
    () => Object.fromEntries(trainingSectionOptions.map((s) => [s.value, s.label])),
    [trainingSectionOptions]
  );

  const filteredTrainingCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return trainingCourses.filter((c) => {
      const catOk = courseFilterCat === 'all' || c.category === courseFilterCat;
      const qOk =
        !q ||
        (c.title || '').toLowerCase().includes(q) ||
        (c.badge_label || '').toLowerCase().includes(q) ||
        (c.pdf_url || c.pdf || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [trainingCourses, courseFilterCat, courseSearch]);

  const filteredPosts = useMemo(() => {
    const q = postSearch.trim().toLowerCase();
    return posts.filter((p) => {
      const catOk = postFilterCat === 'all' || p.category === postFilterCat;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        (p.excerpt || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [posts, postFilterCat, postSearch]);

  const clientSectorOptions = useMemo(() => {
    const base =
      clientIndustries !== null
        ? clientIndustries.map((ind) => ({
            id: ind.id,
            slug: ind.slug || ind.value,
            value: ind.slug || ind.value,
            label: ind.label || ind.sector,
            sort_order: Number(ind.sort_order ?? 0),
          }))
        : CLIENT_SECTOR_OPTIONS.map((s, idx) => ({
            id: idx + 1,
            slug: s.value,
            value: s.value,
            label: s.label,
            sort_order: idx + 1,
          }));
    const map = new Map(base.map((s) => [s.value, s]));
    clients.forEach((c) => {
      if (c?.sector_id && !map.has(c.sector_id)) {
        map.set(c.sector_id, {
          id: null,
          slug: c.sector_id,
          value: c.sector_id,
          label: c.sector_label || prettifyCategorySlug(c.sector_id),
          sort_order: 999,
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => Number(b.id ?? 0) - Number(a.id ?? 0) || a.label.localeCompare(b.label)
    );
  }, [clientIndustries, clients]);

  const clientSectorStats = useMemo(
    () =>
      clientSectorOptions.map((sec) => ({
        ...sec,
        count: clients.filter((c) => c.sector_id === sec.value).length,
      })),
    [clientSectorOptions, clients]
  );

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    return clients.filter((c) => {
      const secOk = clientFilterSector === 'all' || c.sector_id === clientFilterSector;
      const qOk =
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.sector_label || '').toLowerCase().includes(q) ||
        (c.website_url || '').toLowerCase().includes(q);
      return secOk && qOk;
    });
  }, [clients, clientFilterSector, clientSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const roleOk = userRoleFilter === 'all' || u.role === userRoleFilter;
      const qOk =
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      return roleOk && qOk;
    });
  }, [users, userRoleFilter, userSearch]);

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    return inquiries.filter((inq) => {
      const typeOk = inquiryTypeFilter === 'all' || (inq.inquiry_type || 'hazdox') === inquiryTypeFilter;
      const stOk = inquiryStatusFilter === 'all' || inq.status === inquiryStatusFilter;
      const qOk =
        !q ||
        inq.full_name.toLowerCase().includes(q) ||
        inq.sender_email.toLowerCase().includes(q) ||
        (inq.message || '').toLowerCase().includes(q) ||
        (inq.product_tier || '').toLowerCase().includes(q);
      return typeOk && stOk && qOk;
    });
  }, [inquiries, inquiryTypeFilter, inquiryStatusFilter, inquirySearch]);

  if (!currentUser) {
    return (
      <AdminAuthView
        authView={authView}
        loginUser={loginUser}
        setLoginUser={setLoginUser}
        loginPass={loginPass}
        setLoginPass={setLoginPass}
        showLoginPass={showLoginPass}
        setShowLoginPass={setShowLoginPass}
        rememberMe={rememberMe}
        setRememberMe={setRememberMe}
        loginSuccess={loginSuccess}
        loginErr={loginErr}
        loggingIn={loggingIn}
        handleLogin={handleLogin}
        openForgotPassword={openForgotPassword}
        backToLogin={backToLogin}
        forgotStep={forgotStep}
        setForgotStep={setForgotStep}
        forgotId={forgotId}
        setForgotId={setForgotId}
        forgotCode={forgotCode}
        setForgotCode={setForgotCode}
        forgotNewPass={forgotNewPass}
        setForgotNewPass={setForgotNewPass}
        forgotConfirmPass={forgotConfirmPass}
        setForgotConfirmPass={setForgotConfirmPass}
        showForgotPass={showForgotPass}
        setShowForgotPass={setShowForgotPass}
        forgotLoading={forgotLoading}
        forgotErr={forgotErr}
        setForgotErr={setForgotErr}
        forgotInfo={forgotInfo}
        handleRequestResetCode={handleRequestResetCode}
        handleVerifyResetCode={handleVerifyResetCode}
        handleResetPasswordSubmit={handleResetPasswordSubmit}
      />
    );
  }

  return (
    <div className="adm-shell">
      {mobileNavOpen && (
        <div
          className="adm-mobile-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileNavOpen={mobileNavOpen}
        setMobileNavOpen={setMobileNavOpen}
        formsCount={forms.length}
        trainingCoursesCount={trainingCourses.length}
        postsCount={posts.length}
        clientsCount={clients.length}
        inquiriesCount={inquiries.length}
        usersCount={users.length}
        currentUser={currentUser}
        handleLogout={() => setLogoutModalOpen(true)}
        loggingOut={loggingOut}
      />

      <div className="adm-workspace">
        <AdminHeader
          activeTab={activeTab}
          theme={theme}
          toggleTheme={toggleTheme}
          mobileNavOpen={mobileNavOpen}
          onToggleMobileNav={() => setMobileNavOpen((v) => !v)}
        />

        <AdminToast toast={toast} onDismiss={dismissToast} />

        <div className="adm-main">
          {activeTab === 'dashboard' && (
            <DashboardOverviewTab
              canCreate={canCreate}
              clients={scopedClients}
              industriesCount={clientSectorOptions.length}
              forms={scopedForms}
              posts={scopedPosts}
              inquiries={scopedInquiries}
              users={scopedUsers}
              rangePill={rangePill}
              setRangePill={setRangePill}
              activeUsersCount={dashboardActiveUsersCount}
              newInquiriesCount={dashboardNewInquiriesCount}
              chartData={dashboardChartData}
              rankedCategories={dashboardRankedCategories}
              categoryLabelMap={libraryCategoryLabelMap}
              roleStats={dashboardRoleStats}
              onOpenCreateFormModal={openCreateFormModal}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'library' && (
            <LibraryFormsTab
              isAdmin={isAdmin}
              canCreate={canCreate}
              canEdit={canEdit}
              canDelete={canDelete}
              forms={forms}
              filteredForms={filteredForms}
              categoryStats={categoryStats}
              categoryLabelMap={libraryCategoryLabelMap}
              formFilterCat={formFilterCat}
              setFormFilterCat={setFormFilterCat}
              formSearch={formSearch}
              setFormSearch={setFormSearch}
              loading={loading}
              backingUpDb={backingUpDb}
              onOpenCreateForm={openCreateFormModal}
              onOpenCategories={() => setCategoryModalScope('library')}
              onViewForm={setSelectedForm}
              onOpenEditForm={openEditFormModal}
              onDeleteForm={(item) => setDeleteTarget({ type: 'form', item })}
              onBackupDatabase={handleBackupDatabase}
              onRefresh={fetchAll}
            />
          )}

          {activeTab === 'training' && (
            <TrainingCoursesTab
              canCreate={canCreate}
              canEdit={canEdit}
              canDelete={canDelete}
              courses={trainingCourses}
              filteredCourses={filteredTrainingCourses}
              sections={trainingSectionOptions}
              sectionLabelMap={trainingSectionLabelMap}
              courseFilterCat={courseFilterCat}
              setCourseFilterCat={setCourseFilterCat}
              courseSearch={courseSearch}
              setCourseSearch={setCourseSearch}
              loading={loading}
              onOpenCreateCourse={openCreateCourseModal}
              onOpenSections={() => setTrainingSectionModalOpen(true)}
              onViewCourse={setSelectedCourse}
              onOpenEditCourse={openEditCourseModal}
              onDeleteCourse={(item) => setDeleteTarget({ type: 'training', item })}
              onRefresh={fetchAll}
            />
          )}

          {activeTab === 'blog' && (
            <BlogPostsTab
              isAdmin={isAdmin}
              canCreate={canCreate}
              canEdit={canEdit}
              canDelete={canDelete}
              posts={posts}
              filteredPosts={filteredPosts}
              categories={blogCategories}
              categoryLabelMap={blogCategoryLabelMap}
              postFilterCat={postFilterCat}
              setPostFilterCat={setPostFilterCat}
              postSearch={postSearch}
              setPostSearch={setPostSearch}
              loading={loading}
              backingUpDb={backingUpDb}
              onOpenCreatePost={openCreatePostModal}
              onOpenCategories={() => setCategoryModalScope('blog')}
              onViewPost={setSelectedPost}
              onOpenEditPost={openEditPostModal}
              onDeletePost={(item) => setDeleteTarget({ type: 'post', item })}
              onBackupDatabase={handleBackupDatabase}
              onRefresh={fetchAll}
            />
          )}

          {activeTab === 'clients' && (
            <ClientsTab
              isAdmin={isAdmin}
              canCreate={canCreate}
              canEdit={canEdit}
              canDelete={canDelete}
              clients={clients}
              filteredClients={filteredClients}
              sectorStats={clientSectorStats}
              clientFilterSector={clientFilterSector}
              setClientFilterSector={setClientFilterSector}
              clientSearch={clientSearch}
              setClientSearch={setClientSearch}
              loading={loading}
              backingUpDb={backingUpDb}
              onOpenCreateClient={openCreateClientModal}
              onOpenIndustries={() => setIndustryModalOpen(true)}
              onOpenEditClient={openEditClientModal}
              onDeleteClient={(item) => setDeleteTarget({ type: 'client', item })}
              onBackupDatabase={handleBackupDatabase}
              onRefresh={fetchAll}
            />
          )}

          {activeTab === 'users' && (
            <UsersTab
              isAdmin={isAdmin}
              users={users}
              filteredUsers={filteredUsers}
              userRoleFilter={userRoleFilter}
              setUserRoleFilter={setUserRoleFilter}
              userSearch={userSearch}
              setUserSearch={setUserSearch}
              onOpenCreateUser={openCreateUserModal}
              onOpenEditUser={openEditUserModal}
              onDeleteUser={(item) => setDeleteTarget({ type: 'user', item })}
            />
          )}

          {activeTab === 'inquiries' && (
            <InquiriesTab
              isAdmin={isAdmin}
              canEdit={canEdit}
              canDelete={canDelete}
              inquiries={inquiries}
              filteredInquiries={filteredInquiries}
              emailSettings={emailSettings}
              inquiryTypeFilter={inquiryTypeFilter}
              setInquiryTypeFilter={setInquiryTypeFilter}
              inquiryStatusFilter={inquiryStatusFilter}
              setInquiryStatusFilter={setInquiryStatusFilter}
              inquirySearch={inquirySearch}
              setInquirySearch={setInquirySearch}
              loading={loading}
              onOpenSettings={() => setActiveTab('settings')}
              onRefresh={fetchAll}
              onUpdateStatus={handleUpdateInquiryStatus}
              onSelectInquiry={setSelectedInquiry}
              onDeleteInquiry={(item) => setDeleteTarget({ type: 'inquiry', item })}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              isAdmin={isAdmin}
              emailSettings={emailSettings}
              setEmailSettings={setEmailSettings}
              clientsCount={clients.length}
              industriesCount={clientSectorOptions.length}
              formsCount={forms.length}
              postsCount={posts.length}
              inquiriesCount={inquiries.length}
              usersCount={users.length}
              dbSizeBytes={dbSizeBytes}
              savedBackups={savedBackups}
              loadingBackups={loadingBackups}
              savingBackup={savingBackup}
              downloadingBackupId={downloadingBackupId}
              restoringDb={restoringDb}
              savingEmailSettings={savingEmailSettings}
              testingEmail={testingEmail}
              backingUpDb={backingUpDb}
              backingUpClients={backingUpClients}
              onSaveEmailSettings={handleSaveEmailSettings}
              onApplyGmailSmtpPreset={applyGmailSmtpPreset}
              onSendTestEmail={handleSendTestEmail}
              onBackupDatabase={handleBackupDatabase}
              onBackupClients={handleBackupClients}
              onSaveBackupNow={handleSaveBackupNow}
              onDownloadSavedBackup={handleDownloadSavedBackup}
              onRestoreSavedBackup={(backup) => setRestoreTarget({ mode: 'saved', backup })}
              onRestoreFromFile={handleSelectRestoreFile}
              onDeleteSavedBackup={(backup) => setDeleteTarget({ type: 'backup', item: backup })}
              onViewInquiries={() => setActiveTab('inquiries')}
            />
          )}
        </div>
      </div>

      <LibraryFormModal
        open={formModalOpen}
        editingFormId={editingFormId}
        formState={formState}
        setFormState={setFormState}
        categories={libraryCategories}
        savingCategory={savingCategory}
        onAddCategory={canCreate ? handleAddCategory : undefined}
        imgMode={imgMode}
        setImgMode={setImgMode}
        pdfMode={pdfMode}
        setPdfMode={setPdfMode}
        setImageFile={setImageFile}
        setPdfFile={setPdfFile}
        savingForm={savingForm}
        onClose={() => setFormModalOpen(false)}
        onSubmit={handleSaveForm}
      />

      <UserModal
        open={userModalOpen}
        editingUserId={editingUserId}
        userState={userState}
        setUserState={setUserState}
        savingUser={savingUser}
        onClose={() => setUserModalOpen(false)}
        onSubmit={handleSaveUser}
      />

      <BlogPostModal
        open={postModalOpen}
        editingPostId={editingPostId}
        postState={postState}
        setPostState={setPostState}
        categories={blogCategories}
        savingCategory={savingCategory}
        onAddCategory={canCreate ? handleAddCategory : undefined}
        postImgMode={postImgMode}
        setPostImgMode={setPostImgMode}
        setPostImageFile={setPostImageFile}
        savingPost={savingPost}
        onClose={() => setPostModalOpen(false)}
        onSubmit={handleSavePost}
      />

      <TrainingCourseModal
        open={courseModalOpen}
        editingCourseId={editingCourseId}
        courseState={courseState}
        setCourseState={setCourseState}
        sections={trainingSectionOptions}
        pdfMode={coursePdfMode}
        setPdfMode={setCoursePdfMode}
        pdfFile={coursePdfFile}
        setPdfFile={setCoursePdfFile}
        savingCourse={savingCourse}
        onClose={() => setCourseModalOpen(false)}
        onSubmit={handleSaveCourse}
      />

      <TrainingSectionManagerModal
        open={trainingSectionModalOpen}
        sections={trainingSectionOptions}
        countsBySection={Object.fromEntries(
          trainingSectionOptions.map((s) => [
            s.value,
            trainingCourses.filter((c) => c.category === s.value).length,
          ])
        )}
        canCreate={canCreate}
        canEdit={canEdit}
        canDelete={canDelete}
        savingSection={savingTrainingSection}
        onClose={() => setTrainingSectionModalOpen(false)}
        onAddSection={handleAddTrainingSection}
        onUpdateSection={handleUpdateTrainingSection}
        onDeleteSection={(sec) => setDeleteTarget({ type: 'training-section', item: sec })}
      />

      <TrainingCourseDetailModal
        selectedCourse={selectedCourse}
        sectionLabelMap={trainingSectionLabelMap}
        canEdit={canEdit}
        onClose={() => setSelectedCourse(null)}
        onEdit={(course) => {
          setSelectedCourse(null);
          openEditCourseModal(course);
        }}
      />

      <ClientModal
        open={clientModalOpen}
        editingClientId={editingClientId}
        clientState={clientState}
        setClientState={setClientState}
        sectorOptions={clientSectorOptions}
        savingClient={savingClient}
        onClose={() => setClientModalOpen(false)}
        onSubmit={handleSaveClient}
      />

      <IndustryManagerModal
        open={industryModalOpen}
        industries={clientSectorOptions}
        countsByIndustry={Object.fromEntries(clientSectorStats.map((s) => [s.value, s.count]))}
        canCreate={canCreate}
        canEdit={canEdit}
        canDelete={canDelete}
        savingIndustry={savingIndustry}
        onClose={() => setIndustryModalOpen(false)}
        onAddIndustry={handleAddIndustry}
        onUpdateIndustry={handleUpdateIndustry}
        onDeleteIndustry={(ind) => setDeleteTarget({ type: 'industry', item: ind })}
      />

      <LibraryFormDetailModal
        selectedForm={selectedForm}
        categoryLabelMap={libraryCategoryLabelMap}
        canEdit={canEdit}
        onClose={() => setSelectedForm(null)}
        onEdit={(item) => {
          setSelectedForm(null);
          openEditFormModal(item);
        }}
      />

      <BlogPostDetailModal
        selectedPost={selectedPost}
        categoryLabelMap={blogCategoryLabelMap}
        canEdit={canEdit}
        onClose={() => setSelectedPost(null)}
        onEdit={(post) => {
          setSelectedPost(null);
          openEditPostModal(post);
        }}
      />

      <CategoryManagerModal
        scope={categoryModalScope}
        categories={categoryModalScope === 'blog' ? blogCategories : libraryCategories}
        countsByCategory={
          categoryModalScope === 'blog'
            ? Object.fromEntries(blogCategories.map((c) => [c.value, posts.filter((p) => p.category === c.value).length]))
            : Object.fromEntries(libraryCategories.map((c) => [c.value, forms.filter((f) => f.category === c.value).length]))
        }
        canCreate={canCreate}
        canDelete={canDelete}
        savingCategory={savingCategory}
        onClose={() => setCategoryModalScope(null)}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <InquiryDetailModal
        selectedInquiry={selectedInquiry}
        canEdit={canEdit}
        onClose={() => setSelectedInquiry(null)}
        onUpdateStatus={handleUpdateInquiryStatus}
      />

      <DeleteConfirmModal
        deleteTarget={deleteTarget}
        deleting={deleting}
        trainingSectionLabelMap={trainingSectionLabelMap}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <RestoreConfirmModal
        restoreTarget={restoreTarget}
        restoring={restoringDb}
        onClose={() => setRestoreTarget(null)}
        onConfirm={handleConfirmRestore}
      />

      <LogoutConfirmModal
        open={logoutModalOpen}
        currentUser={currentUser}
        loggingOut={loggingOut}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}
