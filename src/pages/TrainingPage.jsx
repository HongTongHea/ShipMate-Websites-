import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import {
  DEFAULT_TRAINING_COURSES,
  DEFAULT_TRAINING_SECTIONS,
  loadLocalTrainingCoursesFallback,
  loadLocalTrainingSectionsFallback,
  prettifyTrainingSectionSlug,
  resolveTrainingPdfUrl,
} from '../data/trainingData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';

const TRAINING_AREAS = [
  'Dangerous Goods Transportation',
  'Environmental Management',
  'Safety',
];

const TRAINING_LANGUAGES = [
  'English',
  'Español (Spanish)',
  'Français (French)',
];

const HAZMATU_REQUIREMENTS = [
  'Work in a shipping, receiving or hazardous material handling area',
  'Are involved in transporting hazardous materials',
  'Are involved in preparing hazardous materials for transport',
];

const PREFERRED_BANNER = 'https://www.shipmate.com/wp-content/uploads/2020/11/preferred.jpg';
const SHIPMATE_UNIVERSITY_COURSES_URL = 'http://shipmateuniversity.com/course/index.php';
const CCAR_HAZMATU_URL = 'http://hazmatu.org/';

export default function TrainingPage() {
  useDocumentTitle('Hazmat & Dangerous Goods Training');
  const [courses, setCourses] = useState(() => DEFAULT_TRAINING_COURSES);
  const [sections, setSections] = useState(() => DEFAULT_TRAINING_SECTIONS);

  useEffect(() => {
    let mounted = true;
    fetch(apiUrl('/api/training/courses'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted) return;
        if (data?.ok && Array.isArray(data.courses) && data.courses.length > 0) {
          setCourses([...data.courses].sort((a, b) => Number(b.id) - Number(a.id)));
        } else if (!data) {
          const local = loadLocalTrainingCoursesFallback();
          if (local.length > 0) setCourses([...local].sort((a, b) => Number(b.id) - Number(a.id)));
        }
        if (data?.ok && Array.isArray(data.sections)) {
          setSections(
            [...data.sections].sort(
              (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
            )
          );
        } else {
          const localSections = loadLocalTrainingSectionsFallback();
          setSections(
            [...localSections].sort(
              (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
            )
          );
        }
      })
      .catch(() => {
        if (!mounted) return;
        const local = loadLocalTrainingCoursesFallback();
        if (local.length > 0) setCourses([...local].sort((a, b) => Number(b.id) - Number(a.id)));
        const localSections = loadLocalTrainingSectionsFallback();
        setSections(
          [...localSections].sort(
            (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
          )
        );
      });
    return () => {
      mounted = false;
    };
  }, []);

  const resolvedSections = useMemo(() => {
    const map = new Map(
      sections.map((sec) => {
        const slug = sec.slug || sec.value;
        return [
          slug,
          {
            ...sec,
            slug,
            courses: courses.filter((c) => c.category === slug),
          },
        ];
      })
    );
    courses.forEach((c) => {
      if (c?.category && !map.has(c.category)) {
        map.set(c.category, {
          id: null,
          slug: c.category,
          label: prettifyTrainingSectionSlug(c.category),
          eyebrow: 'ShipMate Training Program',
          description: '',
          sort_order: 999,
          courses: courses.filter((item) => item.category === c.category),
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id ?? 0) - Number(b.id ?? 0)
    );
  }, [sections, courses]);

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgTrainingConsulting}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span>{' '}
            <span>Training</span>
          </div>
          <span className="eyebrow eyebrow-dark">DOT • EPA • OSHA Regulatory Training</span>
          <h1>Hazmat &amp; Dangerous Goods Training</h1>
          <p className="lead">
            ShipMate&trade; offers on-site, correspondence, and web-based dangerous goods transportation, health and
            safety, and environmental training programs designed to maximize learning, ensure safety, and fulfill
            applicable regulatory requirements.
          </p>
          <div className="btn-group" style={{ marginTop: 24 }}>
            <a
              className="btn btn-primary btn-lg"
              href={SHIPMATE_UNIVERSITY_COURSES_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Launch ShipMate&trade; University <ExternalIcon />
            </a>
            <a className="btn btn-crimson btn-lg" href={PORTALS.autoehs} target="_blank" rel="noopener noreferrer">
              AutoEHS&trade; Portal <ExternalIcon />
            </a>
            <a className="btn btn-outline-light btn-lg" href={PORTALS.webstore} target="_blank" rel="noopener noreferrer">
              Training Webstore
            </a>
          </div>
        </div>
      </section>

      {/* Section 1: Overview, Training Areas & Languages (Official ShipMate Copy) */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Overview</span>
              <h2>Maximize Learning, Ensure Safety &amp; Fulfill Regulations</h2>
              <p className="lead">
                ShipMate&trade; offers a number of dangerous goods transportation, health and safety, and environmental
                training programs that are designed to maximize learning, ensure safety and fulfill the applicable
                regulatory requirements.
              </p>
              <p className="text-muted" style={{ marginTop: 14, lineHeight: 1.75 }}>
                ShipMate&trade; offers <strong>on-site</strong>, <strong>correspondence</strong>, and{' '}
                <strong>web-based</strong> training in the following areas:
              </p>
              <ul className="check-list" style={{ marginTop: 14, marginBottom: 18 }}>
                {TRAINING_AREAS.map((area) => (
                  <li key={area}>
                    <span className="check-icon"><CheckIcon /></span>
                    <span><strong>{area}</strong></span>
                  </li>
                ))}
              </ul>
              <p className="text-muted" style={{ lineHeight: 1.75 }}>
                Each course is designed to fulfill the applicable regulatory requirements of the{' '}
                <strong>U.S. Department of Transportation</strong>,{' '}
                <strong>U.S. Environmental Protection Agency</strong>, and{' '}
                <strong>U.S. Occupational Safety and Health Administration</strong>.
              </p>
              <div className="btn-group" style={{ marginTop: 24 }}>
                <Link className="btn btn-primary" to="/contact">
                  Request Quote &amp; Demo Account <ArrowIcon />
                </Link>
                <a className="btn btn-outline" href="tel:+13103703600">
                  Call +1 (310) 370-3600
                </a>
              </div>
            </div>

            <div className="split-media">
              <div className="media-frame" style={{ marginBottom: 20 }}>
                <img
                  src={IMAGES.trainingTeam}
                  alt="Team completing ShipMate dangerous goods compliance training"
                  loading="lazy"
                />
              </div>
              <div className="card" style={{ padding: 24 }}>
                <span className="eyebrow eyebrow-navy" style={{ marginBottom: 10 }}>Multilingual Instruction</span>
                <h3 style={{ marginBottom: 10 }}>Available Training Languages</h3>
                <p className="text-muted" style={{ fontSize: '0.92rem', marginBottom: 14 }}>
                  We also offer training in the following languages:
                </p>
                <div className="tag-cloud" style={{ marginBottom: 16 }}>
                  {TRAINING_LANGUAGES.map((lang) => (
                    <span key={lang} className="tag-chip">{lang}</span>
                  ))}
                </div>
                <p className="text-muted" style={{ fontSize: '0.88rem', lineHeight: 1.65, margin: 0 }}>
                  Call us for a quote and demo account today!{' '}
                  <strong>ShipMate&trade; can also custom-build a training program for you in any language!</strong>
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Dynamic Training Sections & Official Syllabi (Synced from Database) */}
      {resolvedSections.map((sec, idx) => {
        const isDg = sec.slug === 'dg-transport';
        const isSafety = sec.slug === 'safety';
        const isAlt = idx % 2 === 0;
        const sectionId = isDg ? 'dg_transportation' : sec.slug;
        const defaultDgDesc = DEFAULT_TRAINING_SECTIONS[0]?.description || '';
        const defaultSafetyDesc = DEFAULT_TRAINING_SECTIONS[1]?.description || '';
        const useRichDgCopy = isDg && (!sec.description || sec.description === defaultDgDesc);
        const useRichSafetyCopy = isSafety && (!sec.description || sec.description === defaultSafetyDesc);

        return (
          <section
            key={sec.slug}
            className={isAlt ? 'section section-alt' : 'section'}
            id={sectionId}
          >
            <div className="container">
              <Reveal className="section-header">
                <span className={isAlt ? 'eyebrow eyebrow-navy' : 'eyebrow'}>
                  {sec.eyebrow ||
                    (isDg
                      ? '49 CFR Part 172, Subpart H • IATA • ICAO • IMDG • ADR/RID/ADN • TDGR • NOMs'
                      : isSafety
                        ? 'Occupational Safety & Health (OSH)'
                        : 'ShipMate Regulatory Training')}
                </span>
                <h2>{sec.label}</h2>
                {useRichDgCopy ? (
                  <p className="lead">
                    ShipMate&trade; offers general awareness, general safety, security awareness and function-specific
                    training that comply with the U.S. Department of Transportation&rsquo;s hazardous materials
                    transportation training requirements in <strong>49 CFR part 172, subpart H</strong> as well as the
                    international standards and regulations in the <strong>IATA Dangerous Goods Regulations</strong>,{' '}
                    <strong>ICAO Technical Instructions for the Safe Transport of Dangerous Goods by Air</strong>,{' '}
                    <strong>IMDG Code</strong>, European Agreements on the Transport of Dangerous Goods by Road (
                    <strong>ADR</strong>), Rail (<strong>RID</strong>) and Inland Waterway (<strong>ADN</strong>),
                    Canada&rsquo;s Transport of Dangerous Goods Regulations (<strong>TDGR</strong>) and Mexico&rsquo;s Normas
                    Oficiales Mexicanas (<strong>NOMs</strong>).
                  </p>
                ) : useRichSafetyCopy ? (
                  <>
                    <p className="lead">
                      ShipMate&trade; has a number of safety courses that will help ensure compliance with state and federal
                      Occupational Safety and Health (OSH) requirements. Our chemical management and hazard communication
                      courses can be customized to address those products and processes that your company handles or performs.
                    </p>
                    <p className="text-muted" style={{ marginTop: 8, fontSize: '0.92rem' }}>
                      Click on each course below to download a course syllabus.
                    </p>
                  </>
                ) : sec.description ? (
                  <>
                    <p className="lead">{sec.description}</p>
                    <p className="text-muted" style={{ marginTop: 8, fontSize: '0.92rem' }}>
                      Click on each course below to download a course syllabus.
                    </p>
                  </>
                ) : (
                  <p className="text-muted" style={{ marginTop: 8, fontSize: '0.92rem' }}>
                    Click on each course below to download a course syllabus.
                  </p>
                )}
              </Reveal>

              {sec.courses.length > 0 ? (
                <Reveal className="grid-3">
                  {sec.courses.map((course) => {
                    const pdfHref = resolveTrainingPdfUrl(course.pdf_url || course.pdf || '', apiUrl);
                    return (
                      <a
                        key={course.id || course.title}
                        className="card"
                        style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 10 }}
                        href={pdfHref}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span className="mono" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-accent-green)' }}>
                          {course.badge_label || 'COURSE SYLLABUS PDF'}
                        </span>
                        <h4 style={{ margin: 0, color: 'var(--text-heading)' }}>{course.title}</h4>
                        <span
                          style={{
                            marginTop: 'auto',
                            paddingTop: 6,
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            color: 'var(--text-accent-green)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          Download Syllabus <ExternalIcon size={13} />
                        </span>
                      </a>
                    );
                  })}
                </Reveal>
              ) : (
                <div className="card" style={{ padding: 24, textAlign: 'center' }}>
                  <p className="text-muted" style={{ margin: 0 }}>
                    Course syllabi for <strong>{sec.label}</strong> are being updated. Contact ShipMate&trade; at{' '}
                    <a href="tel:+13103703600" className="text-green" style={{ fontWeight: 600 }}>
                      +1 (310) 370-3600
                    </a>{' '}
                    for current outlines and enrollment details.
                  </p>
                </div>
              )}

              {isDg ? (
                <Reveal style={{ marginTop: 28 }}>
                  <div className="card" style={{ padding: 28 }}>
                    <p className="text-muted" style={{ fontSize: '0.94rem', lineHeight: 1.75, marginBottom: 18 }}>
                      Each course includes a <strong>comprehensive examination</strong> and a{' '}
                      <strong>Certificate of Completion</strong> for those that successfully complete the course of
                      instruction. Each of these courses is available <strong>on-site</strong>, as a{' '}
                      <strong>self-study program</strong>, or <strong>on the web</strong>. ShipMate&trade; is the preferred
                      web-based training provider for many companies and organizations including:
                    </p>
                    <div
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: '16px 20px',
                        display: 'flex',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={PREFERRED_BANNER}
                        alt="Preferred web-based training partner organizations"
                        loading="lazy"
                        style={{ maxWidth: '100%', height: 'auto', display: 'block' }}
                      />
                    </div>
                  </div>
                </Reveal>
              ) : (
                <p className="text-muted" style={{ marginTop: 22, fontSize: '0.92rem', lineHeight: 1.7 }}>
                  Each course includes a comprehensive examination and a Certificate of Completion for those that
                  successfully complete the course of instruction. Each of these courses is available on-site, as a
                  self-study program, or on the web.
                </p>
              )}
            </div>
          </section>
        );
      })}

      {/* Section 4: ShipMate™ University & CCAR® HazmatU (Official ShipMate Copy) */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Online E-Learning Platforms</span>
            <h2>ShipMate&trade; University &amp; CCAR&reg; HazmatU</h2>
          </Reveal>

          <Reveal className="grid-2">
            <div className="card" style={{ padding: 30, display: 'flex', flexDirection: 'column' }}>
              <span className="eyebrow" style={{ marginBottom: 10 }}>Online University</span>
              <h3 style={{ marginBottom: 12 }}>ShipMate&trade; University</h3>
              <p className="text-muted" style={{ fontSize: '0.93rem', lineHeight: 1.75, marginBottom: 12 }}>
                ShipMate&trade; has developed an online university which includes all of our dangerous goods
                transportation, health and safety, and environmental management courses.
              </p>
              <p className="text-muted" style={{ fontSize: '0.93rem', lineHeight: 1.75, marginBottom: 12 }}>
                Each course includes a series of modules, learning assessments, and a comprehensive examination upon
                completion of the course of instruction. Each course also includes a useful library of tools, a
                detailed glossary, answers to frequently asked questions, interactive exercises, documentation
                templates, forms and instructions, as well as a complete course manual.
              </p>
              <p className="text-muted" style={{ fontSize: '0.93rem', lineHeight: 1.75, marginBottom: 20 }}>
                A Certificate of Completion will be awarded to those participants that successfully complete the course
                of instruction.
              </p>
              <div className="btn-group" style={{ marginTop: 'auto' }}>
                <a
                  className="btn btn-primary"
                  href={SHIPMATE_UNIVERSITY_COURSES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Access ShipMate&trade; University <ExternalIcon />
                </a>
                <a className="btn btn-outline" href={PORTALS.webstore} target="_blank" rel="noopener noreferrer">
                  Training Webstore <ExternalIcon />
                </a>
              </div>
            </div>

            <div className="card" style={{ padding: 30, display: 'flex', flexDirection: 'column' }}>
              <span className="eyebrow eyebrow-crimson" style={{ marginBottom: 10 }}>Automotive HazMat E-Learning</span>
              <h3 style={{ marginBottom: 12 }}>CCAR&reg; HazmatU</h3>
              <p className="text-muted" style={{ fontSize: '0.93rem', lineHeight: 1.75, marginBottom: 12 }}>
                HazmatU is an e-learning program that was created to ensure employees and students in the automotive
                industry have a clear and accurate understanding of hazardous materials (HazMat) shipping regulations.
                Our program helps dealerships and facilities prevent violations and create a safer and healthier work
                environment for employees.
              </p>
              <p className="text-muted" style={{ fontSize: '0.93rem', lineHeight: 1.75, marginBottom: 12 }}>
                The U.S. Department of Transportation (DOT) strictly regulates the transportation of hazardous
                materials. DOT regulations require you to receive both <strong>INITIAL (within 90 days)</strong> and{' '}
                <strong>RECURRING (minimum of every 3 years)</strong> training if you:
              </p>
              <ul className="check-list" style={{ marginBottom: 14 }}>
                {HAZMATU_REQUIREMENTS.map((req) => (
                  <li key={req} style={{ fontSize: '0.9rem' }}>
                    <span className="check-icon"><CheckIcon /></span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
              <p className="text-muted" style={{ fontSize: '0.93rem', lineHeight: 1.7, marginBottom: 20 }}>
                HazmatU&reg; will help you meet these requirements. It will also keep you up to date with changes in
                regulations.
              </p>
              <div className="btn-group" style={{ marginTop: 'auto' }}>
                <a className="btn btn-crimson" href={CCAR_HAZMATU_URL} target="_blank" rel="noopener noreferrer">
                  Access CCAR&reg; HazmatU <ExternalIcon />
                </a>
                <a className="btn btn-outline" href={PORTALS.autoehs} target="_blank" rel="noopener noreferrer">
                  AutoEHS&trade; Portal <ExternalIcon />
                </a>
              </div>
            </div>
          </Reveal>

          <Reveal className="cta-band" style={{ marginTop: 48 }}>
            <div>
              <h2>Need a Training Quote, Demo Account, or Custom Language Course?</h2>
              <p>
                Call ShipMate&trade; at +1 (310) 370-3600 or request a quote and demo account online.
              </p>
            </div>
            <div className="btn-group">
              <Link className="btn btn-primary btn-lg" to="/contact">
                Request Quote &amp; Demo <ArrowIcon />
              </Link>
              <a className="btn btn-outline-light btn-lg" href="tel:+13103703600">
                +1 (310) 370-3600
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
