import { Link } from 'react-router-dom';
import { IMAGES } from '../data/shipmateData';
import { ArrowIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

const PILLARS = [
  ['01', 'Dangerous Goods Transportation', 'Classification, packaging validation, multimodal shipping paper reviews, 49 CFR / IATA / IMDG / TDGR audits, carrier rejection root-cause resolution, and facility SOP development.'],
  ['02', 'Chemical Management', 'End-to-end hazardous chemical inventory governance, hazard assessment, storage segregation, compatibility matrices, and supplier compliance tracking.'],
  ['03', 'Product Labeling & Hazard Communication', 'Compliant GHS workplace and consumer product labeling, DOT/UN transport markings, California Prop 65, and multilingual international packaging labels.'],
  ['04', 'Environmental Management Systems (EMS)', 'EPA RCRA hazardous waste compliance, SPCC planning, waste minimization, manifest verification, and environmental regulatory audits.'],
  ['05', 'Workplace Safety Programs', 'OSHA compliance programs, HazCom 2012 implementation, emergency response planning, spill control readiness, and continuous safety improvement.'],
];

export default function ConsultingPage() {
  useDocumentTitle('Dangerous Goods & EHS Consulting');

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgConsultingStrategy}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb"><Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span> <span>Consulting</span></div>
          <span className="eyebrow eyebrow-dark">Trusted by 5,000+ Clients Worldwide</span>
          <h1>Dangerous Goods &amp; EHS Consulting</h1>
          <p className="lead">
            Hands-on regulatory engineering and operational auditing grounded in Kaizen, Genba Kanri, Genchi Genbutsu,
            Responsible Care&reg;, and Responsible Distribution Process&trade;.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Practical Methodology</span>
              <h2>Going to the Source of Compliance Challenges</h2>
              <p className="lead">
                ShipMate&rsquo;s consultants go directly to your shipping dock, chemical lab, and manufacturing floor
                (<em>Genchi Genbutsu</em>) to identify practical, sustainable improvements (<em>Kaizen</em>) that reduce
                risk without slowing operations.
              </p>
              <p className="text-muted">
                Led by Founder Steven C. Hunt (DGSA, CHMM, CDGP, CET, CDGT), our advisory practice supports
                Responsible Care&reg; and Responsible Distribution Process&trade; standards for manufacturers, chemical
                distributors, aerospace leaders, OEMs, and 3PL logistics networks.
              </p>
              <div className="btn-group" style={{ marginTop: 24 }}>
                <Link className="btn btn-primary" to="/contact">Schedule Compliance Audit <ArrowIcon /></Link>
                <Link className="btn btn-outline" to="/legal">Explore Legal Mitigation</Link>
              </div>
            </div>
            <div className="split-media">
              <div className="media-frame">
                <img src={IMAGES.consultingField} alt="ShipMate on-site dangerous goods consulting and facility inspection" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Five Core Practice Areas</span>
            <h2>Comprehensive Compliance Consulting Pillars</h2>
          </Reveal>
          <Reveal className="grid-3">
            {PILLARS.map(([num, title, desc]) => (
              <div key={num} className="card">
                <div className="icon-box green"><strong>{num}</strong></div>
                <h3>{title}</h3>
                <p className="text-muted" style={{ fontSize: '0.92rem' }}>{desc}</p>
              </div>
            ))}
            <div className="card" style={{ background: 'var(--navy-900)', color: 'var(--white)', borderColor: 'var(--navy-800)' }}>
              <span className="eyebrow eyebrow-dark" style={{ alignSelf: 'flex-start' }}>Direct Advisory</span>
              <h3 style={{ color: 'var(--white)' }}>Need On-Site Expertise?</h3>
              <p style={{ color: '#CBD5E1', fontSize: '0.92rem', marginBottom: 20 }}>
                Engage ShipMate for a pre-inspection readiness review, hazmat classification project, or multi-site EHS audit.
              </p>
              <Link className="btn btn-primary" to="/contact" style={{ marginTop: 'auto' }}>
                Talk to a Consultant <ArrowIcon />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
