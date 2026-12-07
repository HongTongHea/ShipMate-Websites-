import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function TrainingPage() {
  useDocumentTitle('Hazmat & Dangerous Goods Training');

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgTrainingConsulting}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span> <span>Training</span>
          </div>
          <span className="eyebrow eyebrow-dark">Education &amp; Regulatory Certification</span>
          <h1>Hazmat &amp; Dangerous Goods Training</h1>
          <p className="lead">
            Comprehensive U.S. DOT, IATA, ICAO, IMDG, EPA, and OSHA compliance training delivered online,
            on-site at your facility, or via interactive live webinars.
          </p>
          <div className="btn-group" style={{ marginTop: 24 }}>
            <a className="btn btn-primary btn-lg" href={PORTALS.university} target="_blank" rel="noopener noreferrer">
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

      <section className="section">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Three Flexible Delivery Formats</span>
            <h2>Training Built Around Your Team&rsquo;s Schedule</h2>
            <p className="lead">
              Whether certifying a single hazmat employee or rolling out global multi-site compliance, ShipMate delivers practical, real-world instruction.
            </p>
          </Reveal>

          <Reveal className="grid-3">
            <div className="card">
              <div className="icon-box green"><strong>01</strong></div>
              <h3>Online Training (LMS)</h3>
              <p className="text-muted">
                24/7 self-paced, interactive courses hosted on <strong>ShipMate&trade; University</strong> and{' '}
                <strong>ShipMate&trade; AutoEHS&trade;</strong>. Track employee progress, testing, and 3-year/2-year recertification certificates automatically.
              </p>
              <a className="card-footer-link" href={PORTALS.university} target="_blank" rel="noopener noreferrer">
                Access ShipMate&trade; University <ExternalIcon />
              </a>
            </div>
            <div className="card">
              <div className="icon-box"><strong>02</strong></div>
              <h3>On-Site Facility Training</h3>
              <p className="text-muted">
                Senior ShipMate instructors travel directly to your warehouse, plant, or headquarters to deliver
                customized workshops using your actual products, packaging, and shipping paperwork.
              </p>
              <Link className="card-footer-link" to="/contact">Schedule On-Site Workshop &rarr;</Link>
            </div>
            <div className="card">
              <div className="icon-box crimson"><strong>03</strong></div>
              <h3>Live Interactive Webinars</h3>
              <p className="text-muted">
                Instructor-led virtual sessions covering Hazmat Classification, 49 CFR, IATA DGR, and IMDG Code
                &mdash; ideal for distributed teams needing live regulatory Q&amp;A without travel costs.
              </p>
              <Link className="card-footer-link" to="/upcoming">View Upcoming Webinars &rarr;</Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Regulatory Curricula</span>
              <h2>Domestic &amp; International Standards Covered</h2>
              <p className="lead">
                Our curriculum satisfies initial and recurrent regulatory training mandates across transportation,
                environmental management, and workplace safety.
              </p>
              <ul className="check-list">
                <li><span className="check-icon"><CheckIcon /></span><span><strong>U.S. DOT 49 CFR (HMR):</strong> General Awareness, Function-Specific, Safety, and Security Awareness (49 CFR 172.704).</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Air Transport (IATA DGR / ICAO TI):</strong> Competency-Based Training &amp; Assessment (CBTA), lithium batteries, and Shipper&rsquo;s Declarations.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Ocean Transport (IMDG Code):</strong> Marine pollutants, segregation, container packing, and IMO dangerous goods forms.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>EPA &amp; OSHA Safety:</strong> RCRA Hazardous Waste management, OSHA HazCom 2012 (GHS), HAZWOPER, and Automotive EHS.</span></li>
              </ul>
              <a className="btn btn-primary" href={PORTALS.webstore} target="_blank" rel="noopener noreferrer">
                Browse Courses &amp; Manuals in Webstore <ExternalIcon />
              </a>
            </div>
            <div className="split-media">
              <div className="media-frame">
                <img src={IMAGES.trainingTeam} alt="Team completing ShipMate dangerous goods compliance training" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
