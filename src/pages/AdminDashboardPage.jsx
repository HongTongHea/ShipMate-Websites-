import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { IMAGES } from '../data/shipmateData';
import { ArrowIcon, ExternalIcon, MoonIcon, SearchIcon, SunIcon } from '../components/Icons';
import RichTextEditor from '../components/RichTextEditor';
import useDocumentTitle from '../hooks/useDocumentTitle';
import {
  clearAdminSession,
  getAdminAuthHeaders,
  getAdminToken,
  getRememberedPreference,
  getStoredAdminUser,
  saveAdminSession,
  updateStoredAdminUser,
} from '../utils/adminAuth';
import { apiUrl } from '../utils/api';
import '../styles/admin.css';

const CATEGORY_OPTIONS = [
  { value: 'ground', label: 'Ground / 49 CFR', short: 'Ground' },
  { value: 'air', label: 'Air / IATA', short: 'Air' },
  { value: 'ocean', label: 'Ocean / IMO', short: 'Ocean' },
  { value: 'multimodal', label: 'Multimodal / DOD', short: 'Multi' },
  { value: 'international', label: 'International & Customs', short: 'Intl' },
  { value: 'waste', label: 'Waste Manifests', short: 'Waste' },
];

const CATEGORY_LABEL_MAP = Object.fromEntries(CATEGORY_OPTIONS.map((c) => [c.value, c.label]));

const BLOG_CATEGORY_OPTIONS = [
  { value: 'regulations', label: 'Regulations' },
  { value: 'accident-history', label: 'Accident History' },
  { value: 'e-learning', label: 'E-Learning' },
  { value: 'covid-19', label: 'Covid-19' },
  { value: 'company-values', label: 'Company Values' },
];

const BLOG_CAT_MAP = Object.fromEntries(BLOG_CATEGORY_OPTIONS.map((c) => [c.value, c.label]));

const EMPTY_FORM = {
  title: '',
  category: 'ground',
  meta: '',
  image_url: '',
  pdf_url: '',
  sort_order: 0,
};

const EMPTY_POST = {
  title: '',
  author: 'Steve Hunt',
  published_date: '',
  category: 'regulations',
  read_time: '4 min read',
  image_url: '',
  source_url: '',
  excerpt: '',
  content_text: '',
};

const EMPTY_USER = {
  full_name: '',
  username: '',
  email: '',
  password: '',
  role: 'Editor',
  status: 'Active',
};

const ACTIVE_TAB_LABELS = {
  dashboard: 'Dashboard',
  library: 'Library Forms',
  blog: 'Blog Posts',
  inquiries: 'Email Inquiries',
  users: 'Users',
  settings: 'Settings',
};

function getInitials(name = 'AD') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function formatDate(iso) {
  if (!iso) return 'Never';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return String(iso);
  }
}

/* Smooth SVG Curve Area Chart */
function CategoryCurveChart({ data }) {
  const width = 680;
  const height = 225;
  const padL = 36;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(8, ...data.map((d) => d.count));

  const points = data.map((d, i) => {
    const x = padL + (i / Math.max(1, data.length - 1)) * plotW;
    const y = padT + plotH - (d.count / maxVal) * plotH;
    return { ...d, x, y };
  });

  let linePath = '';
  points.forEach((p, i) => {
    if (i === 0) {
      linePath += `M ${p.x} ${p.y}`;
    } else {
      const prev = points[i - 1];
      const cx = (prev.x + p.x) / 2;
      linePath += ` C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
    }
  });

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padT + plotH} L ${points[0].x} ${padT + plotH} Z`
      : '';

  const ticks = [0, Math.round(maxVal * 0.33), Math.round(maxVal * 0.66), maxVal];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Library forms distribution chart">
      <defs>
        <linearGradient id="admAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0E7A3E" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#0E7A3E" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {ticks.map((t) => {
        const y = padT + plotH - (t / maxVal) * plotH;
        return (
          <g key={t}>
            <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--border-subtle)" strokeDasharray="3 4" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)" fontFamily="var(--font-mono)">
              {t}
            </text>
          </g>
        );
      })}

      <path d={areaPath} fill="url(#admAreaGrad)" />
      <path d={linePath} fill="none" stroke="#0E7A3E" strokeWidth="2.8" strokeLinecap="round" />

      {points.map((p) => (
        <g key={p.value}>
          <circle cx={p.x} cy={p.y} r="5" fill="#FFFFFF" stroke="#0E7A3E" strokeWidth="2.5" />
          <text x={p.x} y={p.y - 11} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-heading)" fontFamily="var(--font-mono)">
            {p.count}
          </text>
          <text x={p.x} y={height - 10} textAnchor="middle" fontSize="11" fill="var(--text-muted)">
            {p.short}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function AdminDashboardPage() {
  useDocumentTitle('Admin Portal — ShipMate CMS');
  const { theme, toggleTheme } = useTheme();

  const [currentUser, setCurrentUser] = useState(() => getStoredAdminUser());
  const [rememberMe, setRememberMe] = useState(() => getRememberedPreference().remember);
  const [loginUser, setLoginUser] = useState(() => getRememberedPreference().username || '');
  const [loginPass, setLoginPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [loginSuccess, setLoginSuccess] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Forgot Password & Gmail 6-Digit Verification Flow State
  const [authView, setAuthView] = useState('login'); // 'login' | 'forgot'
  const [forgotStep, setForgotStep] = useState(1); // 1: email/user, 2: verify 6-digit code, 3: new password
  const [forgotId, setForgotId] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirmPass, setForgotConfirmPass] = useState('');
  const [showForgotPass, setShowForgotPass] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotErr, setForgotErr] = useState('');
  const [forgotInfo, setForgotInfo] = useState(null); // { masked_email, delivery_status, sent_via_api, gmail_inbox_url, gmail_send_url, local_preview_code }

  const [activeTab, setActiveTab] = useState('dashboard');
  const [rangePill, setRangePill] = useState('30d');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [health, setHealth] = useState(null);
  const [forms, setForms] = useState([]);
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  // HazDox & Kit Inquiries Inbox & Email API Settings State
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

  // Library Forms Filter + Modal State
  const [formFilterCat, setFormFilterCat] = useState('all');
  const [formSearch, setFormSearch] = useState('');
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
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [postState, setPostState] = useState(EMPTY_POST);
  const [postImgMode, setPostImgMode] = useState('url');
  const [postImageFile, setPostImageFile] = useState(null);
  const [savingPost, setSavingPost] = useState(false);

  // Users Filter + Modal State
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userState, setUserState] = useState(EMPTY_USER);
  const [savingUser, setSavingUser] = useState(false);

  // Shared Delete Confirmation Modal State ({ type: 'form' | 'post' | 'user', item })
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const anyModalOpen = formModalOpen || postModalOpen || userModalOpen || Boolean(selectedInquiry) || Boolean(deleteTarget);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setFormModalOpen(false);
        setPostModalOpen(false);
        setUserModalOpen(false);
        setSelectedInquiry(null);
        setDeleteTarget(null);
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

  // Validate stored auth token against MySQL on initial page load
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
      const [hRes, fRes, bRes, uRes, iRes, eRes] = await Promise.all([
        fetch(apiUrl('/api/health')).then((r) => r.json()).catch(() => ({ ok: false, error: 'API server offline' })),
        fetch(apiUrl('/api/library/forms')).then((r) => r.json()).catch(() => ({ ok: false, forms: [] })),
        fetch(apiUrl('/api/blog/posts')).then((r) => r.json()).catch(() => ({ ok: false, posts: [] })),
        adminFetch('/api/users').then((r) => r.json()).catch(() => ({ ok: false, users: [] })),
        adminFetch('/api/inquiries/hazdox').then((r) => r.json()).catch(() => ({ ok: false, inquiries: [] })),
        adminFetch('/api/settings/email').then((r) => r.json()).catch(() => ({ ok: false })),
      ]);
      setHealth(hRes);
      if (fRes.ok && Array.isArray(fRes.forms)) setForms(fRes.forms);
      if (bRes.ok && Array.isArray(bRes.posts)) setPosts(bRes.posts);
      if (uRes.ok && Array.isArray(uRes.users)) setUsers(uRes.users);
      if (iRes.ok && Array.isArray(iRes.inquiries)) setInquiries(iRes.inquiries);
      if (eRes.ok && eRes.settings) {
        setEmailSettings((prev) => ({ ...prev, ...eRes.settings }));
      }
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    if (currentUser) fetchAll();
  }, [currentUser, fetchAll]);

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
      setCurrentUser(null);
      setLoginUser('');
      setLoginPass('');
      setShowLoginPass(false);
      setRememberMe(false);
      setLoginErr('');
      setLoginSuccess('');
      setAuthView('login');
      setLoggingOut(false);
    }
  };

  // ==================== FORGOT PASSWORD & GMAIL VERIFICATION HANDLERS ====================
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

  // ==================== LIBRARY FORM MODAL HANDLERS ====================
  const openCreateFormModal = () => {
    setEditingFormId(null);
    setFormState({ ...EMPTY_FORM, sort_order: forms.length + 1 });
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
      showToast(
        editingFormId
          ? `Updated "${data.form.title}"`
          : `Added "${data.form.title}"`
      );
      setFormModalOpen(false);
      await fetchAll();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSavingForm(false);
    }
  };

  const buildLocalBackupSql = () => {
    const esc = (val) => {
      if (val === null || val === undefined) return 'NULL';
      if (typeof val === 'boolean') return val ? '1' : '0';
      if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
      const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
      return `'${str.replace(/'/g, "''")}'`;
    };
    const now = new Date();
    const lines = [
      '-- ============================================================================',
      '-- ShipMate, Inc. Database Backup (shipmate_db)',
      `-- Generated at: ${now.toISOString()}`,
      '-- ============================================================================',
      '',
    ];

    lines.push(`-- Table: library_forms (${forms.length} rows)`);
    forms.forEach((f) => {
      lines.push(
        `INSERT INTO library_forms (id, title, category, meta, image_url, pdf_url, sort_order) VALUES (${esc(f.id)}, ${esc(f.title)}, ${esc(f.category)}, ${esc(f.meta)}, ${esc(f.image_url || f.src || '')}, ${esc(f.pdf_url || f.pdf || '')}, ${esc(f.sort_order ?? 0)});`
      );
    });
    lines.push('');

    lines.push(`-- Table: blog_posts (${posts.length} rows)`);
    posts.forEach((p) => {
      lines.push(
        `INSERT INTO blog_posts (id, slug, title, published_date, author, category, category_label, read_time, image_url, source_url, excerpt, blocks_json) VALUES (${esc(p.id)}, ${esc(p.slug || '')}, ${esc(p.title)}, ${esc(p.published_date || p.date || '')}, ${esc(p.author || '')}, ${esc(p.category || 'regulations')}, ${esc(p.categoryLabel || p.category_label || '')}, ${esc(p.readTime || p.read_time || '4 min read')}, ${esc(p.image_url || p.img || '')}, ${esc(p.sourceUrl || p.source_url || '')}, ${esc(p.excerpt || '')}, ${esc(p.blocks ? JSON.stringify(p.blocks) : p.blocks_json || '[]')});`
      );
    });
    lines.push('');

    lines.push(`-- Table: admin_users (${users.length} rows)`);
    users.forEach((u) => {
      lines.push(
        `INSERT INTO admin_users (id, full_name, username, email, role, status) VALUES (${esc(u.id)}, ${esc(u.full_name)}, ${esc(u.username)}, ${esc(u.email)}, ${esc(u.role)}, ${esc(u.status)});`
      );
    });
    lines.push('');

    lines.push(`-- Table: hazdox_inquiries (${inquiries.length} rows)`);
    inquiries.forEach((inq) => {
      lines.push(
        `INSERT INTO hazdox_inquiries (id, inquiry_type, full_name, sender_email, recipient_email, subject, transport_modes_json, product_tier, message, status) VALUES (${esc(inq.id)}, ${esc(inq.inquiry_type || 'hazdox')}, ${esc(inq.full_name)}, ${esc(inq.sender_email)}, ${esc(inq.recipient_email || '')}, ${esc(inq.subject || '')}, ${esc(JSON.stringify(inq.transport_modes || []))}, ${esc(inq.product_tier || '')}, ${esc(inq.message || '')}, ${esc(inq.status || 'New')});`
      );
    });
    lines.push('');

    lines.push('-- Table: email_settings (1 row)');
    lines.push(
      `INSERT INTO email_settings (id, recipient_email, provider, smtp_host, smtp_port, smtp_secure, smtp_user, from_email, auto_redirect) VALUES (1, ${esc(emailSettings.recipient_email)}, ${esc(emailSettings.provider)}, ${esc(emailSettings.smtp_host)}, ${esc(emailSettings.smtp_port)}, ${esc(emailSettings.smtp_secure)}, ${esc(emailSettings.smtp_user)}, ${esc(emailSettings.from_email)}, ${esc(emailSettings.auto_redirect)});`
    );
    lines.push('');
    return lines.join('\n');
  };

  const triggerSqlDownload = (sqlText, filename) => {
    const blob = new Blob([sqlText], { type: 'application/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleBackupDatabase = async () => {
    setBackingUpDb(true);
    try {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const defaultFilename = `shipmate_db_backup_${stamp}.sql`;
      const res = await adminFetch('/api/database/backup');
      if (res.status === 404) {
        const localSql = buildLocalBackupSql();
        triggerSqlDownload(localSql, defaultFilename);
        showToast(`Database backup downloaded (${defaultFilename})`);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Database backup failed.');
      const filename = data.filename || defaultFilename;
      triggerSqlDownload(data.sql, filename);
      showToast(`Database backup downloaded (${filename})`);
    } catch (err) {
      showToast(err.message || 'Database backup failed.', true);
    } finally {
      setBackingUpDb(false);
    }
  };

  // ==================== BLOG POST MODAL HANDLERS ====================
  const openCreatePostModal = () => {
    setEditingPostId(null);
    setPostState({
      ...EMPTY_POST,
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

  // ==================== USER MODAL HANDLERS ====================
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
      setUserModalOpen(false);
      await fetchAll();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSavingUser(false);
    }
  };

  // ==================== HAZDOX INQUIRY & EMAIL API HANDLERS ====================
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

  // ==================== UNIFIED DELETE MODAL HANDLER ====================
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { type, item } = deleteTarget;
      const endpoint =
        type === 'form'
          ? `/api/library/forms/${item.id}`
          : type === 'post'
            ? `/api/blog/posts/${item.id}`
            : type === 'inquiry'
              ? `/api/inquiries/hazdox/${item.id}`
              : `/api/users/${item.id}`;
      const res = await adminFetch(endpoint, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed.');
      showToast(
        type === 'form'
          ? `Deleted "${item.title}"`
          : type === 'post'
            ? `Deleted blog post "${item.title}"`
            : type === 'inquiry'
              ? `Deleted HazDox inquiry from "${item.full_name}"`
              : `Deleted user "${item.full_name}"`
      );
      if (type === 'inquiry' && selectedInquiry?.id === item.id) setSelectedInquiry(null);
      setDeleteTarget(null);
      await fetchAll();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setDeleting(false);
    }
  };

  // ==================== DERIVED ANALYTICS ====================
  const categoryStats = useMemo(
    () => CATEGORY_OPTIONS.map((c) => ({ ...c, count: forms.filter((f) => f.category === c.value).length })),
    [forms]
  );

  const rankedCategories = useMemo(
    () => [...categoryStats].sort((a, b) => b.count - a.count),
    [categoryStats]
  );

  const roleStats = useMemo(() => {
    const total = Math.max(1, users.length);
    return ['Admin', 'Editor', 'Viewer'].map((role) => {
      const count = users.filter((u) => u.role === role).length;
      return { role, count, pct: Math.round((count / total) * 100) };
    });
  }, [users]);

  const activeUsersCount = useMemo(() => users.filter((u) => u.status === 'Active').length, [users]);
  const newInquiriesCount = useMemo(() => inquiries.filter((i) => i.status === 'New').length, [inquiries]);

  const filteredForms = useMemo(() => {
    const q = formSearch.trim().toLowerCase();
    return forms.filter((item) => {
      const catOk = formFilterCat === 'all' || item.category === formFilterCat;
      const qOk = !q || item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [forms, formFilterCat, formSearch]);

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

  // ==================== STANDALONE LOGIN & FORGOT PASSWORD VIEW ====================
  if (!currentUser) {
    return (
      <div className="adm-login-screen">
        <div className="adm-login-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
            <div className="adm-brand-mark" style={{ border: '1px solid var(--border-subtle)', width: 46, height: 46 }}>
              <img src={IMAGES.logo} alt="ShipMate" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
                {authView === 'forgot' ? 'Reset Password' : 'ShipMate Admin'}
              </h2>
              <span className="mono text-muted" style={{ fontSize: '0.72rem' }}>
                {authView === 'forgot' ? 'GMAIL 6-DIGIT VERIFICATION' : 'Please sign in to access the Admin Portal'}
              </span>
            </div>
          </div>

          {authView === 'login' ? (
            <>
              <form onSubmit={handleLogin} autoComplete="off">
                <div className="form-group">
                  <label className="form-label" htmlFor="adm-u">Username or Email</label>
                  <input id="adm-u" className="form-control" type="text" autoComplete="off" placeholder="Enter username or email" required value={loginUser} onChange={(e) => setLoginUser(e.target.value)} />
                </div>
                <div className="form-group">
                  <div className="adm-label-row">
                    <label className="form-label" htmlFor="adm-p" style={{ marginBottom: 0 }}>Password</label>
                    <button type="button" className="adm-link-btn" onClick={openForgotPassword}>
                      Forgot password?
                    </button>
                  </div>
                  <div className="adm-pass-wrap">
                    <input
                      id="adm-p"
                      className="form-control"
                      type={showLoginPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Enter password"
                      required
                      value={loginPass}
                      onChange={(e) => setLoginPass(e.target.value)}
                    />
                    <button
                      type="button"
                      className="adm-pass-toggle"
                      onClick={() => setShowLoginPass((v) => !v)}
                      aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                      aria-pressed={showLoginPass}
                      title={showLoginPass ? 'Hide password' : 'Show password'}
                    >
                      {showLoginPass ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                          <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
                <div className="adm-login-options">
                  <label className="adm-remember-label" htmlFor="adm-remember">
                    <input
                      id="adm-remember"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Remember me</span>
                  </label>
                  <span className="adm-remember-hint">
                    {rememberMe ? 'Keep signed in (30 days)' : 'This session only'}
                  </span>
                </div>
                {loginSuccess && <div className="admin-toast" role="status">{loginSuccess}</div>}
                {loginErr && <div className="admin-toast error" role="alert">{loginErr}</div>}
                <button className="btn btn-primary btn-lg" type="submit" disabled={loggingIn} style={{ width: '100%' }}>
                  {loggingIn ? 'Signing In...' : <>Sign In to Admin Portal <ArrowIcon /></>}
                </button>
              </form>

              <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <Link to="/" className="text-green" style={{ fontWeight: 600 }}>&larr; Public Website</Link>
              </div>
            </>
          ) : (
            <>
              {/* 3-Step Indicator */}
              <div className="adm-fp-steps" aria-label="Password reset progress">
                <span className={forgotStep >= 1 ? 'active' : ''}>1. Email</span>
                <span className={forgotStep >= 2 ? 'active' : ''}>2. Verify Code</span>
                <span className={forgotStep >= 3 ? 'active' : ''}>3. New Password</span>
              </div>

              {forgotStep === 1 && (
                <form onSubmit={handleRequestResetCode} autoComplete="off">
                  <p className="text-muted" style={{ fontSize: '0.86rem', marginBottom: 16 }}>
                    Enter your registered <strong>email address</strong>. We&rsquo;ll send a 6-digit verification code directly to that email to change your password.
                  </p>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-id">Email Address *</label>
                    <input
                      id="fp-id"
                      className="form-control"
                      type="email"
                      required
                      placeholder="you@gmail.com"
                      value={forgotId}
                      onChange={(e) => setForgotId(e.target.value)}
                      autoFocus
                    />
                  </div>
                  {forgotErr && <div className="admin-toast error" role="alert">{forgotErr}</div>}
                  <button className="btn btn-primary btn-lg" type="submit" disabled={forgotLoading} style={{ width: '100%' }}>
                    {forgotLoading ? 'Sending Code...' : <>Send Verification Code <ArrowIcon /></>}
                  </button>
                </form>
              )}

              {forgotStep === 2 && (
                <form onSubmit={handleVerifyResetCode} autoComplete="off">
                  <div className="adm-fp-notice">
                    <div>
                      6-digit verification code sent to <strong>{forgotInfo?.target_email || forgotInfo?.masked_email}</strong>
                    </div>
                    <div className="adm-fp-notice-sub">
                      Check your real Gmail inbox (and Spam/Promotions folder) for the email titled <strong>ShipMate Admin Verification Code</strong>. Code expires in {forgotInfo?.expires_in_minutes || 10} minutes.
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                      <a
                        className="btn btn-outline btn-sm"
                        href={forgotInfo?.gmail_inbox_url || 'https://mail.google.com/mail/u/0/#inbox'}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Gmail Inbox <ExternalIcon />
                      </a>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-code">6-Digit Verification Code</label>
                    <input
                      id="fp-code"
                      className="form-control adm-otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={forgotCode}
                      onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      autoFocus
                    />
                  </div>
                  {forgotErr && <div className="admin-toast error" role="alert">{forgotErr}</div>}
                  <button className="btn btn-primary btn-lg" type="submit" disabled={forgotLoading || forgotCode.length !== 6} style={{ width: '100%' }}>
                    {forgotLoading ? 'Verifying...' : <>Verify Code <ArrowIcon /></>}
                  </button>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: '0.8rem' }}>
                    <button type="button" className="adm-link-btn" onClick={() => { setForgotStep(1); setForgotErr(''); }}>
                      Change email
                    </button>
                    <button type="button" className="adm-link-btn" disabled={forgotLoading} onClick={() => handleRequestResetCode()}>
                      Resend code
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 3 && (
                <form onSubmit={handleResetPasswordSubmit} autoComplete="off">
                  <div className="admin-toast" style={{ marginBottom: 14, fontSize: '0.84rem' }}>
                    Verified via Gmail ({forgotInfo?.masked_email}). Enter your new password below.
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-new-pass">New Password (min 6 chars)</label>
                    <div className="adm-pass-wrap">
                      <input
                        id="fp-new-pass"
                        className="form-control"
                        type={showForgotPass ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={6}
                        placeholder="Enter new password"
                        value={forgotNewPass}
                        onChange={(e) => setForgotNewPass(e.target.value)}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="adm-pass-toggle"
                        onClick={() => setShowForgotPass((v) => !v)}
                        aria-label={showForgotPass ? 'Hide password' : 'Show password'}
                      >
                        {showForgotPass ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-confirm-pass">Confirm New Password</label>
                    <input
                      id="fp-confirm-pass"
                      className="form-control"
                      type={showForgotPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      placeholder="Re-enter new password"
                      value={forgotConfirmPass}
                      onChange={(e) => setForgotConfirmPass(e.target.value)}
                    />
                  </div>
                  {forgotErr && <div className="admin-toast error" role="alert">{forgotErr}</div>}
                  <button className="btn btn-primary btn-lg" type="submit" disabled={forgotLoading} style={{ width: '100%' }}>
                    {forgotLoading ? 'Updating Password...' : <>Change Password <ArrowIcon /></>}
                  </button>
                </form>
              )}

              <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <button type="button" className="adm-link-btn" onClick={backToLogin}>
                  &larr; Back to Sign In
                </button>
                <Link to="/" className="text-green" style={{ fontWeight: 600 }}>&larr; Public Website</Link>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // ==================== STANDALONE DARK-SIDEBAR ADMIN PORTAL ====================
  return (
    <div className="adm-shell">
      <aside className={`adm-sidebar${mobileNavOpen ? ' mobile-open' : ''}`}>
        <div className="adm-brand">
          <div className="adm-brand-mark">
            <img src={IMAGES.logo} alt="ShipMate" />
          </div>
          <div className="adm-brand-text">
            <strong>ShipMate</strong>
            <span>Admin Portal</span>
          </div>
        </div>

        <div className="adm-menu-label">Menu</div>
        <nav className="adm-nav" aria-label="Admin Navigation">
          <button
            type="button"
            className={`adm-nav-btn${activeTab === 'dashboard' ? ' active' : ''}`}
            onClick={() => { setActiveTab('dashboard'); setMobileNavOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></svg>
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            className={`adm-nav-btn${activeTab === 'library' ? ' active' : ''}`}
            onClick={() => { setActiveTab('library'); setMobileNavOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
            <span>Library Forms</span>
            <span className="adm-nav-badge">{forms.length}</span>
          </button>

          <button
            type="button"
            className={`adm-nav-btn${activeTab === 'blog' ? ' active' : ''}`}
            onClick={() => { setActiveTab('blog'); setMobileNavOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
            <span>Blog Posts</span>
            <span className="adm-nav-badge">{posts.length}</span>
          </button>

          <button
            type="button"
            className={`adm-nav-btn${activeTab === 'inquiries' ? ' active' : ''}`}
            onClick={() => { setActiveTab('inquiries'); setMobileNavOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
            <span>Email Inquiries</span>
            <span className="adm-nav-badge">{inquiries.length}</span>
          </button>

          <button
            type="button"
            className={`adm-nav-btn${activeTab === 'users' ? ' active' : ''}`}
            onClick={() => { setActiveTab('users'); setMobileNavOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
            <span>Users</span>
            <span className="adm-nav-badge">{users.length}</span>
          </button>

          <button
            type="button"
            className={`adm-nav-btn${activeTab === 'settings' ? ' active' : ''}`}
            onClick={() => { setActiveTab('settings'); setMobileNavOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
            <span>Settings</span>
          </button>

          <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '10px 6px' }} />

          <Link className="adm-nav-btn" to="/library">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
            <span>Public Library</span>
          </Link>

          <Link className="adm-nav-btn" to="/blog">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
            <span>Public Blog</span>
          </Link>
        </nav>

        <div className="adm-user-card">
          <div className="adm-user-avatar">{getInitials(currentUser.full_name)}</div>
          <div className="adm-user-info">
            <strong>{currentUser.full_name}</strong>
            <span>{currentUser.role}</span>
          </div>
          <button type="button" className="adm-logout-btn" onClick={handleLogout} disabled={loggingOut} title="Sign out" aria-label="Sign out">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          </button>
        </div>
      </aside>

      <div className="adm-workspace">
        <header className="adm-header">
          <div className="adm-header-left">
            <button
              type="button"
              className="adm-mobile-toggle"
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              &#9776; Menu
            </button>
            <div className="adm-header-crumb">
              <span>Admin Portal</span>
              <span className="adm-header-sep">/</span>
              <strong>{ACTIVE_TAB_LABELS[activeTab] || 'Dashboard'}</strong>
            </div>
          </div>

          <div className="adm-header-right">
            <div className="adm-theme-switch" role="group" aria-label="Theme mode">
              <button
                type="button"
                className={theme === 'light' ? 'active' : ''}
                onClick={() => { if (theme !== 'light') toggleTheme(); }}
                aria-pressed={theme === 'light'}
                title="Light Mode"
              >
                <SunIcon size={15} />
                <span>Light</span>
              </button>
              <button
                type="button"
                className={theme === 'dark' ? 'active' : ''}
                onClick={() => { if (theme !== 'dark') toggleTheme(); }}
                aria-pressed={theme === 'dark'}
                title="Dark Mode"
              >
                <MoonIcon size={15} />
                <span>Dark</span>
              </button>
            </div>

            <Link className="btn btn-outline btn-sm adm-header-site-btn" to="/">
              Public Site <ExternalIcon />
            </Link>
          </div>
        </header>

        {toast && (
          <div className="adm-toast-wrap" role={toast.isError ? 'alert' : 'status'} aria-live="polite">
            <div key={toast.id} className={`adm-toast-card${toast.isError ? ' error' : ''}`}>
              <span className="adm-toast-icon" aria-hidden="true">
                {toast.isError ? (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                ) : (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                )}
              </span>
              <div className="adm-toast-body">
                <strong className="adm-toast-title">{toast.isError ? 'Action Failed' : 'Success'}</strong>
                <div className="adm-toast-msg">{toast.text}</div>
              </div>
              <button
                type="button"
                className="adm-toast-close"
                onClick={dismissToast}
                aria-label="Dismiss notification"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              <span className="adm-toast-bar" aria-hidden="true" />
            </div>
          </div>
        )}

        <div className="adm-main">

          {/* ==================== TAB 1: DASHBOARD OVERVIEW ==================== */}
          {activeTab === 'dashboard' && (
            <>
              <div className="adm-topbar">
                <div>
                  <h1>Dashboard</h1>
                  <div className="adm-topbar-sub">
                    {forms.length} Library Forms &bull; {posts.length} Blog Posts &bull; {inquiries.length} Inquiries &bull; {users.length} Users
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div className="adm-segmented" role="tablist" aria-label="View scope">
                    {[['7d', '7 days'], ['30d', '30 days'], ['all', 'All time']].map(([k, lbl]) => (
                      <button key={k} type="button" className={rangePill === k ? 'active' : ''} onClick={() => setRangePill(k)}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="adm-kpi-grid">
                <div className="adm-card">
                  <div className="adm-kpi-head">
                    <span>Library Documents</span>
                    <span className="adm-kpi-icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                    </span>
                  </div>
                  <div className="adm-kpi-value">{forms.length}</div>
                  <div className="adm-kpi-sub"><span className="adm-trend-up">&#8599; Live</span> synced to /library</div>
                </div>

                <div className="adm-card">
                  <div className="adm-kpi-head">
                    <span>Registered Users</span>
                    <span className="adm-kpi-icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
                    </span>
                  </div>
                  <div className="adm-kpi-value">{users.length}</div>
                  <div className="adm-kpi-sub"><span className="adm-trend-up">{activeUsersCount} Active</span> in admin_users</div>
                </div>

                <div className="adm-card">
                  <div className="adm-kpi-head">
                    <span>Blog Posts</span>
                    <span className="adm-kpi-icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
                    </span>
                  </div>
                  <div className="adm-kpi-value">{posts.length}</div>
                  <div className="adm-kpi-sub"><span className="adm-trend-up">&#8599; Live</span> synced to /blog</div>
                </div>

                <div className="adm-card">
                  <div className="adm-kpi-head">
                    <span>Email Inquiries</span>
                    <span className="adm-kpi-icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
                    </span>
                  </div>
                  <div className="adm-kpi-value">{inquiries.length}</div>
                  <div className="adm-kpi-sub"><span className="adm-trend-up">{newInquiriesCount} New</span> in email inbox</div>
                </div>
              </div>

              <div className="adm-mid-grid">
                <div className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h3>Library Forms Distribution</h3>
                      <p>Active sample documents &amp; PDFs by transport mode ({rangePill === '7d' ? 'Last 7 days' : rangePill === '30d' ? 'Last 30 days' : 'All records'})</p>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={openCreateFormModal}>
                      + Add Form
                    </button>
                  </div>
                  <CategoryCurveChart data={categoryStats} />
                </div>

                <div className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h3>Top Categories</h3>
                      <p>By stored PDF forms</p>
                    </div>
                  </div>
                  <div className="adm-rank-list">
                    {rankedCategories.slice(0, 5).map((cat, idx) => {
                      const max = Math.max(1, rankedCategories[0]?.count || 1);
                      const pct = Math.round((cat.count / max) * 100);
                      return (
                        <div key={cat.value}>
                          <div className="adm-rank-row-top">
                            <span><span className="text-muted" style={{ marginRight: 6 }}>{idx + 1}</span><strong>{cat.label}</strong></span>
                            <span className="mono" style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{cat.count} forms</span>
                          </div>
                          <div className="adm-rank-bar-track">
                            <div className="adm-rank-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="adm-bottom-grid">
                <div className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h3>User Roles</h3>
                      <p>Share of accounts in admin_users</p>
                    </div>
                    <button
                      type="button"
                      className="text-green"
                      style={{ background: 'none', border: 'none', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}
                      onClick={() => setActiveTab('users')}
                    >
                      Manage
                    </button>
                  </div>
                  <div className="adm-rank-list">
                    {roleStats.map((r) => (
                      <div key={r.role}>
                        <div className="adm-rank-row-top">
                          <strong>{r.role}</strong>
                          <span className="mono text-muted" style={{ fontSize: '0.8rem' }}>{r.count} users &bull; {r.pct}%</span>
                        </div>
                        <div className="adm-rank-bar-track">
                          <div className="adm-rank-bar-fill dark-fill" style={{ width: `${r.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ padding: '20px 22px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <h3 style={{ margin: '0 0 2px', fontSize: '1.02rem' }}>Recent Library Documents</h3>
                      <p className="text-muted" style={{ margin: 0, fontSize: '0.8rem' }}>Latest records stored in MySQL `library_forms`</p>
                    </div>
                    <button
                      type="button"
                      className="text-green"
                      style={{ background: 'none', border: 'none', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
                      onClick={() => setActiveTab('library')}
                    >
                      View all
                    </button>
                  </div>
                  <div className="admin-table-scroll">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Document</th>
                          <th>Category</th>
                          <th>PDF</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {forms.slice(0, 5).map((item, idx) => (
                          <tr key={item.id}>
                            <td className="mono text-muted">#{idx + 1}</td>
                            <td>
                              <strong style={{ color: 'var(--text-heading)', fontSize: '0.88rem', display: 'block' }}>{item.title}</strong>
                              <span className="mono text-muted" style={{ fontSize: '0.74rem' }}>{item.meta}</span>
                            </td>
                            <td><span className="search-badge">{CATEGORY_LABEL_MAP[item.category]}</span></td>
                            <td>
                              <a href={item.pdf} target="_blank" rel="noopener noreferrer" className="text-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, fontSize: '0.82rem' }}>
                                PDF <ExternalIcon />
                              </a>
                            </td>
                            <td><span className="adm-pill active-pill">Published</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 2: LIBRARY FORMS (FULL-WIDTH TABLE + MODALS) ==================== */}
          {activeTab === 'library' && (
            <>
              <div className="adm-topbar">
                <div>
                  <h1>Library Forms</h1>
                  <div className="adm-topbar-sub">
                    Manage Sample Documents &amp; PDFs stored in MySQL `shipmate_db.library_forms`
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCreateFormModal}>
                    + Add Sample Form
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleBackupDatabase} disabled={backingUpDb}>
                    {backingUpDb ? 'Backing up...' : 'Backup Database'}
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={fetchAll} disabled={loading}>
                    {loading ? 'Refreshing...' : 'Refresh'}
                  </button>
                </div>
              </div>

              <div className="admin-table-wrap">
                <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Sample Documents ({filteredForms.length} of {forms.length})</h3>
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <select className="form-control" style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }} value={formFilterCat} onChange={(e) => setFormFilterCat(e.target.value)} aria-label="Filter category">
                      <option value="all">All Categories ({forms.length})</option>
                      {categoryStats.map((c) => <option key={c.value} value={c.value}>{c.label} ({c.count})</option>)}
                    </select>
                    <div style={{ position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                        <SearchIcon size={14} />
                      </span>
                      <input className="form-control" type="search" placeholder="Search forms..." value={formSearch} onChange={(e) => setFormSearch(e.target.value)} style={{ height: 38, paddingLeft: 32, width: 220, fontSize: '0.84rem' }} />
                    </div>
                  </div>
                </div>

                <div className="admin-table-scroll">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Document</th>
                        <th>Category</th>
                        <th>Order</th>
                        <th>PDF</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredForms.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: 40 }} className="text-muted">
                            No sample documents match your search.
                          </td>
                        </tr>
                      ) : (
                        filteredForms.map((item, idx) => (
                          <tr key={item.id}>
                            <td className="mono text-muted">#{idx + 1}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div className="admin-thumb"><img src={item.src} alt={item.title} loading="lazy" /></div>
                                <div>
                                  <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>{item.title}</strong>
                                  <span className="mono text-muted" style={{ fontSize: '0.75rem' }}>{item.meta}</span>
                                </div>
                              </div>
                            </td>
                            <td><span className="search-badge">{CATEGORY_LABEL_MAP[item.category]}</span></td>
                            <td className="mono text-muted">{item.sort_order}</td>
                            <td>
                              <a href={item.pdf} target="_blank" rel="noopener noreferrer" className="text-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600, fontSize: '0.84rem' }}>
                                PDF <ExternalIcon />
                              </a>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'inline-flex', gap: 8 }}>
                                <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditFormModal(item)}>Edit</button>
                                <button type="button" className="btn btn-crimson btn-sm" onClick={() => setDeleteTarget({ type: 'form', item })}>Delete</button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 3: BLOG POSTS (FULL-WIDTH TABLE + MODALS) ==================== */}
          {activeTab === 'blog' && (
            <>
              <div className="adm-topbar">
                <div>
                  <h1>Blog Posts</h1>
                  <div className="adm-topbar-sub">
                    Manage ShipMate Blog articles stored in MySQL `shipmate_db.blog_posts` (seeded from `blogData.js`)
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCreatePostModal}>
                    + Add Blog Post
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleBackupDatabase} disabled={backingUpDb}>
                    {backingUpDb ? 'Backing up...' : 'Backup Database'}
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={fetchAll} disabled={loading}>
                    {loading ? 'Refreshing...' : 'Refresh'}
                  </button>
                </div>
              </div>

              <div className="admin-table-wrap">
                <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Blog Articles ({filteredPosts.length} of {posts.length})</h3>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <select className="form-control" style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }} value={postFilterCat} onChange={(e) => setPostFilterCat(e.target.value)} aria-label="Filter blog category">
                      <option value="all">All Categories ({posts.length})</option>
                      {BLOG_CATEGORY_OPTIONS.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label} ({posts.filter((p) => p.category === c.value).length})
                        </option>
                      ))}
                    </select>
                    <div style={{ position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                        <SearchIcon size={14} />
                      </span>
                      <input className="form-control" type="search" placeholder="Search posts..." value={postSearch} onChange={(e) => setPostSearch(e.target.value)} style={{ height: 38, paddingLeft: 32, width: 220, fontSize: '0.84rem' }} />
                    </div>
                  </div>
                </div>

                <div className="admin-table-scroll">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Article</th>
                        <th>Category</th>
                        <th>Author &amp; Date</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPosts.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: 40 }} className="text-muted">
                            No blog posts match your search.
                          </td>
                        </tr>
                      ) : (
                        filteredPosts.map((post, idx) => (
                          <tr key={post.id}>
                            <td className="mono text-muted">#{idx + 1}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div className="admin-thumb" style={{ width: 64, height: 46 }}>
                                  <img src={post.img} alt={post.title} style={{ width: '100%', height: '100%', objectFit: post.imgContain ? 'contain' : 'cover' }} loading="lazy" />
                                </div>
                                <div style={{ maxWidth: 420 }}>
                                  <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>{post.title}</strong>
                                  <span className="text-muted" style={{ fontSize: '0.78rem', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {String(post.excerpt || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td><span className="search-badge">{post.categoryLabel || BLOG_CAT_MAP[post.category]}</span></td>
                            <td>
                              <strong style={{ color: 'var(--text-heading)', fontSize: '0.84rem', display: 'block' }}>{post.author}</strong>
                              <span className="mono text-muted" style={{ fontSize: '0.74rem' }}>{post.date}</span>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'inline-flex', gap: 8 }}>
                                <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditPostModal(post)}>Edit</button>
                                <button type="button" className="btn btn-crimson btn-sm" onClick={() => setDeleteTarget({ type: 'post', item: post })}>Delete</button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 3: USERS & STAFF (FULL-WIDTH TABLE + MODALS) ==================== */}
          {activeTab === 'users' && (
            <>
              <div className="adm-topbar">
                <div>
                  <h1>Users</h1>
                  <div className="adm-topbar-sub">
                    Manage administrator, editor, and viewer accounts stored in MySQL `shipmate_db.admin_users`
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCreateUserModal}>
                    + Add User
                  </button>
                </div>
              </div>

              <div className="admin-table-wrap">
                <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Registered Users ({filteredUsers.length} of {users.length})</h3>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <select className="form-control" style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }} value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)} aria-label="Filter role">
                      <option value="all">All Roles ({users.length})</option>
                      <option value="Admin">Admin</option>
                      <option value="Editor">Editor</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                    <div style={{ position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                        <SearchIcon size={14} />
                      </span>
                      <input className="form-control" type="search" placeholder="Search users..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} style={{ height: 38, paddingLeft: 32, width: 220, fontSize: '0.84rem' }} />
                    </div>
                  </div>
                </div>

                <div className="admin-table-scroll">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Last Login</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u, idx) => (
                        <tr key={u.id}>
                          <td className="mono text-muted">#{idx + 1}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <div className="adm-user-avatar" style={{ background: 'var(--navy-800)', width: 36, height: 36, fontSize: '0.78rem' }}>
                                {getInitials(u.full_name)}
                              </div>
                              <div>
                                <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>{u.full_name}</strong>
                                <span className="mono text-muted" style={{ fontSize: '0.75rem' }}>@{u.username} &bull; {u.email}</span>
                              </div>
                            </div>
                          </td>
                          <td><span className="adm-pill role-pill">{u.role}</span></td>
                          <td>
                            <span className={`adm-pill ${u.status === 'Active' ? 'active-pill' : 'inactive-pill'}`}>
                              {u.status}
                            </span>
                          </td>
                          <td className="mono text-muted" style={{ fontSize: '0.78rem' }}>{formatDate(u.last_login_at)}</td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: 8 }}>
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditUserModal(u)}>Edit</button>
                              <button type="button" className="btn btn-crimson btn-sm" onClick={() => setDeleteTarget({ type: 'user', item: u })}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 4: EMAIL INQUIRIES (HAZDOX & KIT QUOTE INBOX) ==================== */}
          {activeTab === 'inquiries' && (
            <>
              <div className="adm-topbar">
                <div>
                  <h1>Email Inquiries</h1>
                  <div className="adm-topbar-sub">
                    Incoming HazDox&trade;, Kit Quote &amp; Contact messages stored in MySQL `shipmate_db.hazdox_inquiries` &bull; Target email:{' '}
                    <strong style={{ color: 'var(--text-heading)' }}>{emailSettings.recipient_email}</strong>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Link to="/hazdox#hazdox-inquiry" className="btn btn-primary btn-sm">
                    HazDox Form <ExternalIcon />
                  </Link>
                  <Link to="/kits#kit-inquiry" className="btn btn-navy btn-sm">
                    Kit Quote Form <ExternalIcon />
                  </Link>
                  <Link to="/contact#contact-form" className="btn btn-crimson btn-sm">
                    Contact Form <ExternalIcon />
                  </Link>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveTab('settings')}>
                    Email API Settings
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={fetchAll} disabled={loading}>
                    {loading ? 'Refreshing...' : 'Refresh'}
                  </button>
                </div>
              </div>

              <div className="admin-table-wrap">
                <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Email Inbox ({filteredInquiries.length} of {inquiries.length})</h3>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <select
                      className="form-control"
                      style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }}
                      value={inquiryTypeFilter}
                      onChange={(e) => setInquiryTypeFilter(e.target.value)}
                      aria-label="Filter inquiry source"
                    >
                      <option value="all">All Forms ({inquiries.length})</option>
                      <option value="hazdox">HazDox™ Inquiry ({inquiries.filter((i) => (i.inquiry_type || 'hazdox') === 'hazdox').length})</option>
                      <option value="kit">Kit Order &amp; Quote ({inquiries.filter((i) => i.inquiry_type === 'kit').length})</option>
                      <option value="contact">Contact Message ({inquiries.filter((i) => i.inquiry_type === 'contact').length})</option>
                    </select>
                    <select
                      className="form-control"
                      style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }}
                      value={inquiryStatusFilter}
                      onChange={(e) => setInquiryStatusFilter(e.target.value)}
                      aria-label="Filter inquiry status"
                    >
                      <option value="all">All Statuses ({inquiries.length})</option>
                      <option value="New">New ({inquiries.filter((i) => i.status === 'New').length})</option>
                      <option value="Reviewed">Reviewed ({inquiries.filter((i) => i.status === 'Reviewed').length})</option>
                      <option value="Replied">Replied ({inquiries.filter((i) => i.status === 'Replied').length})</option>
                    </select>
                    <div style={{ position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                        <SearchIcon size={14} />
                      </span>
                      <input
                        className="form-control"
                        type="search"
                        placeholder="Search sender, email, message..."
                        value={inquirySearch}
                        onChange={(e) => setInquirySearch(e.target.value)}
                        style={{ height: 38, paddingLeft: 32, width: 220, fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="admin-table-scroll">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Sender &amp; Email</th>
                        <th>Form &amp; Details</th>
                        <th>Delivery</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInquiries.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: 44 }} className="text-muted">
                            No email inquiries yet. Submissions from <Link to="/hazdox#hazdox-inquiry" className="text-green" style={{ fontWeight: 600 }}>/hazdox</Link>,{' '}
                            <Link to="/kits#kit-inquiry" className="text-green" style={{ fontWeight: 600 }}>/kits</Link>, and{' '}
                            <Link to="/contact#contact-form" className="text-green" style={{ fontWeight: 600 }}>/contact</Link> will appear here automatically.
                          </td>
                        </tr>
                      ) : (
                        filteredInquiries.map((inq, idx) => (
                          <tr key={inq.id}>
                            <td className="mono text-muted">#{idx + 1}</td>
                            <td>
                              <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>{inq.full_name}</strong>
                              <a
                                href={inq.reply_gmail_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mono text-green"
                                style={{ fontSize: '0.76rem', display: 'block' }}
                                title={`Compose reply in Gmail to ${inq.sender_email}`}
                              >
                                {inq.sender_email}
                              </a>
                              <span className="text-muted" style={{ fontSize: '0.76rem', display: 'block', maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {inq.message || '(No message provided)'}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`adm-pill ${inq.inquiry_type === 'kit'
                                  ? 'role-pill'
                                  : inq.inquiry_type === 'contact'
                                    ? 'inactive-pill'
                                    : 'active-pill'
                                  }`}
                                style={{ display: 'inline-block', marginBottom: 4, marginRight: 6 }}
                              >
                                {inq.inquiry_type === 'kit' ? 'Kit Quote' : inq.inquiry_type === 'contact' ? 'Contact' : 'HazDox™'}
                              </span>
                              <span className="search-badge" style={{ marginBottom: 4, display: 'inline-block' }}>
                                {inq.inquiry_type === 'hazdox' || !inq.inquiry_type ? `${inq.product_tier} Products` : inq.product_tier}
                              </span>
                              {(inq.inquiry_type === 'hazdox' || !inq.inquiry_type) && (
                                <div className="text-muted" style={{ fontSize: '0.75rem', maxWidth: 180 }}>
                                  {(inq.transport_modes || []).length > 0 ? inq.transport_modes.join(', ') : 'No modes selected'}
                                </div>
                              )}
                            </td>
                            <td>
                              <span className="adm-pill active-pill" style={{ display: 'inline-block', marginBottom: 3, whiteSpace: 'nowrap' }}>
                                {inq.email_delivery_status}
                              </span>
                              <div className="mono text-muted" style={{ fontSize: '0.71rem' }}>
                                To: {inq.recipient_email}
                              </div>
                              <div className="mono text-muted" style={{ fontSize: '0.69rem' }}>
                                {formatDate(inq.created_at)}
                              </div>
                            </td>
                            <td>
                              <select
                                className="form-control"
                                style={{ height: 32, padding: '0 6px', fontSize: '0.77rem', width: 96 }}
                                value={inq.status}
                                onChange={(e) => handleUpdateInquiryStatus(inq.id, e.target.value)}
                                aria-label={`Status for inquiry from ${inq.full_name}`}
                              >
                                <option value="New">New</option>
                                <option value="Reviewed">Reviewed</option>
                                <option value="Replied">Replied</option>
                              </select>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'inline-flex', gap: 5 }}>
                                <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedInquiry(inq)}>
                                  View
                                </button>
                                <a
                                  href={inq.gmail_thread_url || inq.reply_gmail_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-primary btn-sm"
                                  style={{ padding: '0 10px' }}
                                  title={`Open "${inq.subject}" thread in Gmail to reply`}
                                  onClick={() => {
                                    if (inq.status === 'New') handleUpdateInquiryStatus(inq.id, 'Replied');
                                  }}
                                >
                                  Reply Gmail <ExternalIcon />
                                </a>
                                <button
                                  type="button"
                                  className="btn btn-crimson btn-sm"
                                  style={{ padding: '0 10px' }}
                                  onClick={() => setDeleteTarget({ type: 'inquiry', item: inq })}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 5: SETTINGS ==================== */}
          {activeTab === 'settings' && (
            <>
              <div className="adm-topbar">
                <div>
                  <h1>Settings</h1>
                  <div className="adm-topbar-sub">Email API routing, database backup &amp; portal shortcuts</div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleBackupDatabase} disabled={backingUpDb}>
                    {backingUpDb ? 'Backing up...' : 'Backup Database'}
                  </button>
                </div>
              </div>

              <div className="adm-card" style={{ marginBottom: 22 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px' }}>HazDox&trade; Email API &amp; Real Email Redirect</h3>
                    <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                      Configure the real recipient email address and optional SMTP / Resend Email API stored in MySQL <code>shipmate_db.email_settings</code>.
                    </p>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveTab('inquiries')}>
                    View Email Inbox ({inquiries.length})
                  </button>
                </div>

                <form onSubmit={handleSaveEmailSettings}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label" htmlFor="es-recipient">Destination Recipient Email *</label>
                      <input
                        id="es-recipient"
                        className="form-control"
                        type="email"
                        required
                        value={emailSettings.recipient_email}
                        onChange={(e) => setEmailSettings({ ...emailSettings, recipient_email: e.target.value })}
                        placeholder="steve@shipmate.com"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="es-provider">Email Delivery Mode</label>
                      <select
                        id="es-provider"
                        className="form-control"
                        value={emailSettings.provider}
                        onChange={(e) => setEmailSettings({ ...emailSettings, provider: e.target.value })}
                      >
                        <option value="mailto">Direct Email Redirect (mailto / Gmail)</option>
                        <option value="smtp">Real SMTP Server (Gmail / Outlook / Custom)</option>
                        <option value="resend">Resend Email API (HTTPS)</option>
                      </select>
                    </div>
                  </div>

                  {emailSettings.provider === 'smtp' && (
                    <>
                      <div className="adm-fp-notice" style={{ marginBottom: 14 }}>
                        <strong>Gmail SMTP Setup:</strong> Host <code>smtp.gmail.com</code>, Port <code>587</code>, your full Gmail address, and a 16-character{' '}
                        <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="text-green" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                          Google App Password
                        </a>{' '}
                        (requires 2-Step Verification enabled on your Google Account).
                      </div>
                      <div className="form-grid">
                        <div className="form-group">
                          <label className="form-label" htmlFor="es-host">SMTP Host</label>
                          <input id="es-host" className="form-control" type="text" placeholder="smtp.gmail.com" value={emailSettings.smtp_host} onChange={(e) => setEmailSettings({ ...emailSettings, smtp_host: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label" htmlFor="es-port">SMTP Port</label>
                          <input id="es-port" className="form-control" type="number" value={emailSettings.smtp_port} onChange={(e) => setEmailSettings({ ...emailSettings, smtp_port: Number(e.target.value) || 587 })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label" htmlFor="es-user">Gmail / SMTP Username</label>
                          <input id="es-user" className="form-control" type="email" placeholder="you@gmail.com" value={emailSettings.smtp_user} onChange={(e) => setEmailSettings({ ...emailSettings, smtp_user: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label" htmlFor="es-pass">Google App Password (16 chars)</label>
                          <input id="es-pass" className="form-control" type="password" placeholder="xxxx xxxx xxxx xxxx" value={emailSettings.smtp_pass} onChange={(e) => setEmailSettings({ ...emailSettings, smtp_pass: e.target.value })} />
                        </div>
                      </div>
                    </>
                  )}

                  {emailSettings.provider === 'resend' && (
                    <div className="form-grid">
                      <div className="form-group">
                        <label className="form-label" htmlFor="es-resend">Resend API Key</label>
                        <input id="es-resend" className="form-control" type="password" placeholder="re_..." value={emailSettings.resend_api_key} onChange={(e) => setEmailSettings({ ...emailSettings, resend_api_key: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label className="form-label" htmlFor="es-from">From Email Address</label>
                        <input id="es-from" className="form-control" type="text" placeholder="ShipMate <inquiries@yourdomain.com>" value={emailSettings.from_email} onChange={(e) => setEmailSettings({ ...emailSettings, from_email: e.target.value })} />
                      </div>
                    </div>
                  )}

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 16, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(emailSettings.auto_redirect)}
                      onChange={(e) => setEmailSettings({ ...emailSettings, auto_redirect: e.target.checked })}
                      style={{ accentColor: 'var(--green-600)' }}
                    />
                    <span>Enable automatic Google Gmail redirect (<code>mail.google.com</code>) on the HazDox&trade; Inquiry form by default</span>
                  </label>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={savingEmailSettings}>
                      {savingEmailSettings ? 'Saving...' : 'Save Email API Settings'}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={applyGmailSmtpPreset}>
                      Use Gmail SMTP Preset
                    </button>
                    <button type="button" className="btn btn-navy btn-sm" disabled={testingEmail} onClick={handleSendTestEmail}>
                      {testingEmail ? 'Sending Test...' : 'Send Test Email to Gmail'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="adm-card">
                <h3>Portal Shortcuts</h3>
                <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 18 }}>
                  Quick links to the public ShipMate website. Use the <strong>Light / Dark</strong> toggle in the dashboard header to change appearance anytime.
                </p>
                <div className="btn-group">
                  <Link className="btn btn-navy" to="/">Open Public Website <ArrowIcon /></Link>
                  <Link className="btn btn-outline" to="/library">Public Library <ExternalIcon /></Link>
                  <Link className="btn btn-outline" to="/blog">Public Blog <ExternalIcon /></Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ==================== MODAL 1: CREATE / EDIT LIBRARY FORM ==================== */}
      <div
        className={`modal-backdrop${formModalOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={editingFormId ? 'Edit Sample Document' : 'Add Sample Form'}
        onClick={(e) => { if (e.target === e.currentTarget) setFormModalOpen(false); }}
      >
        {formModalOpen && (
          <div className="modal-dialog">
            <div className="modal-head">
              <div>
                <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                  {editingFormId ? `UPDATE MYSQL RECORD #${editingFormId}` : 'INSERT INTO SHIPMATE_DB.LIBRARY_FORMS'}
                </span>
                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                  {editingFormId ? 'Edit Sample Document & PDF' : 'Add Sample Form & PDF'}
                </h3>
              </div>
              <button className="icon-btn" type="button" onClick={() => setFormModalOpen(false)} aria-label="Close modal">
                &times;
              </button>
            </div>

            <div className="modal-body">
              <form onSubmit={handleSaveForm}>
                <div className="form-group">
                  <label className="form-label" htmlFor="m-lf-title">Document Title *</label>
                  <input
                    id="m-lf-title"
                    className="form-control"
                    type="text"
                    required
                    placeholder="e.g. Ground Bill of Lading"
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-lf-cat">Category *</label>
                    <select
                      id="m-lf-cat"
                      className="form-control"
                      value={formState.category}
                      onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    >
                      {CATEGORY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-lf-order">Sort Order</label>
                    <input
                      id="m-lf-order"
                      className="form-control"
                      type="number"
                      value={formState.sort_order}
                      onChange={(e) => setFormState({ ...formState, sort_order: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="m-lf-meta">Regulatory Subtitle *</label>
                  <input
                    id="m-lf-meta"
                    className="form-control"
                    type="text"
                    required
                    placeholder="e.g. U.S. DOT 49 CFR Surface"
                    value={formState.meta}
                    onChange={(e) => setFormState({ ...formState, meta: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label className="form-label">Preview Image *</label>
                    <div className="mode-switch">
                      <button type="button" className={imgMode === 'url' ? 'active' : ''} onClick={() => setImgMode('url')}>URL</button>
                      <button type="button" className={imgMode === 'file' ? 'active' : ''} onClick={() => setImgMode('file')}>Upload File</button>
                    </div>
                  </div>
                  {imgMode === 'url' ? (
                    <input
                      className="form-control"
                      type="url"
                      required={!editingFormId}
                      placeholder="https://www.shipmate.com/wp-content/uploads/..."
                      value={formState.image_url}
                      onChange={(e) => setFormState({ ...formState, image_url: e.target.value })}
                    />
                  ) : (
                    <input className="form-control" type="file" accept="image/*" required={!editingFormId} onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
                  )}
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label className="form-label">Official PDF *</label>
                    <div className="mode-switch">
                      <button type="button" className={pdfMode === 'url' ? 'active' : ''} onClick={() => setPdfMode('url')}>URL</button>
                      <button type="button" className={pdfMode === 'file' ? 'active' : ''} onClick={() => setPdfMode('file')}>Upload PDF</button>
                    </div>
                  </div>
                  {pdfMode === 'url' ? (
                    <input
                      className="form-control"
                      type="url"
                      required={!editingFormId}
                      placeholder="https://www.shipmate.com/forms/sample.pdf"
                      value={formState.pdf_url}
                      onChange={(e) => setFormState({ ...formState, pdf_url: e.target.value })}
                    />
                  ) : (
                    <input className="form-control" type="file" accept="application/pdf" required={!editingFormId} onChange={(e) => setPdfFile(e.target.files?.[0] || null)} />
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setFormModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={savingForm}>
                    {savingForm ? 'Saving...' : editingFormId ? 'Save Changes' : 'Insert Sample Document'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* ==================== MODAL 2: CREATE / EDIT USER ==================== */}
      <div
        className={`modal-backdrop${userModalOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={editingUserId ? 'Edit Staff User' : 'Add New User'}
        onClick={(e) => { if (e.target === e.currentTarget) setUserModalOpen(false); }}
      >
        {userModalOpen && (
          <div className="modal-dialog">
            <div className="modal-head">
              <div>
                <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                  {editingUserId ? `UPDATE MYSQL USER #${editingUserId}` : 'INSERT INTO SHIPMATE_DB.ADMIN_USERS'}
                </span>
                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                  {editingUserId ? 'Edit Staff User' : 'Add New User'}
                </h3>
              </div>
              <button className="icon-btn" type="button" onClick={() => setUserModalOpen(false)} aria-label="Close modal">
                &times;
              </button>
            </div>

            <div className="modal-body">
              <form onSubmit={handleSaveUser}>
                <div className="form-group">
                  <label className="form-label" htmlFor="m-u-name">Full Name *</label>
                  <input
                    id="m-u-name"
                    className="form-control"
                    type="text"
                    required
                    placeholder="e.g. Laurie Farley"
                    value={userState.full_name}
                    onChange={(e) => setUserState({ ...userState, full_name: e.target.value })}
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-u-user">Username *</label>
                    <input
                      id="m-u-user"
                      className="form-control"
                      type="text"
                      required
                      placeholder="laurie"
                      value={userState.username}
                      onChange={(e) => setUserState({ ...userState, username: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-u-email">Email *</label>
                    <input
                      id="m-u-email"
                      className="form-control"
                      type="email"
                      required
                      placeholder="laurie@shipmate.com"
                      value={userState.email}
                      onChange={(e) => setUserState({ ...userState, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="m-u-pass">
                    {editingUserId ? 'New Password (leave blank to keep current)' : 'Password *'}
                  </label>
                  <input
                    id="m-u-pass"
                    className="form-control"
                    type="password"
                    required={!editingUserId}
                    minLength={4}
                    placeholder={editingUserId ? '••••••••' : 'Min 4 characters'}
                    value={userState.password}
                    onChange={(e) => setUserState({ ...userState, password: e.target.value })}
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-u-role">Role</label>
                    <select id="m-u-role" className="form-control" value={userState.role} onChange={(e) => setUserState({ ...userState, role: e.target.value })}>
                      <option value="Admin">Admin</option>
                      <option value="Editor">Editor</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-u-status">Status</label>
                    <select id="m-u-status" className="form-control" value={userState.status} onChange={(e) => setUserState({ ...userState, status: e.target.value })}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setUserModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={savingUser}>
                    {savingUser ? 'Saving...' : editingUserId ? 'Save User Changes' : 'Create User'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* ==================== MODAL 2B: CREATE / EDIT BLOG POST ==================== */}
      <div
        className={`modal-backdrop${postModalOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={editingPostId ? 'Edit Blog Post' : 'Add Blog Post'}
        onClick={(e) => { if (e.target === e.currentTarget) setPostModalOpen(false); }}
      >
        {postModalOpen && (
          <div className="modal-dialog modal-lg">
            <div className="modal-head">
              <div>
                <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                  {editingPostId ? `UPDATE MYSQL BLOG POST #${editingPostId}` : 'INSERT INTO SHIPMATE_DB.BLOG_POSTS'}
                </span>
                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                  {editingPostId ? 'Edit Blog Post' : 'Add New Blog Post'}
                </h3>
              </div>
              <button className="icon-btn" type="button" onClick={() => setPostModalOpen(false)} aria-label="Close modal">
                &times;
              </button>
            </div>

            <div className="modal-body">
              <form onSubmit={handleSavePost}>
                <div className="form-group">
                  <label className="form-label" htmlFor="m-bp-title">Article Title *</label>
                  <input
                    id="m-bp-title"
                    className="form-control"
                    type="text"
                    required
                    placeholder="e.g. 2026 DOT 49 CFR Lithium Battery Compliance Update"
                    value={postState.title}
                    onChange={(e) => setPostState({ ...postState, title: e.target.value })}
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-bp-cat">Category *</label>
                    <select id="m-bp-cat" className="form-control" value={postState.category} onChange={(e) => setPostState({ ...postState, category: e.target.value })}>
                      {BLOG_CATEGORY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-bp-author">Author *</label>
                    <input
                      id="m-bp-author"
                      className="form-control"
                      type="text"
                      required
                      value={postState.author}
                      onChange={(e) => setPostState({ ...postState, author: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-bp-date">Publication Date *</label>
                    <input
                      id="m-bp-date"
                      className="form-control"
                      type="text"
                      required
                      placeholder="March 18, 2026"
                      value={postState.published_date}
                      onChange={(e) => setPostState({ ...postState, published_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="m-bp-read">Read Time</label>
                    <input
                      id="m-bp-read"
                      className="form-control"
                      type="text"
                      placeholder="4 min read"
                      value={postState.read_time}
                      onChange={(e) => setPostState({ ...postState, read_time: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label className="form-label">Featured Image *</label>
                    <div className="mode-switch">
                      <button type="button" className={postImgMode === 'url' ? 'active' : ''} onClick={() => setPostImgMode('url')}>URL</button>
                      <button type="button" className={postImgMode === 'file' ? 'active' : ''} onClick={() => setPostImgMode('file')}>Upload File</button>
                    </div>
                  </div>
                  {postImgMode === 'url' ? (
                    <input
                      className="form-control"
                      type="url"
                      required={!editingPostId}
                      placeholder="https://www.shipmate.com/wp-content/uploads/..."
                      value={postState.image_url}
                      onChange={(e) => setPostState({ ...postState, image_url: e.target.value })}
                    />
                  ) : (
                    <input className="form-control" type="file" accept="image/*" required={!editingPostId} onChange={(e) => setPostImageFile(e.target.files?.[0] || null)} />
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="m-bp-excerpt">Short Excerpt *</label>
                  <RichTextEditor
                    key={`post-excerpt-${editingPostId ?? 'new'}`}
                    id="m-bp-excerpt"
                    value={postState.excerpt}
                    onChange={(html) => setPostState((prev) => ({ ...prev, excerpt: html }))}
                    placeholder="Concise summary displayed on the blog grid card..."
                    minHeight={88}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="m-bp-body">Full Article Content</label>
                  <RichTextEditor
                    key={`post-body-${editingPostId ?? 'new'}`}
                    id="m-bp-body"
                    value={postState.content_text}
                    onChange={(html) => setPostState((prev) => ({ ...prev, content_text: html }))}
                    placeholder="Write and format the full blog article content here..."
                    minHeight={190}
                    allowVideo
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="m-bp-src">Original Source URL (Optional)</label>
                  <input
                    id="m-bp-src"
                    className="form-control"
                    type="url"
                    placeholder="https://www.shipmate.com/..."
                    value={postState.source_url}
                    onChange={(e) => setPostState({ ...postState, source_url: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setPostModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={savingPost}>
                    {savingPost ? 'Saving...' : editingPostId ? 'Save Blog Changes' : 'Publish Blog Post'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* ==================== MODAL 2.5: HAZDOX INQUIRY EMAIL DETAIL ==================== */}
      <div
        className={`modal-backdrop${selectedInquiry ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="HazDox Inquiry Email Details"
        onClick={(e) => { if (e.target === e.currentTarget) setSelectedInquiry(null); }}
      >
        {selectedInquiry && (
          <div className="modal-dialog" style={{ width: 'min(640px, 100%)' }}>
            <div className="modal-head">
              <div>
                <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                  {selectedInquiry.inquiry_type === 'kit'
                    ? `KIT ORDER & QUOTE REQUEST #${selectedInquiry.id}`
                    : selectedInquiry.inquiry_type === 'contact'
                      ? `CONTACT MESSAGE #${selectedInquiry.id}`
                      : `HAZDOX™ EMAIL INQUIRY #${selectedInquiry.id}`}
                </span>
                <h3 style={{ margin: 0, fontSize: '1.16rem' }}>{selectedInquiry.subject}</h3>
              </div>
              <button className="icon-btn" type="button" onClick={() => setSelectedInquiry(null)} aria-label="Close modal">
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="card-subtle-tile" style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem' }}>
                <div>
                  <strong>From:</strong> {selectedInquiry.full_name} &lt;
                  <a href={selectedInquiry.reply_gmail_url} target="_blank" rel="noopener noreferrer" className="text-green">
                    {selectedInquiry.sender_email}
                  </a>
                  &gt;
                </div>
                <div><strong>To:</strong> <code className="mono">{selectedInquiry.recipient_email}</code></div>
                <div><strong>Delivery:</strong> <span className="adm-pill active-pill">{selectedInquiry.email_delivery_status}</span> <span className="text-muted" style={{ fontSize: '0.78rem' }}>{selectedInquiry.email_delivery_note}</span></div>
                {selectedInquiry.inquiry_type === 'kit' ? (
                  <div><strong>Automotive System / Category:</strong> {selectedInquiry.product_tier}</div>
                ) : selectedInquiry.inquiry_type === 'contact' ? (
                  <div><strong>Topic:</strong> {selectedInquiry.product_tier}</div>
                ) : (
                  <>
                    <div><strong>Products Tier:</strong> {selectedInquiry.product_tier} Products</div>
                    <div><strong>Modes / Carriers:</strong> {(selectedInquiry.transport_modes || []).join(', ') || 'Not specified'}</div>
                  </>
                )}
                <div><strong>Received:</strong> <span className="mono">{formatDate(selectedInquiry.created_at)}</span></div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  {selectedInquiry.inquiry_type === 'kit'
                    ? 'Estimated Kit Quantity & Notes'
                    : selectedInquiry.inquiry_type === 'contact'
                      ? 'Message'
                      : 'Project Details / Message'}
                </label>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-alt)',
                    whiteSpace: 'pre-wrap',
                    fontSize: '0.92rem',
                    lineHeight: 1.65,
                    minHeight: 80,
                  }}
                >
                  {selectedInquiry.message || '(No additional message provided)'}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a
                    className="btn btn-primary btn-sm"
                    href={selectedInquiry.gmail_thread_url || selectedInquiry.reply_gmail_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (selectedInquiry.status !== 'Replied') handleUpdateInquiryStatus(selectedInquiry.id, 'Replied');
                    }}
                  >
                    Open Thread in Gmail <ExternalIcon />
                  </a>
                  <a
                    className="btn btn-outline btn-sm"
                    href={selectedInquiry.reply_gmail_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (selectedInquiry.status !== 'Replied') handleUpdateInquiryStatus(selectedInquiry.id, 'Replied');
                    }}
                  >
                    New Gmail Compose <ExternalIcon />
                  </a>
                  <a
                    className="btn btn-outline btn-sm"
                    href={selectedInquiry.reply_mailto_url}
                    onClick={() => {
                      if (selectedInquiry.status !== 'Replied') handleUpdateInquiryStatus(selectedInquiry.id, 'Replied');
                    }}
                  >
                    Mail App <ExternalIcon />
                  </a>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedInquiry(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ==================== MODAL 3: DELETE CONFIRMATION ==================== */}
      <div
        className={`modal-backdrop${deleteTarget ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Confirm Delete"
        onClick={(e) => { if (e.target === e.currentTarget && !deleting) setDeleteTarget(null); }}
      >
        {deleteTarget && (
          <div className="modal-dialog" style={{ width: 'min(480px, 100%)' }}>
            <div className="modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="icon-box crimson" style={{ width: 36, height: 36, marginBottom: 0 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                </span>
                <h3 style={{ margin: 0, fontSize: '1.12rem' }}>
                  {deleteTarget.type === 'form'
                    ? 'Delete Sample Document?'
                    : deleteTarget.type === 'post'
                      ? 'Delete Blog Post?'
                      : deleteTarget.type === 'inquiry'
                        ? (deleteTarget.item?.inquiry_type === 'kit'
                          ? 'Delete Kit Order Inquiry?'
                          : deleteTarget.item?.inquiry_type === 'contact'
                            ? 'Delete Contact Message?'
                            : 'Delete HazDox Inquiry?')
                        : 'Delete Staff User?'}
                </h3>
              </div>
              <button className="icon-btn" type="button" disabled={deleting} onClick={() => setDeleteTarget(null)} aria-label="Close modal">
                &times;
              </button>
            </div>

            <div className="modal-body">
              <p className="text-muted" style={{ fontSize: '0.92rem', marginBottom: 16 }}>
                This action will permanently remove this record from MySQL (
                <code className="mono">
                  {deleteTarget.type === 'form'
                    ? 'shipmate_db.library_forms'
                    : deleteTarget.type === 'post'
                      ? 'shipmate_db.blog_posts'
                      : deleteTarget.type === 'inquiry'
                        ? 'shipmate_db.hazdox_inquiries'
                        : 'shipmate_db.admin_users'}
                </code>
                ).
              </p>

              <div className="card-subtle-tile" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
                {deleteTarget.type === 'form' ? (
                  <>
                    <div className="admin-thumb"><img src={deleteTarget.item.src} alt={deleteTarget.item.title} /></div>
                    <div>
                      <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{deleteTarget.item.title}</strong>
                      <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                        #{deleteTarget.item.id} &bull; {deleteTarget.item.meta}
                      </span>
                    </div>
                  </>
                ) : deleteTarget.type === 'post' ? (
                  <>
                    <div className="admin-thumb" style={{ width: 64, height: 46 }}>
                      <img src={deleteTarget.item.img} alt={deleteTarget.item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{deleteTarget.item.title}</strong>
                      <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                        #{deleteTarget.item.id} &bull; {deleteTarget.item.author} &bull; {deleteTarget.item.date}
                      </span>
                    </div>
                  </>
                ) : deleteTarget.type === 'inquiry' ? (
                  <>
                    <div className="adm-user-avatar" style={{ background: 'var(--green-700)' }}>
                      {getInitials(deleteTarget.item.full_name)}
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{deleteTarget.item.full_name}</strong>
                      <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                        {deleteTarget.item.sender_email} &bull; {deleteTarget.item.product_tier} Products
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="adm-user-avatar" style={{ background: 'var(--navy-800)' }}>
                      {getInitials(deleteTarget.item.full_name)}
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{deleteTarget.item.full_name}</strong>
                      <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                        @{deleteTarget.item.username} &bull; {deleteTarget.item.email} ({deleteTarget.item.role})
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-crimson" disabled={deleting} onClick={confirmDelete}>
                  {deleting ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
