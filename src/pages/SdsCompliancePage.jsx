import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES, SDS_LANGUAGES } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

const REGIONS = [
  ['all', 'All Regions (22)'],
  ['americas', 'Americas (3)'],
  ['europe', 'Europe (13)'],
  ['asia', 'Asia (5)'],
  ['africa', 'Africa (1)'],
];

export default function SdsCompliancePage() {
  useDocumentTitle('SDS Compliance & GHS Translation');
  const [region, setRegion] = useState('all');

  const visibleLanguages =
    region === 'all' ? SDS_LANGUAGES : SDS_LANGUAGES.filter((l) => l.region === region);

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.cargoPlaneLoading}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span> <span>SDS Compliance</span>
          </div>
          <span className="eyebrow eyebrow-dark">Guaranteed Safety Data Sheet Compliance</span>
          <h1>SDS Authoring, Review &amp; Global Translation</h1>
          <p className="lead">
            ShipMate&trade; ensures your Safety Data Sheets remain fully compliant and updated to current UN GHS
            Rev. 7, U.S. OSHA HazCom 2012, Health Canada WHMIS 2015, and EU specifications.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Regulatory Alignment</span>
              <h2>Global Hazard Communication Standards Supported</h2>
              <p className="lead">
                Our experienced SDS authoring team &mdash; including WERCS and GHS specialists &mdash; authors,
                audits, and maintains compliant 16-section Safety Data Sheets across jurisdictions.
              </p>
              <ul className="check-list">
                <li><span className="check-icon"><CheckIcon /></span><span><strong>U.S. OSHA HazCom 2012</strong> (29 CFR 1910.1200) &amp; OSHA NPRM (OSHA-2019-0001) aligning HCS with UN GHS Rev. 7</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>California Proposition 65 &amp; Assembly Bill AB647</strong> (09/20/2019) hazard disclosure compliance</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Health Canada WHMIS 2015</strong> &amp; Hazardous Products Regulations (HPR)</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>European Union</strong> Directives 2015/830/EC, CLP 1278/2008 &amp; 453/2010/EC</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>ACC Responsible Care&reg;</strong>, Safe Work Australia Code of Practice (3 Feb 2016), and <strong>ANSI Z400.1 / Z129.1-2010</strong></span></li>
              </ul>
              <div className="btn-group">
                <Link className="btn btn-primary" to="/contact">Request SDS Quote <ArrowIcon /></Link>
                <a className="btn btn-outline" href="https://www.shipmate.com/cbt/safety/DF4FM6LD/2020-28987.pdf" target="_blank" rel="noopener noreferrer">
                  OSHA-2019-0001 NPRM PDF <ExternalIcon />
                </a>
              </div>
            </div>
            <div className="split-media">
              <div className="media-frame padded" style={{ marginBottom: 20 }}>
                <img src={IMAGES.hazmatLabels} alt="DOT and GHS compliant labels assortment" loading="lazy" />
              </div>
              <div className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 18, padding: '18px 22px' }}>
                <div style={{ width: 76, flexShrink: 0 }}>
                  <img src={IMAGES.cal65} alt="California Proposition 65 Compliance" loading="lazy" />
                </div>
                <div>
                  <h4 style={{ marginBottom: 4 }}>California Prop 65 &amp; AB647</h4>
                  <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                    Dedicated screening and SDS section-15 regulatory updates for California chemical warnings and cosmetics compliance.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header">
            <span className="eyebrow eyebrow-navy">Global Distribution Ready</span>
            <h2>SDS Translation in 22+ Languages</h2>
            <p className="lead">
              Filter by global region to view native-accurate GHS Safety Data Sheet translation languages supported by ShipMate&trade;.
            </p>
          </Reveal>

          <div className="filter-bar">
            {REGIONS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`filter-btn${region === key ? ' active' : ''}`}
                onClick={() => setRegion(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="tag-cloud">
            {visibleLanguages.map((lang) => (
              <div key={lang.name} className="tag-chip">{lang.name}</div>
            ))}
          </div>

          <Reveal className="cta-band" style={{ marginTop: 52 }}>
            <div>
              <h2>Need an SDS Audit or Multi-Language Quote?</h2>
              <p>Call our SDS Compliance team directly at +1 (310) 370-3600 or request a tailored per-document quote online.</p>
            </div>
            <div className="btn-group">
              <Link className="btn btn-primary btn-lg" to="/contact">Get SDS Pricing <ArrowIcon /></Link>
              <a className="btn btn-outline-light btn-lg" href="tel:+13103703600">+1 (310) 370-3600</a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
