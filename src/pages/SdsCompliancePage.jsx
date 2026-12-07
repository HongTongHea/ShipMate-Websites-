import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

const REGIONS = [
  ['all', 'All Regions (22)'],
  ['americas', 'North and South America (3)'],
  ['europe', 'Europe (13)'],
  ['asia', 'Asia (5)'],
  ['africa', 'Africa (1)'],
];

const OFFICIAL_SDS_STANDARDS = [
  { label: 'Globally Harmonized System of Classification & Labeling of Chemicals (GHS)' },
  {
    label: 'California Assembly Bill AB647',
    suffix: ' (Signed 09/20/2019)',
    href: 'https://leginfo.legislature.ca.gov/faces/billTextClient.xhtml?bill_id=201920200AB647',
  },
  { label: 'U.S. OSHA’s Hazard Communication Standard 29 CFR 1910.1200 (HazCom 2012)' },
  { label: 'Health Canada’s Workplace Hazardous Materials Identification System (WHMIS 2015)' },
  { label: 'European Directives 2015/830/EC, 1278/2008 and 453/2010/EC' },
  { label: 'American Chemistry Council’s Responsible Care® initiative' },
  { label: 'Safe Work Australia’s Preparation of Safety Data Sheets Model Code of Practice: 3 Feb 2016' },
  { label: 'American National Standards Institute Standard Z400.1/Z129.1-2010' },
  { label: 'Other appropriate national and international standards' },
];

const OFFICIAL_SDS_LANGUAGES = [
  { name: 'Español (Latin America)', region: 'americas', regionLabel: 'North and South America' },
  { name: 'Português (Brazil)', region: 'americas', regionLabel: 'North and South America' },
  { name: 'Français (Québécois)', region: 'americas', regionLabel: 'North and South America' },
  { name: 'Français (French)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Italiano (Italy)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Deutsch (Germany)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Polskie (Polish)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Dansk (Danish)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Norsk (Norwegian)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Svenska (Swedish)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Nederlandse (Dutch)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Español (Spanish)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Português (Portuguese)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Ελληνικά (Greek)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Pусский (Russian)', region: 'europe', regionLabel: 'Europe' },
  { name: 'Türk (Turkish)', region: 'europe', regionLabel: 'Europe' },
  { name: '日本語 (Japanese)', region: 'asia', regionLabel: 'Asia' },
  { name: '한국어 (Korean)', region: 'asia', regionLabel: 'Asia' },
  { name: 'ไทย (Thai)', region: 'asia', regionLabel: 'Asia' },
  { name: '简体中文 (Simplified Chinese)', region: 'asia', regionLabel: 'Asia' },
  { name: 'Tiếng Việt (Vietnamese)', region: 'asia', regionLabel: 'Asia' },
  { name: 'Afrikaans (South Africa)', region: 'africa', regionLabel: 'Africa' },
];

export default function SdsCompliancePage() {
  useDocumentTitle('SDS Compliance — Safety Data Sheet Authoring & Translation');
  const [region, setRegion] = useState('all');

  const visibleLanguages =
    region === 'all' ? OFFICIAL_SDS_LANGUAGES : OFFICIAL_SDS_LANGUAGES.filter((l) => l.region === region);

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgSdsLaboratory}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span>{' '}
            <span>SDS Compliance</span>
          </div>
          <span className="eyebrow eyebrow-dark">Safety Data Sheet Compliance</span>
          <h1>SDS Compliance</h1>
          <p className="lead">
            ShipMate&trade; has authored tens of thousands of Safety Data Sheets for some of the world&rsquo;s leading
            companies, formatted to comply with UN GHS, U.S. OSHA HazCom 2012, WHMIS 2015, EU Directives, and
            international standards.
          </p>
        </div>
      </section>

      {/* Section 1: OSHA Notice of Proposed Rulemaking (OSHA-2019-0001) + Official Standards */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Regulatory Alignment</span>
              <h2>Safety Data Sheet Compliance</h2>
              <p className="lead">
                ShipMate&trade; has authored tens of thousands of Safety Data Sheets for some of the world&rsquo;s
                leading companies. All Safety Data Sheets are formatted to comply with the applicable regulatory
                requirements and industry best management practices including:
              </p>
              <ul className="check-list">
                {OFFICIAL_SDS_STANDARDS.map((std) => (
                  <li key={std.label}>
                    <span className="check-icon"><CheckIcon /></span>
                    <span>
                      {std.href ? (
                        <>
                          <a
                            href={std.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: 'var(--text-accent-green)', fontWeight: 600, textDecoration: 'underline' }}
                          >
                            {std.label}
                          </a>
                          {std.suffix}
                        </>
                      ) : (
                        std.label
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="btn-group">
                <Link className="btn btn-primary" to="/contact">
                  Request SDS Quote <ArrowIcon />
                </Link>
                <a
                  className="btn btn-outline"
                  href="https://www.shipmate.com/cbt/safety/DF4FM6LD/2020-28987.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Download OSHA-2019-0001 NPRM PDF <ExternalIcon />
                </a>
              </div>
            </div>

            <div className="split-media">
              <div className="card" style={{ padding: 28, marginBottom: 20 }}>
                <span className="eyebrow eyebrow-navy" style={{ marginBottom: 10 }}>Regulatory Notice</span>
                <h3 style={{ marginBottom: 14 }}>OSHA Notice of Proposed Rulemaking (OSHA-2019-0001)</h3>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 18, marginBottom: 16 }}>
                  <div
                    style={{
                      width: 88,
                      flexShrink: 0,
                      background: '#FFFFFF',
                      borderRadius: 10,
                      padding: 8,
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <img
                      src={IMAGES.cal65}
                      alt="California Proposition 65 / GHS Regulatory Compliance"
                      style={{ width: '100%', height: 'auto', display: 'block' }}
                      loading="lazy"
                    />
                  </div>
                  <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.7, margin: 0 }}>
                    OSHA is proposing through this notice of proposed rulemaking (NPRM) to modify the Hazard
                    Communication Standard (HCS) to conform to the United Nations&rsquo; Globally Harmonized System of
                    Classification and Labelling of Chemicals (GHS) Revision 7 (GHS, Rev. 7), to address issues that
                    arose during the implementation of the 2012 update to the HCS, and provide better alignment with
                    other U.S. agencies and international trading partners, without lowering overall protections of the
                    standard.
                  </p>
                </div>
                <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 16 }}>
                  View and download a copy of the official NPRM (published 02/16/21):
                </p>
                <a
                  className="btn btn-primary btn-sm"
                  href="https://www.shipmate.com/cbt/safety/DF4FM6LD/2020-28987.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View &amp; Download NPRM PDF (2020-28987) <ExternalIcon />
                </a>
              </div>

              <div className="media-frame padded">
                <img src={IMAGES.hazmatLabels} alt="DOT and GHS compliant labels assortment" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 2: Safety Data Sheet Translations (Exact 22 Languages from ShipMate.com) */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header">
            <span className="eyebrow eyebrow-navy">Global Translations</span>
            <h2>Safety Data Sheet Translations</h2>
            <p className="lead">
              In addition, ShipMate&trade; has translated Safety Data Sheets into many languages including the
              following:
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
              <div key={lang.name} className="tag-chip">
                {lang.name}
              </div>
            ))}
          </div>

          <Reveal className="cta-band" style={{ marginTop: 52 }}>
            <div>
              <h2>Need Another Language or Technical Translation Quote?</h2>
              <p>
                If the language you need is not shown above, call us and we can get a quote from our qualified
                technical translators. Tel: +1 (310) 370-3600
              </p>
            </div>
            <div className="btn-group">
              <Link className="btn btn-primary btn-lg" to="/contact">
                Request Translation Quote <ArrowIcon />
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
