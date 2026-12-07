import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

const PRODUCT_CATEGORIES = [
  {
    eyebrow: 'Packaging Solutions',
    title: 'Packaging',
    paragraphs: [
      'ShipMate™ will help you identify the most appropriate, economical, and compliant packaging for your dangerous goods. ShipMate™ is an authorized distributor for Labelmaster and other packaging suppliers.',
      'ShipMate™ will also help you design an appropriate packaging, obtain the required approvals for non-specification or “exemption” packaging, and locate authorized packaging testing facilities to ensure compliance with the Hazardous Materials Regulations.',
    ],
    highlights: [
      'Authorized distributor for Labelmaster & packaging suppliers',
      'Custom packaging design assistance',
      'Non-specification & “exemption” packaging approvals',
      'Authorized packaging testing facility referrals',
    ],
  },
  {
    eyebrow: 'Facility & Emergency Safety',
    title: 'Safety Products',
    paragraphs: [
      'ShipMate™ is an authorized distributor for a number of suppliers of safety products. Our experts will help you identify an appropriate, economical solution for your safety needs.',
      'We offer emergency response equipment, fire extinguishers and first aid kits, warning signs, tags, posters and labels, and many other safety related products.',
    ],
    highlights: [
      'Emergency response equipment',
      'Fire extinguishers & first aid kits',
      'Warning signs, tags, posters & labels',
      'Economical multi-supplier safety sourcing',
    ],
  },
  {
    eyebrow: 'EPA 40 CFR 264.175 & SPCC',
    title: 'Spill Response Equipment',
    paragraphs: [
      'ShipMate™ offers a wide selection of spill containment and spill control products including absorbents, vermiculite, spill decks and pallets, spill kits, and containment and storage equipment.',
      'The spill products we offer are ideal for preventing or managing solid or liquid hazardous materials or chemical releases including universal (non-aggressive), oil-only, or hazardous material (aggressive) liquids — designed to provide spill control and spill containment in compliance with the EPA Container Storage Regulation (40 CFR 264.175) and SPCC Regulations.',
    ],
    highlights: [
      'Absorbents, vermiculite, spill decks, pallets & spill kits',
      'Universal (non-aggressive), oil-only & aggressive hazmat liquids',
      'Containment & compliant storage equipment',
      'Compliant with EPA 40 CFR 264.175 & SPCC Regulations',
    ],
  },
];

const SOFTWARE_TOOLS = [
  {
    name: 'Masterform®',
    provider: 'Authorized Labelmaster Distributor',
    desc: 'Authorized regulatory compliance software distributed by ShipMate™ to keep shipping documentation current.',
  },
  {
    name: 'Gold Masterprint by Labelmaster®',
    provider: 'Authorized Labelmaster Distributor',
    desc: 'Labelmaster compliance printing software offered through ShipMate™ authorized distribution.',
  },
  {
    name: 'Regtrieve™',
    provider: 'Authorized Labelmaster Distributor',
    desc: 'Regulatory compliance reference software distributed by ShipMate™ for DOT, OSHA, and EPA requirements.',
  },
  {
    name: 'RegStick®',
    provider: 'Authorized Labelmaster Distributor',
    desc: 'Portable regulatory compliance software distributed by ShipMate™ for up-to-date requirements.',
  },
  {
    name: 'Security Plan Builder by Labelmaster®',
    provider: 'Authorized Labelmaster Distributor',
    desc: 'Labelmaster compliance planning software distributed through ShipMate™.',
  },
  {
    name: 'HazDox™',
    provider: 'ShipMate™ Software',
    desc: 'ShipMate™ dangerous goods documentation software with direct ShipMate™ technical support and updates.',
    to: '/hazdox',
  },
  {
    name: 'WasteDox™',
    provider: 'ShipMate™ Software',
    desc: 'ShipMate™ hazardous waste documentation software backed by direct ShipMate™ technical support.',
  },
  {
    name: 'ShipMate™ University',
    provider: 'ShipMate™ Software',
    desc: 'Full line of DOT, OSHA, and EPA online training programs backed by ShipMate™ technical support.',
    href: PORTALS.university,
  },
];

export default function ComplianceProductsPage() {
  useDocumentTitle('Product Compliance — Marks, Labels, Packaging & Software');

  return (
    <>
      <section className="page-hero">
        <div
          className="page-hero-bg"
          style={{ backgroundImage: `url('${IMAGES.bgComplianceProducts}')`, backgroundPosition: 'center 58%' }}
        />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span>{' '}
            <span>Compliance Products</span>
          </div>
          <span className="eyebrow eyebrow-dark">Authorized Labelmaster Distributor</span>
          <h1>Compliance Products &amp; Hazmat Supplies</h1>
          <p className="lead">
            Marks, labels, placards, compliant dangerous goods packaging, safety products, spill response equipment,
            and DOT, OSHA, and EPA compliance software from ShipMate&trade; and Labelmaster.
          </p>
        </div>
      </section>

      {/* Section 1: Marks, Labels, Placards (Official ShipMate Copy) */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Wholesale Pricing &amp; Expert Selection</span>
              <h2>Marks, Labels, Placards</h2>
              <p className="lead">
                ShipMate&trade; is an authorized distributor for <strong>Labelmaster</strong>.
              </p>
              <p className="text-muted" style={{ marginTop: 14, lineHeight: 1.75 }}>
                For over 40 years, Labelmaster has helped companies comply with regulations governing the safe handling
                and transport of hazardous materials. Their experience in providing regulatory information and products
                has made them a total compliance resource.
              </p>
              <p className="text-muted" style={{ marginTop: 12, lineHeight: 1.75 }}>
                ShipMate&trade; purchases marks, labels and placards at wholesale prices and passes the savings on to
                you. ShipMate&trade; will also help you identify the marks, labels and placards that are right for you.
              </p>
              <ul className="check-list" style={{ marginTop: 20 }}>
                <li>
                  <span className="check-icon"><CheckIcon /></span>
                  <span><strong>Authorized Labelmaster Distributor:</strong> Over 40 years of regulatory experience and total compliance resources.</span>
                </li>
                <li>
                  <span className="check-icon"><CheckIcon /></span>
                  <span><strong>Wholesale Savings Passed to You:</strong> ShipMate&trade; purchases marks, labels, and placards at wholesale prices.</span>
                </li>
                <li>
                  <span className="check-icon"><CheckIcon /></span>
                  <span><strong>Compliance Guidance Included:</strong> Our team helps you identify the exact marks, labels, and placards required for your shipments.</span>
                </li>
              </ul>
              <div className="btn-group">
                <Link className="btn btn-primary" to="/contact">
                  Request Product Quote <ArrowIcon />
                </Link>
                <a className="btn btn-outline" href={PORTALS.webstore} target="_blank" rel="noopener noreferrer">
                  Visit ShipMate&trade; Webstore <ExternalIcon />
                </a>
              </div>
            </div>
            <div className="split-media">
              <div className="media-frame padded">
                <img src={IMAGES.hazmatLabels} alt="Assortment of DOT hazard labels and markings" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 2: Packaging, Safety Products & Spill Response Equipment (Official ShipMate Copy) */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Product Compliance</span>
            <h2>Packaging, Safety &amp; Spill Response Equipment</h2>
            <p className="lead">
              Authorized multi-supplier distribution paired with ShipMate&trade; regulatory guidance to keep your
              operations safe, economical, and fully compliant.
            </p>
          </Reveal>

          <Reveal className="grid-3">
            {PRODUCT_CATEGORIES.map((cat) => (
              <div key={cat.title} className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column' }}>
                <span className="eyebrow" style={{ marginBottom: 10 }}>{cat.eyebrow}</span>
                <h3 style={{ marginBottom: 12 }}>{cat.title}</h3>
                {cat.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-muted"
                    style={{ fontSize: '0.92rem', lineHeight: 1.7, marginBottom: 12 }}
                  >
                    {p}
                  </p>
                ))}
                <ul className="check-list">
                  {cat.highlights.map((item) => (
                    <li key={item} style={{ fontSize: '0.86rem' }}>
                      <span className="check-icon"><CheckIcon /></span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Section 3: Software & Official Technical Support (Official ShipMate Copy) */}
      <section className="section">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Software</span>
            <h2>Compliance &amp; Documentation Software</h2>
            <p className="lead">
              ShipMate&trade; is an authorized distributor of Masterform&reg;, Gold Masterprint by Labelmaster&reg;,
              Regtrieve&trade;, RegStick&reg;, Security Plan Builder by Labelmaster&reg; and other software programs
              that will keep you in compliance. We offer a full line of DOT, OSHA and EPA training programs and
              documentation software to keep you up to date with the latest regulatory requirements.
            </p>
          </Reveal>

          <Reveal className="grid-4">
            {SOFTWARE_TOOLS.map((tool) => (
              <div key={tool.name} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column' }}>
                <span
                  className="mono"
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: tool.provider === 'ShipMate™ Software' ? 'var(--green-600)' : 'var(--text-muted)',
                    marginBottom: 8,
                  }}
                >
                  {tool.provider}
                </span>
                <h4 style={{ marginBottom: 8 }}>{tool.name}</h4>
                <p className="text-muted" style={{ fontSize: '0.88rem', lineHeight: 1.6, marginBottom: tool.to || tool.href ? 14 : 0 }}>
                  {tool.desc}
                </p>
                {tool.to && (
                  <Link
                    to={tool.to}
                    style={{
                      marginTop: 'auto',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: 'var(--text-accent-green)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    Learn More <ArrowIcon size={13} />
                  </Link>
                )}
                {tool.href && (
                  <a
                    href={tool.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      marginTop: 'auto',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: 'var(--text-accent-green)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    Open Portal <ExternalIcon size={13} />
                  </a>
                )}
              </div>
            ))}
          </Reveal>

          {/* Official Demos & Technical Support Cards */}
          <Reveal className="grid-2" style={{ marginTop: 32 }}>
            <div className="card" style={{ padding: 28 }}>
              <span className="eyebrow eyebrow-navy" style={{ marginBottom: 10 }}>Labelmaster Software</span>
              <h3 style={{ marginBottom: 10 }}>Labelmaster Technical Support &amp; Updates</h3>
              <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.7, marginBottom: 18 }}>
                For technical support and product updates on all Labelmaster software, visit the Labelmaster Tech
                Support Page or call Labelmaster directly.
              </p>
              <div className="btn-group">
                <a
                  className="btn btn-outline btn-sm"
                  href="https://www.labelmaster.com/techsupport/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Labelmaster Tech Support Page <ExternalIcon />
                </a>
                <a className="btn btn-outline btn-sm" href="tel:+18005784955">
                  Call +1 (800) 578-4955
                </a>
              </div>
            </div>

            <div className="card" style={{ padding: 28 }}>
              <span className="eyebrow" style={{ marginBottom: 10 }}>ShipMate&trade; Software &amp; Web Demos</span>
              <h3 style={{ marginBottom: 10 }}>ShipMate&trade; Technical Support &amp; Quotes</h3>
              <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.7, marginBottom: 18 }}>
                Many software demos are available on the web. For technical support, product updates, demos, or quotes
                on all ShipMate&trade; software — including <strong>HazDox&trade;</strong>,{' '}
                <strong>WasteDox&trade;</strong>, and <strong>ShipMate&trade; University</strong> — contact us directly.
              </p>
              <div className="btn-group">
                <a className="btn btn-primary btn-sm" href="tel:+13103703600">
                  Call +1 (310) 370-3600
                </a>
                <a className="btn btn-outline btn-sm" href="mailto:steve@shipmate.com?Subject=Tech%20Support">
                  Email Tech Support
                </a>
                <Link className="btn btn-outline btn-sm" to="/contact">
                  Request Demo / Quote <ArrowIcon size={13} />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
