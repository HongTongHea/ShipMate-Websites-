import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

const SOFTWARE_TOOLS = [
  ['Masterform®', 'Automated hazardous materials shipping paper generation.'],
  ['Gold Masterprint', 'Precision hazmat label and compliant document printing.'],
  ['Regtrieve™', 'Searchable regulatory reference database for fast lookups.'],
  ['RegStick®', 'Portable USB regulatory compliance reference toolkit.'],
  ['Security Plan Builder', 'Guided DOT 49 CFR 172.800 hazmat security plan authoring.'],
  ['HazDox™', 'ShipMate’s custom web-based DG documentation & marking platform.'],
  ['WasteDox™', 'Streamlined EPA hazardous waste manifest & compliance documentation.'],
  ['ShipMate™ University', 'Cloud LMS for DOT, IATA, IMDG, OSHA, and EPA certifications.'],
];

export default function ComplianceProductsPage() {
  useDocumentTitle('Compliance Products — Labels, Packaging & Software');

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.serviceComplianceProducts}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb"><Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span> <span>Compliance Products</span></div>
          <span className="eyebrow eyebrow-dark">Authorized Labelmaster Distributor</span>
          <h1>Compliance Products &amp; Hazmat Supplies</h1>
          <p className="lead">
            Your single trusted source for DOT/GHS labels, placards, UN-certified packaging, spill response
            equipment, and dangerous goods compliance software.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Hardware &amp; Consumables</span>
              <h2>Everything Required to Package, Mark &amp; Protect</h2>
              <p className="lead">
                As an authorized distributor for <strong>Labelmaster</strong>, ShipMate supplies compliant materials
                ready for domestic ground, air, rail, and international maritime transport.
              </p>
              <ul className="check-list">
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Marks, Labels &amp; Placards:</strong> DOT Hazard Class labels, GHS pictograms, Lithium Battery marks, Marine Pollutant marks, and aluminum/vinyl placards.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>UN-Certified Packaging:</strong> 4G fiberboard combination boxes, steel/plastic drums, jerricans, absorbent liners, and inner receptacles.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Spill Response Equipment:</strong> Secondary containment, universal/hazmat spill kits, and overpack drums compliant with <strong>40 CFR 264.175 &amp; SPCC</strong>.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Workplace Safety Products:</strong> Lockout/tagout, PPE, facility signage, and GHS safety binders.</span></li>
              </ul>
              <div className="btn-group">
                <Link className="btn btn-primary" to="/contact">Request Product Quote <ArrowIcon /></Link>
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

      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Digital Compliance Suite</span>
            <h2>Dangerous Goods &amp; EHS Software Tools</h2>
            <p className="lead">Pair physical compliance supplies with proven software platforms for documentation, printing, security planning, and employee training.</p>
          </Reveal>
          <Reveal className="grid-4">
            {SOFTWARE_TOOLS.map(([name, desc]) => (
              <div key={name} className="card" style={{ padding: 22 }}>
                <h4 style={{ marginBottom: 6 }}>{name}</h4>
                <p className="text-muted" style={{ fontSize: '0.88rem' }}>{desc}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>
    </>
  );
}
