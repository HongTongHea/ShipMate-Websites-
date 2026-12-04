import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GLOSSARY_LINKS,
  IMAGES,
  PORTALS,
  REGULATORY_LINKS,
  SAMPLE_FORMS,
} from '../data/shipmateData';
import { CATEGORY_OPTIONS, mergeCategories } from '../components/admin/adminConstants';
import { ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';

const REG_FILTERS = [
  ['all', 'All Agencies (25)'],
  ['transport', 'Dangerous Goods Transport (10)'],
  ['safety', 'Health & Safety (6)'],
  ['environment', 'Environmental Management (6)'],
  ['other', 'Other Useful Links (3)'],
];

export default function LibraryPage() {
  useDocumentTitle('Compliance Library — Sample Forms, Glossaries & Regulatory Links');
  const [forms, setForms] = useState(SAMPLE_FORMS);
  const [apiCategories, setApiCategories] = useState([]);
  const [formCat, setFormCat] = useState('all');
  const [regCat, setRegCat] = useState('all');
  const [activeForm, setActiveForm] = useState(null);

  // Load live Sample Forms & Categories from API (falls back gracefully to static SAMPLE_FORMS if API offline)
  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetch(apiUrl('/api/library/forms')).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(apiUrl('/api/categories?scope=library')).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([formsData, catsData]) => {
      if (!mounted) return;
      if (formsData?.ok && Array.isArray(formsData.forms) && formsData.forms.length > 0) {
        setForms([...formsData.forms].sort((a, b) => Number(b.id) - Number(a.id)));
      }
      if (catsData?.ok && Array.isArray(catsData.library)) {
        setApiCategories([...catsData.library].sort((a, b) => Number(b.id) - Number(a.id)));
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveForm(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = activeForm ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeForm]);

  const formFilters = useMemo(() => {
    const merged = mergeCategories(CATEGORY_OPTIONS, apiCategories, forms);
    const count = (cat) => forms.filter((f) => f.category === cat).length;
    return [
      ['all', `All Forms (${forms.length})`],
      ...merged.map((c) => [c.value, `${c.label} (${count(c.value)})`]),
    ];
  }, [forms, apiCategories]);

  const visibleForms =
    formCat === 'all' ? forms : forms.filter((f) => f.category === formCat);
  const visibleRegs =
    regCat === 'all' ? REGULATORY_LINKS : REGULATORY_LINKS.filter((r) => r.category === regCat);

  return (
    <>
      {/* Hero Banner (Real ShipMate Library Bookshelf Background) */}
      <section className="page-hero">
        <div
          className="page-hero-bg"
          style={{ backgroundImage: `url('${IMAGES.libraryHero}')`, opacity: 0.34 }}
        />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <span>Compliance Library</span>
          </div>
          <span className="eyebrow eyebrow-dark">Free Reference Hub</span>
          <h1>ShipMate&trade; Compliance Library</h1>
          <p className="lead">
            Welcome to the Library! ShipMate&trade; has put together an extensive library of useful references and
            documents designed to help our clients better understand hazardous materials safety and regulation,
            including our interactive Glossaries, {forms.length} downloadable PDF forms, Government website links, and
            FAQs.
          </p>
        </div>
      </section>

      {/* Top 3 Quick-Access Resource Cards (First Design Preserved + All Real ShipMate Links) */}
      <section className="section-sm section-alt">
        <div className="container">
          <Reveal className="grid-3">
            {/* Glossaries */}
            <div className="card">
              <span className="eyebrow" style={{ alignSelf: 'flex-start' }}>Interactive Glossaries</span>
              <h4>Compliance Glossaries</h4>
              <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 14 }}>
                Comprehensive ShipMate&trade; glossaries of terms and abbreviations used across regulatory references
                and ShipMate&trade; University programs.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto' }}>
                {GLOSSARY_LINKS.map((g) => (
                  <a
                    key={g.url}
                    className="btn btn-outline btn-sm"
                    style={{ justifyContent: 'space-between', width: '100%', textAlign: 'left', whiteSpace: 'normal' }}
                    href={g.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>{g.name}</span>
                    <ExternalIcon />
                  </a>
                ))}
              </div>
            </div>

            {/* FAQs */}
            <div className="card">
              <span className="eyebrow eyebrow-navy" style={{ alignSelf: 'flex-start' }}>Downloadable PDFs</span>
              <h4>Official ShipMate FAQs</h4>
              <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 14 }}>
                ShipMate&trade; has developed a comprehensive set of answers to Frequently Asked Questions (FAQs),
                featured across our web-based training programs in ShipMate&trade; University.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto' }}>
                <a
                  className="btn btn-outline btn-sm"
                  style={{ justifyContent: 'space-between', width: '100%', textAlign: 'left', whiteSpace: 'normal' }}
                  href="https://www.shipmate.com/faq/dg_faq.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Dangerous Goods Transportation FAQs (PDF)</span>
                  <ExternalIcon />
                </a>
                <a
                  className="btn btn-outline btn-sm"
                  style={{ justifyContent: 'space-between', width: '100%', textAlign: 'left', whiteSpace: 'normal' }}
                  href="https://www.shipmate.com/faq/Safety_FAQ.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Safety FAQs (PDF)</span>
                  <ExternalIcon />
                </a>
              </div>
            </div>

            {/* Special Permits & Approvals */}
            <div className="card">
              <span className="eyebrow eyebrow-crimson" style={{ alignSelf: 'flex-start' }}>Database Portal</span>
              <h4>Special Permits &amp; Approvals</h4>
              <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 14 }}>
                Access your DOT Special Permit, Competent Authority Approval, Explosive Classification, or Canadian
                Permit for Equivalency of Safety. Need a User ID &amp; Password? Call{' '}
                <strong>+1 (310) 370-3600</strong>.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto' }}>
                <a
                  className="btn btn-primary btn-sm"
                  style={{ justifyContent: 'space-between', width: '100%', textAlign: 'left', whiteSpace: 'normal' }}
                  href={PORTALS.legalDb}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Special Permits &amp; Approvals Login</span>
                  <ExternalIcon />
                </a>
                <a
                  className="btn btn-outline btn-sm"
                  style={{ justifyContent: 'space-between', width: '100%', textAlign: 'left', whiteSpace: 'normal' }}
                  href="mailto:steve@shipmate.com?Subject=Special%20Permits%20and%20Approvals%20Login%20Request"
                >
                  <span>Request User ID &amp; Password</span>
                  <ExternalIcon />
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Dynamic Sample Shipping Forms & PDFs (Backed by MySQL / phpMyAdmin) */}
      <section className="section" id="sample-forms">
        <div className="container">
          <Reveal className="section-header" style={{ maxWidth: '100%' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
              <div style={{ maxWidth: 720 }}>
                <span className="eyebrow">{forms.length} Real Sample Documents &amp; PDFs</span>
                <h2>Dangerous Goods &amp; Freight Sample Forms</h2>
                <p className="lead">
                  Take a look at any of the following forms to help you stay in compliance with domestic and
                  international dangerous goods transportation or federal hazardous waste documentation requirements.
                  Click any card to preview full-size or download the official PDF directly.
                </p>
              </div>
              <Link className="btn btn-outline btn-sm" to="/admin">
                Manage Forms (Admin)
              </Link>
            </div>
          </Reveal>

          <div className="filter-bar">
            {formFilters.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`filter-btn${formCat === key ? ' active' : ''}`}
                onClick={() => setFormCat(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid-4">
            {visibleForms.map((form) => (
              <article
                key={form.id || form.title}
                className="form-sample-card"
                onClick={() => setActiveForm(form)}
              >
                <div className="form-sample-preview">
                  <img src={form.src} alt={form.title} loading="lazy" />
                </div>
                <div className="form-sample-info">
                  <h4>{form.title}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
                    <span>{form.meta}</span>
                    <a
                      href={form.pdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="search-badge"
                      onClick={(e) => e.stopPropagation()}
                      title={`Download ${form.title} PDF`}
                    >
                      PDF &darr;
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p className="text-muted" style={{ marginTop: 24, fontSize: '0.9rem' }}>
            ShipMate&trade; also offers these and other dangerous goods declarations and waste manifests in a variety
            of formats including <strong>pin-fed, snap-out, and laser forms</strong>.
          </p>
        </div>
      </section>

      {/* 25 Real Useful Regulatory Links */}
      <section className="section section-alt" id="regulatory-links">
        <div className="container">
          <Reveal className="section-header">
            <span className="eyebrow eyebrow-navy">25 Official Regulatory Authorities</span>
            <h2>Useful Domestic &amp; International Links</h2>
            <p className="lead">
              Click any of the following links to obtain official information on dangerous goods transportation, health
              and safety, or environmental management regulations and industry best management practices.
            </p>
          </Reveal>

          <div className="filter-bar">
            {REG_FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`filter-btn${regCat === key ? ' active' : ''}`}
                onClick={() => setRegCat(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid-4">
            {visibleRegs.map((reg) => (
              <a
                key={reg.name}
                className="card"
                style={{ padding: '18px 20px' }}
                href={reg.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                  <strong style={{ color: 'var(--text-heading)', fontSize: '0.93rem' }}>{reg.name}</strong>
                  <ExternalIcon />
                </div>
                <span className="text-muted" style={{ fontSize: '0.83rem' }}>{reg.desc}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Form Lightbox Modal */}
      <div
        className={`modal-backdrop${activeForm ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Sample Form Preview"
        onClick={(e) => {
          if (e.target === e.currentTarget) setActiveForm(null);
        }}
      >
        {activeForm && (
          <div className="modal-dialog modal-lg">
            <div className="modal-head">
              <div>
                <h4 style={{ margin: 0 }}>{activeForm.title}</h4>
                <span className="mono text-muted" style={{ fontSize: '0.78rem' }}>{activeForm.meta}</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <a className="btn btn-primary btn-sm" href={activeForm.pdf} target="_blank" rel="noopener noreferrer">
                  Download Official PDF <ExternalIcon />
                </a>
                <a className="btn btn-outline btn-sm" href={activeForm.src} target="_blank" rel="noopener noreferrer">
                  Full Image
                </a>
                <button className="icon-btn" type="button" onClick={() => setActiveForm(null)} aria-label="Close preview">
                  &times;
                </button>
              </div>
            </div>
            <div className="modal-body" style={{ background: 'var(--bg-alt)', textAlign: 'center' }}>
              <img
                src={activeForm.src}
                alt={activeForm.title}
                style={{ margin: '0 auto', maxHeight: '70vh', width: 'auto', boxShadow: 'var(--shadow-md)', borderRadius: 'var(--radius-sm)' }}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
