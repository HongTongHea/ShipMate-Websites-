export const TRAINING_CATEGORY_OPTIONS = [
  { value: 'dg-transport', label: 'Dangerous Goods Transportation', short: 'DG Transport' },
  { value: 'safety', label: 'Safety', short: 'Safety' },
];

export const TRAINING_CATEGORY_LABEL_MAP = Object.fromEntries(
  TRAINING_CATEGORY_OPTIONS.map((c) => [c.value, c.label])
);

export const DEFAULT_TRAINING_COURSES = [
  // Dangerous Goods Transportation (9 official ShipMate course syllabi — saved locally)
  {
    id: 1,
    title: 'DOT General Awareness & Familiarization',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/HM_awareness.pdf',
    sort_order: 1,
  },
  {
    id: 2,
    title: 'Surface Transportation of Hazardous Materials',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/FS_surface.pdf',
    sort_order: 2,
  },
  {
    id: 3,
    title: 'DOT General Safety',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/HM_safety.pdf',
    sort_order: 3,
  },
  {
    id: 4,
    title: 'Transportation of Dangerous Goods by Air',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/FS_air.pdf',
    sort_order: 4,
  },
  {
    id: 5,
    title: 'HM Security Awareness',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/HM_security.pdf',
    sort_order: 5,
  },
  {
    id: 6,
    title: 'Transportation of Dangerous Goods by Vessel',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/FS_ocean.pdf',
    sort_order: 6,
  },
  {
    id: 7,
    title: 'Multimodal Transportation of Automotive Hazardous Materials',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/FS_multi_auto.pdf',
    sort_order: 7,
  },
  {
    id: 8,
    title: 'Transportation of Radioactive Materials',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/FS_radioactive.pdf',
    sort_order: 8,
  },
  {
    id: 9,
    title: 'Surface Transportation of Automotive Hazardous Materials',
    category: 'dg-transport',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/FS_surface_auto.pdf',
    sort_order: 9,
  },
  // Safety (7 official ShipMate OSH / HazWOper course syllabi — saved locally)
  {
    id: 10,
    title: 'Hazard Communication (Right-to-Know)',
    category: 'safety',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/hazcomm.pdf',
    sort_order: 10,
  },
  {
    id: 11,
    title: 'Globally Harmonized System for Classification and Labeling of Chemicals',
    category: 'safety',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/ghs.pdf',
    sort_order: 11,
  },
  {
    id: 12,
    title: 'Chemical Management',
    category: 'safety',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/chem_mgmt.pdf',
    sort_order: 12,
  },
  {
    id: 13,
    title: 'HazWOper First Responder Awareness',
    category: 'safety',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/hazwoper_aware.pdf',
    sort_order: 13,
  },
  {
    id: 14,
    title: 'HazWOper First Responder Operations',
    category: 'safety',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/hazwoper_ops.pdf',
    sort_order: 14,
  },
  {
    id: 15,
    title: 'HazWOper Hazardous Materials Specialist',
    category: 'safety',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/hazwoper_tech.pdf',
    sort_order: 15,
  },
  {
    id: 16,
    title: 'HazWOper On-Scene Incident Commander',
    category: 'safety',
    badge_label: 'COURSE SYLLABUS PDF',
    pdf_url: '/pdfs/training/hazwoper_osc.pdf',
    sort_order: 16,
  },
];

const LOCAL_TRAINING_COURSES_KEY = 'shipmate_local_training_courses_v2';

export function normalizeTrainingCategory(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'safety') return 'safety';
  return 'dg-transport';
}

export function resolveTrainingPdfUrl(rawUrl, apiUrlFn) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/') && typeof apiUrlFn === 'function') {
    return apiUrlFn(trimmed);
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function getTrainingPdfFilename(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return 'syllabus.pdf';
  try {
    const clean = trimmed.split('?')[0].split('#')[0];
    const parts = clean.split('/').filter(Boolean);
    const last = parts[parts.length - 1] || 'syllabus.pdf';
    return decodeURIComponent(last);
  } catch {
    return 'syllabus.pdf';
  }
}

export function loadLocalTrainingCoursesFallback() {
  try {
    const raw = window.localStorage.getItem(LOCAL_TRAINING_COURSES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_TRAINING_COURSES.map((c) => ({ ...c }));
}

export function saveLocalTrainingCoursesFallback(courses) {
  try {
    window.localStorage.setItem(LOCAL_TRAINING_COURSES_KEY, JSON.stringify(courses || []));
  } catch {
    // Ignore storage write errors
  }
}
