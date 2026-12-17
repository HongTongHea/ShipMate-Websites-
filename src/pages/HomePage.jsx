import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import TestimonialCarousel from '../components/TestimonialCarousel';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

const HERO_BG_SLIDES = [
  { image: IMAGES.bgHomeLogistics, label: 'Global Hazmat Logistics' },
  { image: IMAGES.bgAboutHeadquarters, label: 'About ShipMate' },
  { image: IMAGES.bgServicesIntermodal, label: 'Products & Services' },
  { image: IMAGES.bgAirHazdox, label: 'HazDox™ Documentation' },
  { image: IMAGES.bgTrainingConsulting, label: 'Hazmat & DG Training' },
  { image: IMAGES.bgSdsLaboratory, label: 'SDS & GHS Compliance' },
  { image: IMAGES.bgConsultingStrategy, label: 'EHS & DG Consulting' },
  { image: IMAGES.bgLegalEnforcement, label: 'Legal & Penalty Mitigation' },
  { image: IMAGES.bgComplianceProducts, label: 'Compliance Products' },
  { image: IMAGES.bgAutomotiveKits, label: 'Automotive Return Kits' },
  { image: IMAGES.bgUpcomingWebinars, label: 'Upcoming Webinars' },
  { image: IMAGES.bgComplianceLibrary, label: 'Compliance Library' },
  { image: IMAGES.bgBlogNewsroom, label: 'Regulatory News & Blog' },
  { image: IMAGES.bgContactOregon, label: 'Contact ShipMate HQ' },
];

const HERO_SLIDE_INTERVAL_MS = 5000;

const HOME_SERVICE_CARDS = [
  { num: '01', title: 'Hazmat Training', desc: 'Online LMS, on-site facility workshops, and live regulatory webinars.', to: '/training', cls: '' },
  { num: '02', title: 'Consulting', desc: 'Audits, Kaizen process reviews, EMS & chemical management programs.', to: '/consulting', cls: '' },
  { num: '03', title: 'Legal & Mitigation', desc: '185+ DOT penalty actions mitigated, Special Permits & Expert Witness.', to: '/legal', cls: 'crimson' },
  { num: '04', title: 'HazDox™', desc: 'Customized web-based DG documentation & packaging illustrations.', to: '/hazdox', cls: 'green' },
  { num: '05', title: 'SDS Compliance', desc: 'Guaranteed GHS authoring, reviews & 22+ language translations.', to: '/sds-compliance', cls: '' },
  { num: '06', title: 'Compliance Products', desc: 'Authorized Labelmaster distributor for labels, UN packaging & spill kits.', to: '/compliance-products', cls: '' },
  { num: '07', title: 'Automotive Kits', desc: 'Complete UN/DOT warranty & parts return kits for OEMs and dealers.', to: '/kits', cls: '' },
  { num: '08', title: 'Compliance Library', desc: '16 downloadable sample shipping forms, glossaries, FAQs & agency links.', to: '/library', cls: 'green', cta: 'Browse library →' },
];

export default function HomePage() {
  useDocumentTitle('Dangerous Goods Training & Consulting');
  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);

  // Auto-advance hero background slider
  useEffect(() => {
    if (sliderPaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_BG_SLIDES.length);
    }, HERO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [sliderPaused, activeSlide]);

  // Preload next slide image for smooth zero-flicker crossfade
  useEffect(() => {
    const nextIdx = (activeSlide + 1) % HERO_BG_SLIDES.length;
    const preloadImg = new window.Image();
    preloadImg.src = encodeURI(HERO_BG_SLIDES[nextIdx].image);
  }, [activeSlide]);

  const goPrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_BG_SLIDES.length) % HERO_BG_SLIDES.length);
  };

  const goNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_BG_SLIDES.length);
  };

  return (
    <>
      {/* Hero Section with Auto-Sliding Multi-Page Background */}
      <section className="hero">
        <div className="hero-bg-slider" aria-hidden="true">
          {HERO_BG_SLIDES.map((slide, idx) => (
            <div
              key={slide.label}
              className={`hero-bg hero-bg-slide${idx === activeSlide ? ' is-active' : ''}`}
              style={{ backgroundImage: `url("${encodeURI(slide.image)}")` }}
            />
          ))}
        </div>
        <div className="hero-overlay" />
        <div className="container hero-inner">
          <div>
            <span className="eyebrow eyebrow-dark">Dangerous Goods Training &amp; Consulting &bull; Since 1991</span>
            <h1>Ensuring Safety &amp; Compliance Through Education</h1>
            <p className="hero-lead">
              We offer competitive, cost-effective hazardous materials compliance solutions, documentation software,
              legal penalty mitigation, and regulatory training for small and large companies worldwide.
            </p>
            <div className="btn-group">
              <Link className="btn btn-primary btn-lg" to="/services">
                Explore Products &amp; Services <ArrowIcon />
              </Link>
              <Link className="btn btn-outline-light btn-lg" to="/contact">
                Speak With a Specialist
              </Link>
            </div>
            <div className="hero-badges">
              <span className="reg-pill">U.S. DOT 49 CFR</span>
              <span className="reg-pill">IATA / ICAO Air</span>
              <span className="reg-pill">IMDG Ocean</span>
              <span className="reg-pill">OSHA GHS Rev. 7</span>
              <span className="reg-pill">EPA RCRA</span>
              <span className="reg-pill">TDGR / ADR / SCT</span>
            </div>
          </div>

          <aside className="portal-dock" aria-label="Client Portal Access">
            <div className="portal-dock-header">
              <h3>Client Portal Access</h3>
              <span className="portal-dock-status">Online</span>
            </div>
            <div className="portal-stack">
              <a className="portal-card-btn portal-hazdox" href={PORTALS.hazdox} target="_blank" rel="noopener noreferrer">
                <div className="portal-card-left">
                  <div className="portal-badge-icon portal-logo-icon">
                    <img src="/images/portal-hazdox.png" alt="HazDox logo" />
                  </div>
                  <div>
                    <strong>HazDox&trade;</strong>
                    <span>Web-Based Hazmat Documentation</span>
                  </div>
                </div>
                <ExternalIcon />
              </a>
              <a className="portal-card-btn portal-autoehs" href={PORTALS.autoehs} target="_blank" rel="noopener noreferrer">
                <div className="portal-card-left">
                  <div className="portal-badge-icon portal-logo-icon">
                    <img src="/images/portal-autoehs.png" alt="ShipMate AutoEHS logo" />
                  </div>
                  <div>
                    <strong>ShipMate&trade; AutoEHS&trade;</strong>
                    <span>Automotive EHS Training Portal</span>
                  </div>
                </div>
                <ExternalIcon />
              </a>
              <a className="portal-card-btn portal-university" href={PORTALS.university} target="_blank" rel="noopener noreferrer">
                <div className="portal-card-left">
                  <div className="portal-badge-icon portal-logo-icon">
                    <img src="/images/portal-university.png" alt="ShipMate University logo" />
                  </div>
                  <div>
                    <strong>ShipMate&trade; University</strong>
                    <span>Online Learning Management System</span>
                  </div>
                </div>
                <ExternalIcon />
              </a>
            </div>
            <div className="portal-dock-footer">
              <span>Looking for manuals or kits?</span>
              <a href={PORTALS.webstore} target="_blank" rel="noopener noreferrer">
                Visit Webstore &rarr;
              </a>
            </div>
          </aside>
        </div>

        {/* Hero Background Slider Controls */}
        <div className="container hero-slider-bar">
          <div
            className="hero-slider-controls"
            role="region"
            aria-label="Hero background slideshow"
            onMouseEnter={() => setSliderPaused(true)}
            onMouseLeave={() => setSliderPaused(false)}
          >
            <button
              type="button"
              className="hero-slider-nav"
              onClick={goPrevSlide}
              aria-label="Previous background slide"
            >
              &#8249;
            </button>
            <div className="hero-slider-dots" role="tablist" aria-label="Choose hero background">
              {HERO_BG_SLIDES.map((slide, idx) => (
                <button
                  key={slide.label}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSlide}
                  aria-label={`Slide ${idx + 1}: ${slide.label}`}
                  title={slide.label}
                  className={`hero-slider-dot${idx === activeSlide ? ' is-active' : ''}`}
                  onClick={() => setActiveSlide(idx)}
                />
              ))}
            </div>
            <button
              type="button"
              className="hero-slider-nav"
              onClick={goNextSlide}
              aria-label="Next background slide"
            >
              &#8250;
            </button>
            <span className="hero-slider-caption mono">
              {String(activeSlide + 1).padStart(2, '0')} / {String(HERO_BG_SLIDES.length).padStart(2, '0')} &bull;{' '}
              {HERO_BG_SLIDES[activeSlide].label}
            </span>
          </div>
        </div>
      </section>

      {/* Trust Metrics Strip */}
      <section className="stats-strip">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-value">5,000<span>+</span></div>
              <div className="stat-label">Global Clients Served Since 1991</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">185<span>+</span></div>
              <div className="stat-label">DOT Civil Penalty Cases Mitigated</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">22<span>+</span></div>
              <div className="stat-label">GHS SDS Translation Languages</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">All <span>Modes</span></div>
              <div className="stat-label">Air, Ocean, Highway, Rail &amp; Parcel</div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Carousel */}
      <section className="section section-alt" style={{ marginTop: 48 }}>
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Trusted Worldwide</span>
            <h2>What Our Clients Say About ShipMate&trade;</h2>
            <p className="lead">
              From aerospace spacecraft logistics to Fortune 500 freight forwarders and manufacturers,
              organizations rely on ShipMate for mission-critical compliance.
            </p>
          </Reveal>
          <Reveal>
            <TestimonialCarousel />
          </Reveal>
        </div>
      </section>

      {/* Feature 1: HazDox */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">HazDox&trade; Platform</span>
              <h2>Want a web-based solution that provides hazmat documentation?</h2>
              <p className="lead">
                HazDox&trade; is a customized web-based solution that provides easy-to-use documentation templates
                and packaging marking and labeling illustrations for your hazardous materials products.
              </p>
              <ul className="check-list">
                <li><span className="check-icon"><CheckIcon /></span><span>Includes direct links to regulatory references, special permits &amp; SOPs</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span>Customized to include all modes of transport (49 CFR, IATA, IMDG, UPS, FedEx, USPS, TDGR, SCT, ADR)</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span>Direct links to Safety Data Sheets and Chemical Response Cards</span></li>
              </ul>
              <div className="btn-group">
                <Link className="btn btn-primary" to="/hazdox">Learn More About HazDox&trade; <ArrowIcon /></Link>
                <a className="btn btn-outline" href={PORTALS.hazdox} target="_blank" rel="noopener noreferrer">
                  Client Login <ExternalIcon />
                </a>
              </div>
            </div>
            <div className="split-media">
              <div className="media-frame padded">
                <img src={IMAGES.hazdoxForms} alt="HazDox web-based dangerous goods shipping forms and declarations" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Feature 2: Hazmat Training */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="split-grid reverse">
            <div>
              <span className="eyebrow eyebrow-navy">Education &amp; Certification</span>
              <h2>We offer solutions to all of your hazmat training needs.</h2>
              <p className="lead">
                Stay compliant with U.S. DOT (49 CFR), IATA Dangerous Goods Regulations, ICAO Technical Instructions,
                IMDG Code, OSHA, and EPA standards through flexible, instructor-led and self-paced programs.
              </p>
              <ul className="check-list">
                <li><span className="check-icon navy"><CheckIcon /></span><span><strong>Online Training</strong> &mdash; Self-paced certification via ShipMate&trade; University &amp; AutoEHS&trade;</span></li>
                <li><span className="check-icon navy"><CheckIcon /></span><span><strong>On-site Training</strong> &mdash; Customized workshops tailored to your facility and product catalog</span></li>
                <li><span className="check-icon navy"><CheckIcon /></span><span><strong>Webinars</strong> &mdash; Live interactive regulatory sessions and Q&amp;A with senior instructors</span></li>
              </ul>
              <div className="btn-group">
                <Link className="btn btn-navy" to="/training">Training Information <ArrowIcon /></Link>
                <a className="btn btn-outline" href={PORTALS.university} target="_blank" rel="noopener noreferrer">
                  ShipMate&trade; University <ExternalIcon />
                </a>
              </div>
            </div>
            <div className="split-media">
              <div className="media-frame">
                <img src={IMAGES.trainingTeam} alt="Professionals collaborating during ShipMate hazardous materials training" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Feature 3: SDS Compliance Banner */}
      <section className="sds-banner" style={{ backgroundImage: `url('${IMAGES.bgSdsLaboratory}')` }}>
        <div className="container">
          <Reveal className="sds-banner-inner">
            <div className="sds-labels-card">
              <img src={IMAGES.hazmatLabels} alt="Assortment of DOT and GHS hazardous materials diamond labels" loading="lazy" />
            </div>
            <div className="sds-guarantee-card">
              <div className="sds-guarantee-head">
                <span className="eyebrow eyebrow-dark" style={{ marginBottom: 10 }}>GHS &amp; Global Hazard Communication</span>
                <h2>Ensure that your SDS&rsquo; are compliant. Guaranteed.</h2>
              </div>
              <div className="sds-guarantee-body">
                <p className="lead" style={{ marginBottom: 18 }}>
                  ShipMate&trade; is dedicated to ensuring that your Safety Data Sheets remain in compliance and are
                  updated to the current UN GHS, OSHA HazCom 2012, Health Canada WHMIS 2015, and EU REACH/CLP specifications.
                </p>
                <div className="tag-cloud" style={{ marginBottom: 24 }}>
                  <span className="tag-chip mono-chip">OSHA 29 CFR 1910.1200</span>
                  <span className="tag-chip mono-chip">UN GHS Rev. 7</span>
                  <span className="tag-chip mono-chip">WHMIS 2015</span>
                  <span className="tag-chip mono-chip">22+ Languages</span>
                </div>
                <Link className="btn btn-navy" to="/sds-compliance">Explore SDS Compliance <ArrowIcon /></Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Feature 4: Multimodal Collage */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Innovation &amp; All Modes</span>
              <h2>Upcoming Products &amp; Services</h2>
              <p className="lead">
                Get a sneak peek at ShipMate&trade; products and services in development &mdash; including HazDox&trade;
                walkthrough demos, our expanding Compliance Webstore, and FREE live regulatory webinars across every transport mode.
              </p>
              <p className="text-muted" style={{ marginBottom: 26 }}>
                Whether shipping by highway, rail, cargo aircraft, or ocean container vessel, our solutions bridge
                operational efficiency with strict international regulatory compliance.
              </p>
              <div className="btn-group">
                <Link className="btn btn-primary" to="/upcoming">See Upcoming Solutions <ArrowIcon /></Link>
                <Link className="btn btn-outline" to="/library">Browse Compliance Library</Link>
              </div>
            </div>
            <div className="mode-collage">
              <div className="mode-tile">
                <img src={IMAGES.modeTruck} alt="Highway freight truck transporting goods" loading="lazy" />
                <div className="mode-caption"><strong>Highway / Ground</strong><span>49 CFR &bull; TDGR &bull; ADR &bull; SCT</span></div>
              </div>
              <div className="mode-tile">
                <img src={IMAGES.modeRail} alt="Freight rail locomotive hauling cargo" loading="lazy" />
                <div className="mode-caption"><strong>Rail Freight</strong><span>49 CFR Part 174 &bull; RID</span></div>
              </div>
              <div className="mode-tile">
                <img src={IMAGES.modeAir} alt="Cargo airplane loading freight pallets" loading="lazy" />
                <div className="mode-caption"><strong>Air Cargo</strong><span>IATA DGR &bull; ICAO TI</span></div>
              </div>
              <div className="mode-tile">
                <img src={IMAGES.modeOcean} alt="Container ship with tugboat at ocean port" loading="lazy" />
                <div className="mode-caption"><strong>Ocean Vessel</strong><span>IMDG Code &bull; USCG</span></div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Complete 8-Service Preview Grid */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Comprehensive Portfolio</span>
            <h2>End-to-End Dangerous Goods Solutions</h2>
            <p className="lead">
              Every service pillar your organization needs to ship safely, pass inspections, and stay ahead of global regulatory changes.
            </p>
          </Reveal>
          <Reveal className="grid-4">
            {HOME_SERVICE_CARDS.map((card) => (
              <Link key={card.to} className="card" to={card.to}>
                <div className={`icon-box ${card.cls}`.trim()}><strong>{card.num}</strong></div>
                <h4>{card.title}</h4>
                <p className="text-muted" style={{ fontSize: '0.9rem' }}>{card.desc}</p>
                <span className="card-footer-link">{card.cta || 'Learn more →'}</span>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section className="section">
        <div className="container">
          <Reveal className="cta-band">
            <div>
              <span className="eyebrow eyebrow-dark" style={{ marginBottom: 10 }}>Ready to Simplify Compliance?</span>
              <h2>Let&rsquo;s build a safer, fully compliant operation.</h2>
              <p>
                Speak directly with our senior dangerous goods specialists for custom quotes on HazDox&trade;,
                corporate training, SDS authoring, or DOT penalty mitigation.
              </p>
            </div>
            <div className="btn-group">
              <Link className="btn btn-primary btn-lg" to="/contact">Contact ShipMate <ArrowIcon /></Link>
              <a className="btn btn-outline-light btn-lg" href="tel:+13103703600">+1 (310) 370-3600</a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
