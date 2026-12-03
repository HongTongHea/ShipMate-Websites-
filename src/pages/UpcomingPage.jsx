import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

const HAZDOX_DEMO_FEATURES = ['Facility Management', 'Creating Shipments', 'Shipment History'];

const WEBINAR_TOPICS = [
  'Hazmat Classification',
  'Regulatory Requirements',
  '49 CFR',
  'IATA',
  'IMDG',
];

export default function UpcomingPage() {
  useDocumentTitle('Upcoming Products & Services');

  return (
    <>
      {/* Hero Section (Real ShipMate Container Train Sunset Background) */}
      <section className="page-hero">
        <div
          className="page-hero-bg"
          style={{
            backgroundImage: `url('${IMAGES.upcomingHero}')`,
            backgroundPosition: 'bottom right',
            opacity: 0.36,
          }}
        />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span>{' '}
            <span>Upcoming Products &amp; Services</span>
          </div>
          <span className="eyebrow eyebrow-dark">In Development &amp; New Releases</span>
          <h1>Upcoming Products and Services</h1>
          <p className="lead">
            Take a look at the items below to see some of our upcoming products and services. As always, reach out to
            us if you have any questions!
          </p>
        </div>
      </section>

      {/* Section 1: HazDox™ Demo Video */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Video Walkthrough</span>
              <h2>HazDox&trade; Demo Video</h2>
              <p className="lead">
                Check back in to see a demo of all the features the HazDox&trade; system provides including:
              </p>
              <ul className="check-list">
                {HAZDOX_DEMO_FEATURES.map((item) => (
                  <li key={item}>
                    <span className="check-icon"><CheckIcon /></span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="btn-group">
                <Link className="btn btn-primary" to="/hazdox">
                  Explore HazDox&trade; <ArrowIcon />
                </Link>
                <a className="btn btn-outline" href={PORTALS.hazdox} target="_blank" rel="noopener noreferrer">
                  HazDox&trade; Login <ExternalIcon />
                </a>
              </div>
            </div>

            <div className="split-media">
              <div className="media-frame">
                <img
                  src={IMAGES.upcomingVideo}
                  alt="HazDox Demo Video — movie clapperboard"
                  loading="lazy"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 2: ShipMate™ Webstore (Real 3D Training Manual Cover) */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="split-grid reverse">
            <div>
              <span className="eyebrow eyebrow-navy">E-Commerce &amp; Materials</span>
              <h2>ShipMate&trade; Webstore</h2>
              <p className="lead">
                Come back soon and visit the webstore to purchase your training manuals, course codes, and kits!
              </p>
              <ul className="check-list">
                <li>
                  <span className="check-icon navy"><CheckIcon /></span>
                  <span>Printed Dangerous Goods Training Manuals (49 CFR, IATA Air, IMDG Ocean)</span>
                </li>
                <li>
                  <span className="check-icon navy"><CheckIcon /></span>
                  <span>Online Course Access Codes for ShipMate&trade; University</span>
                </li>
                <li>
                  <span className="check-icon navy"><CheckIcon /></span>
                  <span>Compliance Kits &amp; Reference Guides</span>
                </li>
              </ul>
              <div className="btn-group">
                <a className="btn btn-navy" href={PORTALS.webstore} target="_blank" rel="noopener noreferrer">
                  Visit ShipMate&trade; Webstore <ExternalIcon />
                </a>
                <Link className="btn btn-outline" to="/kits">
                  View Automotive Kits
                </Link>
              </div>
            </div>

            <div className="split-media">
              <div
                className="media-frame padded"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '32px 24px',
                }}
              >
                <img
                  src={IMAGES.upcomingWebstore}
                  alt="ShipMate Transport of Dangerous Goods by Air 3D training manual"
                  style={{ maxHeight: 380, width: 'auto', objectFit: 'contain' }}
                  loading="lazy"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 3: ShipMate™ Webinar Event Calendar */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow eyebrow-crimson">Live Education</span>
              <h2>ShipMate&trade; Webinar Event Calendar</h2>
              <p className="lead">
                ShipMate&trade; will be offering FREE webinars covering a multitude of topics in the new year. Just a
                few of the topics include:
              </p>
              <ul className="check-list">
                {WEBINAR_TOPICS.map((topic) => (
                  <li key={topic}>
                    <span className="check-icon"><CheckIcon /></span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
              <div className="btn-group">
                <Link className="btn btn-primary" to="/contact">
                  Ask About Upcoming Webinars <ArrowIcon />
                </Link>
                <Link className="btn btn-outline" to="/training">
                  All Training Options
                </Link>
              </div>
            </div>

            <div className="split-media">
              <div className="media-frame">
                <img
                  src={IMAGES.upcomingWebinar}
                  alt="ShipMate Webinar Event Calendar — webcam and computer setup"
                  loading="lazy"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
